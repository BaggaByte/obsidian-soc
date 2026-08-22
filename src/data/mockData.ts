import { Alert, SystemMetric, CountryThreat, MitreTechnique, PortScanItem } from '../types';

export const INITIAL_METRICS: SystemMetric[] = [
  { timestamp: '10:00:00', cpu: 34.2, ram: 58.1, disk: 42.0, netIn: 12.4, netOut: 8.7, connections: 1240 },
  { timestamp: '10:05:00', cpu: 38.5, ram: 59.3, disk: 42.1, netIn: 15.1, netOut: 9.2, connections: 1285 },
  { timestamp: '10:10:00', cpu: 45.1, ram: 61.0, disk: 42.1, netIn: 28.4, netOut: 14.3, connections: 1420 },
  { timestamp: '10:15:00', cpu: 72.8, ram: 68.4, disk: 42.2, netIn: 84.2, netOut: 45.1, connections: 2890 },
  { timestamp: '10:20:00', cpu: 89.4, ram: 75.2, disk: 42.2, netIn: 142.8, netOut: 98.4, connections: 4120 },
  { timestamp: '10:25:00', cpu: 61.2, ram: 67.8, disk: 42.3, netIn: 52.1, netOut: 31.0, connections: 2150 },
  { timestamp: '10:30:00', cpu: 42.0, ram: 62.1, disk: 42.3, netIn: 19.5, netOut: 11.2, connections: 1380 }
];

export const INITIAL_ALERTS: Alert[] = [
  {
    id: 'ALT-1001',
    timestamp: '2026-08-06 10:28:42',
    severity: 'CRITICAL',
    eventType: 'Volumetric DDoS',
    sourceIp: '185.220.101.5',
    destIp: '10.0.0.15',
    description: 'Detected 420 anomalous packets in 10s. Location: Frankfurt, Germany | ISP: Hostinger International',
    mitreAttackId: 'T1498',
    confidenceScore: 98,
    acknowledged: false
  },
  {
    id: 'ALT-1002',
    timestamp: '2026-08-06 10:24:15',
    severity: 'HIGH',
    eventType: 'Network Sweep / Port Scan',
    sourceIp: '194.26.29.112',
    destIp: '10.0.0.22',
    description: 'Detected 115 anomalous packets in 10s. Location: Moscow, Russia | ISP: Selectel Subnet',
    mitreAttackId: 'T1046',
    confidenceScore: 86,
    acknowledged: false
  },
  {
    id: 'ALT-1003',
    timestamp: '2026-08-06 10:19:03',
    severity: 'CRITICAL',
    eventType: 'SSH Brute Force Attack',
    sourceIp: '103.152.220.8',
    destIp: '10.0.0.2',
    description: 'Multiple failed authentication attempts detected (85/min). Location: Beijing, China | ISP: China Telecom',
    mitreAttackId: 'T1110',
    confidenceScore: 94,
    acknowledged: false
  },
  {
    id: 'ALT-1004',
    timestamp: '2026-08-06 10:12:30',
    severity: 'MEDIUM',
    eventType: 'SQL Injection Attempt',
    sourceIp: '177.54.12.90',
    destIp: '10.0.0.80',
    description: 'Malicious SQL payload detected in HTTP query parameters. Location: Sao Paulo, Brazil | ISP: Vivo Telecom',
    mitreAttackId: 'T1190',
    confidenceScore: 78,
    acknowledged: true
  },
  {
    id: 'ALT-1005',
    timestamp: '2026-08-06 10:05:11',
    severity: 'HIGH',
    eventType: 'Anomalous Outbound Exfiltration',
    sourceIp: '10.0.0.45',
    destIp: '45.142.214.22',
    description: 'Unusual data transfer spike (450MB) to non-standard remote endpoint. Location: Bucharest, Romania | ISP: M247 Europe',
    mitreAttackId: 'T1041',
    confidenceScore: 89,
    acknowledged: false
  },
  {
    id: 'ALT-1006',
    timestamp: '2026-08-06 09:58:00',
    severity: 'LOW',
    eventType: 'DNS Tunneling Probe',
    sourceIp: '192.168.1.105',
    destIp: '8.8.8.8',
    description: 'High volume of TXT record queries with high entropy payload. Location: Local Network | ISP: Internal Gateway',
    mitreAttackId: 'T1071',
    confidenceScore: 65,
    acknowledged: true
  }
];

export const INITIAL_COUNTRY_THREATS: CountryThreat[] = [
  { country: 'United States', countryCode: 'USA', attackCount: 142, severity: 'HIGH', attackType: 'Phishing / Malware', lat: 37.0902, lng: -95.7129 },
  { country: 'China', countryCode: 'CHN', attackCount: 189, severity: 'CRITICAL', attackType: 'Brute Force / SSH', lat: 35.8617, lng: 104.1954 },
  { country: 'Russia', countryCode: 'RUS', attackCount: 165, severity: 'CRITICAL', attackType: 'DDoS / Recon', lat: 61.5240, lng: 105.3188 },
  { country: 'Brazil', countryCode: 'BRA', attackCount: 84, severity: 'MEDIUM', attackType: 'SQL Injection', lat: -14.2350, lng: -51.9253 },
  { country: 'India', countryCode: 'IND', attackCount: 96, severity: 'MEDIUM', attackType: 'Credential Stuffing', lat: 20.5937, lng: 78.9629 },
  { country: 'Germany', countryCode: 'DEU', attackCount: 112, severity: 'HIGH', attackType: 'Volumetric DDoS', lat: 51.1657, lng: 10.4515 },
  { country: 'South Korea', countryCode: 'KOR', attackCount: 52, severity: 'LOW', attackType: 'Port Scanning', lat: 35.9078, lng: 127.7669 },
  { country: 'Iran', countryCode: 'IRN', attackCount: 128, severity: 'HIGH', attackType: 'Exploit Public App', lat: 32.4279, lng: 53.6880 }
];

export const INITIAL_MITRE_DATA: MitreTechnique[] = [
  { tactic: 'Initial Access', technique: 'T1190', name: 'Exploit Public Application', detected: 14, blocked: 12 },
  { tactic: 'Execution', technique: 'T1059', name: 'Command and Scripting Interpreter', detected: 22, blocked: 19 },
  { tactic: 'Persistence', technique: 'T1053', name: 'Scheduled Task / Cron Job', detected: 8, blocked: 7 },
  { tactic: 'Privilege Escalation', technique: 'T1068', name: 'Exploitation for Privilege Escalation', detected: 5, blocked: 5 },
  { tactic: 'Defense Evasion', technique: 'T1027', name: 'Obfuscated Files or Information', detected: 18, blocked: 15 },
  { tactic: 'Credential Access', technique: 'T1110', name: 'Brute Force Attack', detected: 31, blocked: 28 },
  { tactic: 'Discovery', technique: 'T1046', name: 'Network Service Discovery', detected: 42, blocked: 35 },
  { tactic: 'Exfiltration', technique: 'T1041', name: 'Exfiltration Over C2 Channel', detected: 9, blocked: 6 }
];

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
