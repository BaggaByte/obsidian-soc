import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { prisma } from '../services/prisma';
import si from 'systeminformation';

export let wss: WebSocketServer;

interface BufferedEvent {
  id: string;
  timestamp: string;
  type: string;
  payload: any;
}

const eventBuffer: BufferedEvent[] = [];
const MAX_BUFFER_SIZE = 500;

function pushToEventBuffer(type: string, payload: any) {
  const evt: BufferedEvent = {
    id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    type,
    payload
  };
  eventBuffer.unshift(evt);
  if (eventBuffer.length > MAX_BUFFER_SIZE) {
    eventBuffer.pop();
  }
}

export function broadcastToWs(data: any) {
  if (!wss) return;
  pushToEventBuffer(data.type, data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
}

export const getRealSystemMetrics = async () => {
  try {
    const [cpu, mem, fs, net, connections] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      si.fsStats(),
      si.networkStats(),
      si.networkConnections()
    ]);

    const activeTcpConnections = connections.filter(c => c.protocol === 'tcp' && c.state === 'ESTABLISHED').length;
    let netRx = 0;
    let netTx = 0;
    net.forEach(iface => {
      netRx += iface.rx_sec || 0;
      netTx += iface.tx_sec || 0;
    });
    const fsRead = fs.rx_sec || 0;
    const fsWrite = fs.wx_sec || 0;

    return {
      timestamp: new Date().toISOString(),
      cpuUsage: Math.round(cpu.currentLoad || 0),
      ramUsage: Math.round(((mem.active || 0) / (mem.total || 1)) * 100),
      networkRx: Math.round(netRx / 1024),
      networkTx: Math.round(netTx / 1024),
      activeConnections: activeTcpConnections,
      diskIo: Math.round((fsRead + fsWrite) / 1024 / 1024)
    };
  } catch (e) {
    return {
      timestamp: new Date().toISOString(),
      cpuUsage: 0, ramUsage: 0, networkRx: 0, networkTx: 0, activeConnections: 0, diskIo: 0
    };
  }
};

export function initWebSocketServer(server: Server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  // Fallback config polling, usually handled by database now. We can hardcode 2s or fetch from DB.
  setInterval(async () => {
    const metrics = await getRealSystemMetrics();
    broadcastToWs({ type: 'TELEMETRY', metrics });
  }, 2000);

  wss.on('connection', async (ws) => {
    const initialMetrics = await getRealSystemMetrics();
    
    // Fetch top 50 recent alerts from DB
    const recentAlerts = await prisma.alert.findMany({
      orderBy: { timestamp: 'desc' },
      take: 50
    });

    ws.send(JSON.stringify({
      type: 'INITIAL_STATE',
      metrics: initialMetrics,
      alerts: recentAlerts,
      serverTime: new Date().toISOString()
    }));

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'REPLAY_REQUEST' && data.lastReceivedTimestamp) {
          const clientTs = new Date(data.lastReceivedTimestamp).getTime();
          const missedEvents = eventBuffer
            .filter((e) => new Date(e.timestamp).getTime() > clientTs)
            .map((e) => e.payload);

          ws.send(JSON.stringify({
            type: 'EVENT_REPLAY',
            lastReceivedTimestamp: data.lastReceivedTimestamp,
            missedCount: missedEvents.length,
            events: missedEvents
          }));
        }
      } catch (e) {
        console.error('Error parsing client WS message:', e);
      }
    });
  });
}
