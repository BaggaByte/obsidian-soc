import bcrypt from 'bcryptjs';

// Pre-hash default passwords for seeded accounts
const adminHash = bcrypt.hashSync('ChangeMe@Admin1!', 10);
const analystHash = bcrypt.hashSync('ChangeMe@Analyst1!', 10);
const viewerHash = bcrypt.hashSync('ChangeMe@Viewer1!', 10);

const usersStore: any[] = [
  {
    id: 'usr-admin-1',
    username: 'admin',
    password: adminHash,
    name: 'Chief Security Officer',
    role: 'admin',
    refreshToken: null
  },
  {
    id: 'usr-analyst-1',
    username: 'analyst',
    password: analystHash,
    name: 'Tier-2 SOC Analyst',
    role: 'analyst',
    refreshToken: null
  },
  {
    id: 'usr-viewer-1',
    username: 'viewer',
    password: viewerHash,
    name: 'Read-Only Auditor',
    role: 'viewer',
    refreshToken: null
  }
];

const alertsStore: any[] = [
  {
    id: 'ALT-1001',
    timestamp: new Date(Date.now() - 1000 * 60 * 3),
    severity: 'CRITICAL',
    eventType: 'Suricata: CobaltStrike C2 Beacon Activity',
    sourceIp: '185.220.101.5',
    destIp: '10.0.0.15',
    description: 'Outbound DNS tunneling and beaconing heuristic match',
    mitreAttackId: 'T1071',
    confidenceScore: 98,
    acknowledged: false,
    count: 12,
    signatureId: '2016616',
    countryCode: 'DE'
  },
  {
    id: 'ALT-1002',
    timestamp: new Date(Date.now() - 1000 * 60 * 8),
    severity: 'HIGH',
    eventType: 'Suricata: SSH Brute Force Inbound Burst',
    sourceIp: '194.26.29.112',
    destIp: '10.0.0.22',
    description: 'Over 40 authentication failures within 30 seconds',
    mitreAttackId: 'T1110',
    confidenceScore: 91,
    acknowledged: false,
    count: 45,
    signatureId: '2001219',
    countryCode: 'RU'
  },
  {
    id: 'ALT-1003',
    timestamp: new Date(Date.now() - 1000 * 60 * 15),
    severity: 'MEDIUM',
    eventType: 'Suricata: Suspicious Nmap SYN Stealth Scan',
    sourceIp: '103.152.220.8',
    destIp: '10.0.0.1',
    description: 'Rapid sequential port probing across well-known ports',
    mitreAttackId: 'T1046',
    confidenceScore: 84,
    acknowledged: true,
    count: 3,
    signatureId: '2000537',
    countryCode: 'CN'
  }
];

const auditLogsStore: any[] = [
  {
    id: 1,
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    userId: 'admin',
    action: 'LOGIN',
    reason: "User 'admin' logged in successfully as role 'admin'",
    analystIp: '127.0.0.1'
  }
];

const firewallRulesStore: any[] = [
  {
    id: 'FW-01',
    ip: '185.220.101.5',
    addedAt: new Date(Date.now() - 3600000),
    action: 'DROP',
    reason: 'Suricata High Severity Trigger (Automated Rule)',
    appliedToSystem: true
  }
];

const archivedAlertsStore: any[] = [];
const notificationChannelsStore: any[] = [];
const routingRulesStore: any[] = [];
const onCallSchedulesStore: any[] = [];
const scanResultsStore: any[] = [];
const systemConfigStore = new Map<string, any>();

function matchWhere(item: any, where?: any): boolean {
  if (!where) return true;
  for (const key of Object.keys(where)) {
    if (key === 'OR' && Array.isArray(where.OR)) {
      const matched = where.OR.some((cond: any) => matchWhere(item, cond));
      if (!matched) return false;
      continue;
    }
    const cond = where[key];
    const val = item[key];
    if (cond && typeof cond === 'object') {
      if ('contains' in cond) {
        const itemStr = String(val ?? '').toLowerCase();
        const searchStr = String(cond.contains ?? '').toLowerCase();
        if (!itemStr.includes(searchStr)) return false;
      }
      if ('in' in cond && Array.isArray(cond.in)) {
        if (!cond.in.includes(val)) return false;
      }
      if ('lt' in cond) {
        if (new Date(val).getTime() >= new Date(cond.lt).getTime()) return false;
      }
      if ('gt' in cond) {
        if (new Date(val).getTime() <= new Date(cond.gt).getTime()) return false;
      }
    } else {
      if (val !== cond) return false;
    }
  }
  return true;
}

