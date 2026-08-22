import fs from 'fs';
import { Tail } from 'tail';
import { processIncomingAlert } from '../controllers/alertController';

// Hardcoded for now. Can be loaded from DB/env later.
const suricataLogPath = process.env.SURICATA_LOG_PATH || '/var/log/suricata/eve.json';

export function setupSuricataLogWatcher() {
  if (fs.existsSync(suricataLogPath)) {
    try {
      const tail = new Tail(suricataLogPath, {
        useWatchFile: true, // fallback for some environments
        flushAtEOF: true
      });

      tail.on('line', (data: string) => {
        if (!data.trim()) return;
        try {
          const event = JSON.parse(data);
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
      });

      tail.on('error', (error: any) => {
        console.error('Suricata tail error:', error);
      });
      
    } catch (e) {
      console.warn('Could not setup tail for Suricata log file:', e);
    }
  } else {
    console.warn(`Suricata log file not found at ${suricataLogPath}. Monitoring disabled.`);
  }
}
