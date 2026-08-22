import { Alert, SystemMetric, CountryThreat, MitreTechnique, PortScanItem } from '../types';

export const INITIAL_METRICS: SystemMetric[] = [];
export const INITIAL_ALERTS: Alert[] = [];
export const INITIAL_COUNTRY_THREATS: CountryThreat[] = [];
export const INITIAL_MITRE_DATA: MitreTechnique[] = [];

export const PORT_SERVICE_MAP: Record<number, { service: string; risk: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' }> = {
  21: { service: 'FTP', risk: 'HIGH' },
  22: { service: 'SSH', risk: 'MEDIUM' },
  23: { service: 'Telnet', risk: 'CRITICAL' },
  25: { service: 'SMTP', risk: 'LOW' },
  53: { service: 'DNS', risk: 'LOW' },
  80: { service: 'HTTP', risk: 'MEDIUM' },
  110: { service: 'POP3', risk: 'LOW' },
  135: { service: 'RPC', risk: 'HIGH' },
  139: { service: 'NetBIOS', risk: 'HIGH' },
  143: { service: 'IMAP', risk: 'LOW' },
  443: { service: 'HTTPS', risk: 'LOW' },
  445: { service: 'SMB / EternalBlue', risk: 'CRITICAL' },
  3306: { service: 'MySQL Database', risk: 'HIGH' },
  3389: { service: 'RDP (Remote Desktop)', risk: 'CRITICAL' },
  5432: { service: 'PostgreSQL', risk: 'HIGH' },
  8080: { service: 'HTTP Proxy / Web', risk: 'MEDIUM' },
  27017: { service: 'MongoDB', risk: 'HIGH' }
};
