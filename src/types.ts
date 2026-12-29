export type UserRole = 'admin' | 'analyst' | 'viewer';

export interface AuthUser {
  username: string;
  name: string;
  role: UserRole;
  token: string;
}

export interface AlertFeedResponse {
  alerts: Alert[];
  nextCursor: string | null;
  hasMore: boolean;
  totalCount: number;
}

export interface CircuitBreakerStatus {
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  failureCount: number;
  lastFailureTime: string | null;
  resetTimeoutSeconds: number;
}

export interface SystemMetric {
  timestamp: string;
  cpu: number;
  ram: number;
  disk: number;
  netIn: number;
  netOut: number;
  connections: number;
}

export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export interface Alert {
  id: string;
  timestamp: string;
  severity: SeverityLevel;
  eventType: string;
  sourceIp: string;
  destIp: string;
  description: string;
  mitreAttackId: string;
  confidenceScore: number;
  acknowledged?: boolean;
  count?: number;
  hash?: string;
  signatureId?: string;
  lastSeen?: string;
  enrichmentStatus?: 'ENRICHED' | 'PENDING' | 'FAILED' | 'CACHED';
  enrichmentData?: {
    country?: string;
    countryCode?: string;
    city?: string;
    isp?: string;
    org?: string;
    abuseConfidenceScore?: number;
    threatCategories?: string[];
    cachedAt?: string;
    source?: string;
  };
  enrichmentError?: string;
}

export interface SuppressionRule {
  id: string;
  sourceIp?: string;
  signatureId?: string;
  eventType?: string;
  reason: string;
  createdAt: string;
}

export interface PortScanItem {
  port: number;
  service: string;
  status: 'OPEN' | 'CLOSED' | 'FILTERED';
  riskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface ScanResult {
  targetIp: string;
  profile: string;
  timestamp: string;
  openPorts: PortScanItem[];
}

export interface CountryThreat {
  country: string;
  countryCode: string;
  attackCount: number;
  severity: SeverityLevel;
  attackType: string;
  lat: number;
  lng: number;
}

export interface MitreTechnique {
  tactic: string;
  technique: string;
  name: string;
  detected: number;
  blocked: number;
}

export interface SystemSettings {
  pollingInterval: number;
  idsThreshold: number;
  ipsAutoBlock: boolean;
  activeIntelFeeds: string[];
  autoCorrelateIocs: boolean;
  autoAckFalsePositives: boolean;
}

export interface AuditLogEntry {
  id: number | string;
  timestamp: string;
  userId: string;
  action: 'BLOCK_IP' | 'UNBLOCK_IP' | 'ACK_ALERT' | 'RUN_SCAN' | 'SUPPRESS_RULE' | 'ARCHIVE_ALERTS' | 'ANONYMIZE_GDPR' | 'UPDATE_SETTINGS' | 'LOGIN';
  targetIp?: string;
  alertId?: string;
  reason: string;
  analystIp: string;
}

export interface ArchivedAlert {
  id: string;
  timestamp: string;
  severity: SeverityLevel;
  eventType: string;
  sourceIp: string;
  destIp: string;
  description: string;
  mitreAttackId: string;
  confidenceScore: number;
  archivedAt: string;
  anonymized: boolean;
}

export interface NotificationChannel {
  id: string;
  name: string;
  type: 'SLACK' | 'TEAMS' | 'DISCORD' | 'SMTP';
  target: string;
  enabled: boolean;
  createdAt?: string;
}

export interface RoutingRule {
  id: string;
  name: string;
  conditionSeverity?: string;
  conditionMitre?: string;
  channelId: string;
  recipientEmail?: string;
  enabled: boolean;
  createdAt?: string;
}

export interface OnCallSchedule {
  id: string;
  analystName: string;
  role: 'PRIMARY_ON_CALL' | 'SECONDARY_ESCALATION' | 'SOC_LEAD';
  email: string;
  phone: string;
  shiftStart: string;
  shiftEnd: string;
  active: boolean;
}

export interface SystemHealthStatus {
  status: 'HEALTHY' | 'DEGRADED' | 'UNHEALTHY';
  uptimeSeconds: number;
  timestamp: string;
  dependencies: {
    postgres: { status: 'CONNECTED' | 'DISCONNECTED' | 'SIMULATED'; latencyMs: number };
    influxdb: { status: 'CONNECTED' | 'DISCONNECTED'; latencyMs: number };
    redis: { status: 'CONNECTED' | 'DISCONNECTED'; latencyMs: number };
    suricataLogAccess: { status: 'READABLE' | 'PERMISSION_DENIED' | 'SIMULATED'; path: string };
    nmapAvailability: { status: 'INSTALLED' | 'NOT_FOUND'; path: string };
  };
  deadMansSwitch: {
    status: 'OK' | 'ALERT_TRIGGERED';
    lastLogReceivedAt: string;
    secondsSinceLastLog: number;
    thresholdSeconds: number; // 300s = 5 minutes
  };
  resources: {
    memoryUsageMb: number;
    memoryLimitMb: number;
    memoryPercent: number;
    diskUsageGb: number;
    diskTotalGb: number;
    diskPercent: number;
    cpuPercent: number;
  };
}

export interface SensorNode {
  id: string;
  name: string;
  location: string;
  ip: string;
  status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
  mtlsAuthenticated: boolean;
  lastSeen: string;
  version: string;
  cpuLoad: number;
  ramUsage: number;
  configVersion: string;
  activeRulesCount: number;
  logsIngested24h: number;
}

export interface SigmaRule {
  id: string;
  title: string;
  description: string;
  author: string;
  level: 'critical' | 'high' | 'medium' | 'low';
  logsource: string;
  yamlContent: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  hitCount24h: number;
  falsePositiveRate: string;
}

export interface MetricsRetentionPolicy {
  rawRetentionDays: number;
  archiveTarget: string;
  autoDropExpired: boolean;
}

