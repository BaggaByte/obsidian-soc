import fs from 'fs';
import { processIncomingAlert } from '../controllers/alertController';

// Hardcoded for now. Can be loaded from DB/env later.
const suricataLogPath = process.env.SURICATA_LOG_PATH || '/var/log/suricata/eve.json';

export function setupSuricataLogWatcher() {
  if (fs.existsSync(suricataLogPath)) {
    try {
      fs.watchFile(suricataLogPath, { interval: 1000 }, (curr, prev) => {
        if (curr.mtime > prev.mtime) {
          const stats = fs.statSync(suricataLogPath);
          const bufferSize = Math.min(stats.size, 4096);
          const buffer = Buffer.alloc(bufferSize);
          const fd = fs.openSync(suricataLogPath, 'r');
          fs.readSync(fd, buffer, 0, bufferSize, Math.max(0, stats.size - bufferSize));
          fs.closeSync(fd);

          const lines = buffer.toString('utf8').split('\n').filter(Boolean);
          const lastLine = lines[lines.length - 1];
          if (lastLine) {
            try {
              const event = JSON.parse(lastLine);
              if (event.event_type === 'alert') {
                const sigId = event.alert?.signature_id ? String(event.alert.signature_id) : undefined;
                processIncomingAlert({
                  id: `ALT-${Math.floor(1000 + Math.random() * 9000)}`,
                  timestamp: event.timestamp || new Date().toISOString().replace('T', ' ').substring(0, 19),
                  severity: event.alert?.severity === 1 ? 'CRITICAL' : event.alert?.severity === 2 ? 'HIGH' : 'MEDIUM',
                  eventType: `Suricata: ${event.alert?.signature || 'Security Threat'}`,
                  sourceIp: event.src_ip || '0.0.0.0',
                  destIp: event.dest_ip || '10.0.0.1',
                  description: `Suricata SID ${event.alert?.signature_id || 'N/A'}: ${event.alert?.category || 'Alert Triggered'}`,
                  mitreAttackId: event.alert?.category?.includes('Scan') ? 'T1046' : 'T1498',
                  confidenceScore: 95,
                  acknowledged: false,
                  signatureId: sigId,
                  rawLog: event
                });
              }
            } catch (e) {
              // Ignore invalid JSON lines
            }
          }
        }
      });
    } catch (e) {
      console.warn('Could not watch Suricata log file:', e);
    }
  }
}
