import { z } from 'zod';

// ─── Helpers ──────────────────────────────────────────────────────────────
// Zod v4: use z.ipv4() / z.ipv6() instead of z.string().ip()
const ipSchema = z.union([z.string().refine(v => /^(\d{1,3}\.){3}\d{1,3}$/.test(v), 'Invalid IPv4'), z.string().refine(v => v.includes(':'), 'Invalid IPv6')]);
const optionalIp = ipSchema.optional();

// ─── Auth ─────────────────────────────────────────────────────────────────
export const LoginSchema = z.object({
  username: z.string().min(1).max(64).trim(),
  password: z.string().min(1).max(128),
});

// ─── Firewall ─────────────────────────────────────────────────────────────
export const BlockIpSchema = z.object({
  ip: ipSchema,
  reason: z.string().min(1).max(512).optional(),
});

export const UnblockIpSchema = z.object({
  ip: ipSchema,
  reason: z.string().max(512).optional(),
});

// ─── Alerts ───────────────────────────────────────────────────────────────
export const AcknowledgeAlertsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

// ─── Suppression Rules ────────────────────────────────────────────────────
export const SuppressionRuleSchema = z.object({
  sourceIp: optionalIp,
  signatureId: z.string().max(64).optional(),
  eventType: z.string().max(128).optional(),
  reason: z.string().min(1).max(512),
}).refine(d => d.sourceIp || d.signatureId || d.eventType, {
  message: 'Must provide at least one of: sourceIp, signatureId, or eventType',
});

// ─── Sigma Rules ──────────────────────────────────────────────────────────
export const SigmaRuleSchema = z.object({
  title: z.string().min(1).max(128),
  description: z.string().max(1024).optional(),
  level: z.enum(['critical', 'high', 'medium', 'low']),
  logsource: z.string().min(1).max(64),
  yamlContent: z.string().min(1),
  author: z.string().max(128).optional(),
});

export const SigmaToggleSchema = z.object({
  id: z.string().min(1),
});

export const SigmaTestSchema = z.object({
  yamlContent: z.string().optional(),
  id: z.string().optional(),
});

// ─── System Config ────────────────────────────────────────────────────────
export const SystemConfigSchema = z.object({
  pollingInterval: z.number().int().min(1).max(60).optional(),
  idsThreshold: z.number().int().min(1).max(10000).optional(),
  ipsAutoBlock: z.boolean().optional(),
  activeIntelFeeds: z.array(z.string()).optional(),
  autoCorrelateIocs: z.boolean().optional(),
  autoAckFalsePositives: z.boolean().optional(),
}).strict();

// ─── Notifications ────────────────────────────────────────────────────────
export const NotificationChannelSchema = z.object({
  name: z.string().min(1).max(64),
  type: z.enum(['SLACK', 'TEAMS', 'DISCORD', 'SMTP']),
  target: z.string().url().or(z.string().email()),
  enabled: z.boolean().optional(),
});

export const RoutingRuleSchema = z.object({
  name: z.string().min(1).max(128),
  conditionSeverity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO']).optional(),
  conditionMitre: z.string().max(64).optional(),
  channelId: z.string().min(1).max(32),
  recipientEmail: z.string().email().optional(),
  enabled: z.boolean().optional(),
});

// ─── On-Call ──────────────────────────────────────────────────────────────
export const OnCallScheduleSchema = z.object({
  analystName: z.string().min(1).max(64),
  role: z.enum(['PRIMARY_ON_CALL', 'SECONDARY_ESCALATION', 'SOC_LEAD']),
  email: z.string().email(),
  phone: z.string().max(32).optional(),
  shiftStart: z.string().max(32).optional(),
  shiftEnd: z.string().max(32).optional(),
});

// ─── Metrics Retention ────────────────────────────────────────────────────
export const MetricsRetentionSchema = z.object({
  rawRetentionDays: z.number().int().min(1).max(30).optional(),
  archiveTarget: z.enum(['S3/MinIO', 'Local Storage', 'GCS Bucket']).optional(),
  autoDropExpired: z.boolean().optional(),
});

// ─── Scan ─────────────────────────────────────────────────────────────────
export const ScanSchema = z.object({
  targetIp: ipSchema,
  profile: z.enum(['Quick TCP', 'Full SYN', 'Service Detection', 'Vulnerability Scan']).optional(),
});

// ─── Sensor ───────────────────────────────────────────────────────────────
export const SensorRegisterSchema = z.object({
  name: z.string().min(1).max(64),
  location: z.string().max(128).optional(),
  ip: ipSchema,
});