export const prisma: any = {
  user: {
    findFirst: async ({ where }: any = {}) => {
      return usersStore.find((u) => matchWhere(u, where)) || null;
    },
    findUnique: async ({ where }: any = {}) => {
      return usersStore.find((u) => matchWhere(u, where)) || null;
    },
    create: async ({ data }: any) => {
      const newUser = { id: data.id || `usr-${Date.now()}`, ...data };
      usersStore.push(newUser);
      return newUser;
    },
    upsert: async ({ where, update, create }: any) => {
      const existing = usersStore.find((u) => matchWhere(u, where));
      if (existing) {
        Object.assign(existing, update);
        return existing;
      } else {
        const newUser = { id: `usr-${Date.now()}`, ...create };
        usersStore.push(newUser);
        return newUser;
      }
    },
    update: async ({ where, data }: any) => {
      const existing = usersStore.find((u) => matchWhere(u, where));
      if (existing) {
        Object.assign(existing, data);
        return existing;
      }
      return null;
    }
  },
  alert: {
    findMany: async ({ where, orderBy, take }: any = {}) => {
      let results = alertsStore.filter((a) => matchWhere(a, where));
      if (orderBy?.timestamp === 'desc') {
        results.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      }
      if (take) results = results.slice(0, take);
      return results;
    },
    create: async ({ data }: any) => {
      const item = { id: data.id || `ALT-${Date.now()}`, ...data };
      alertsStore.unshift(item);
      return item;
    },
    createMany: async ({ data }: any) => {
      const arr = Array.isArray(data) ? data : [data];
      alertsStore.unshift(...arr);
      return { count: arr.length };
    },
    update: async ({ where, data }: any) => {
      const existing = alertsStore.find((a) => matchWhere(a, where));
      if (existing) {
        Object.assign(existing, data);
        return existing;
      }
      return null;
    },
    updateMany: async ({ where, data }: any) => {
      let count = 0;
      alertsStore.forEach((a) => {
        if (matchWhere(a, where)) {
          Object.assign(a, data);
          count++;
        }
      });
      return { count };
    },
    deleteMany: async ({ where }: any = {}) => {
      let initialLen = alertsStore.length;
      const remaining = alertsStore.filter((a) => !matchWhere(a, where));
      alertsStore.length = 0;
      alertsStore.push(...remaining);
      return { count: initialLen - alertsStore.length };
    }
  },
  archivedAlert: {
    findMany: async ({ where }: any = {}) => {
      return archivedAlertsStore.filter((a) => matchWhere(a, where));
    },
    createMany: async ({ data }: any) => {
      const arr = Array.isArray(data) ? data : [data];
      archivedAlertsStore.unshift(...arr);
      return { count: arr.length };
    },
    update: async ({ where, data }: any) => {
      const existing = archivedAlertsStore.find((a) => matchWhere(a, where));
      if (existing) {
        Object.assign(existing, data);
        return existing;
      }
      return null;
    }
  },
  auditLog: {
    findMany: async ({ where, orderBy, take }: any = {}) => {
      let results = auditLogsStore.filter((l) => matchWhere(l, where));
      if (orderBy?.timestamp === 'desc') {
        results.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      }
      if (take) results = results.slice(0, take);
      return results;
    },
    create: async ({ data }: any) => {
      const item = { id: auditLogsStore.length + 1, timestamp: new Date(), ...data };
      auditLogsStore.unshift(item);
      return item;
    }
  },
  firewallRule: {
    findMany: async ({ where, orderBy }: any = {}) => {
      let results = firewallRulesStore.filter((r) => matchWhere(r, where));
      if (orderBy?.addedAt === 'desc') {
        results.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
      }
      return results;
    },
    findFirst: async ({ where }: any = {}) => {
      return firewallRulesStore.find((r) => matchWhere(r, where)) || null;
    },
    create: async ({ data }: any) => {
      const item = { id: data.id || `FW-${Date.now()}`, addedAt: new Date(), ...data };
      firewallRulesStore.unshift(item);
      return item;
    },
    deleteMany: async ({ where }: any = {}) => {
      const initial = firewallRulesStore.length;
      const remaining = firewallRulesStore.filter((r) => !matchWhere(r, where));
      firewallRulesStore.length = 0;
      firewallRulesStore.push(...remaining);
      return { count: initial - firewallRulesStore.length };
    }
  },
  systemConfig: {
    findUnique: async ({ where }: any = {}) => {
      return systemConfigStore.get(where?.key) || null;
    },
    upsert: async ({ where, create, update }: any = {}) => {
      const val = systemConfigStore.has(where.key) ? update : create;
      systemConfigStore.set(where.key, { key: where.key, value: val, updatedAt: new Date() });
      return systemConfigStore.get(where.key);
    }
  },
  notificationChannel: {
    findMany: async () => notificationChannelsStore,
    create: async ({ data }: any) => {
      const item = { id: data.id || `NC-${Date.now()}`, createdAt: new Date(), ...data };
      notificationChannelsStore.unshift(item);
      return item;
    },
    deleteMany: async ({ where }: any = {}) => {
      const initial = notificationChannelsStore.length;
      const remaining = notificationChannelsStore.filter((r) => !matchWhere(r, where));
      notificationChannelsStore.length = 0;
      notificationChannelsStore.push(...remaining);
      return { count: initial - notificationChannelsStore.length };
    }
  },
  routingRule: {
    findMany: async () => routingRulesStore,
    create: async ({ data }: any) => {
      const item = { id: data.id || `RR-${Date.now()}`, createdAt: new Date(), ...data };
      routingRulesStore.unshift(item);
      return item;
    },
    deleteMany: async ({ where }: any = {}) => {
      const initial = routingRulesStore.length;
      const remaining = routingRulesStore.filter((r) => !matchWhere(r, where));
      routingRulesStore.length = 0;
      routingRulesStore.push(...remaining);
      return { count: initial - routingRulesStore.length };
    }
  },
  onCallSchedule: {
    findMany: async () => onCallSchedulesStore,
    create: async ({ data }: any) => {
      const item = { id: data.id || `OC-${Date.now()}`, ...data };
      onCallSchedulesStore.unshift(item);
      return item;
    },
    deleteMany: async ({ where }: any = {}) => {
      const initial = onCallSchedulesStore.length;
      const remaining = onCallSchedulesStore.filter((r) => !matchWhere(r, where));
      onCallSchedulesStore.length = 0;
      onCallSchedulesStore.push(...remaining);
      return { count: initial - onCallSchedulesStore.length };
    }
  },
  scanResult: {
    findMany: async () => scanResultsStore,
    create: async ({ data }: any) => {
      const item = { id: scanResultsStore.length + 1, scannedAt: new Date(), ...data };
      scanResultsStore.unshift(item);
      return item;
    }
  },
  $disconnect: async () => {}
};
