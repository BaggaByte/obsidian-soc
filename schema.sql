-- OBSIDIAN SOC Relational Schema
CREATE TABLE IF NOT EXISTS alerts (
    id VARCHAR(64) PRIMARY KEY,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    severity VARCHAR(16) NOT NULL,
    event_type VARCHAR(128) NOT NULL,
    source_ip VARCHAR(45) NOT NULL,
    dest_ip VARCHAR(45) NOT NULL,
    description TEXT,
    mitre_attack_id VARCHAR(32),
    confidence_score INT DEFAULT 80,
    acknowledged BOOLEAN DEFAULT FALSE,
    count INT DEFAULT 1,
    hash VARCHAR(128),
    signature_id VARCHAR(64),
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    raw_log JSONB
);

-- Dedicated Indexes for High-Throughput SOC Queries
CREATE INDEX IF NOT EXISTS idx_alerts_src_ip ON alerts(source_ip);
CREATE INDEX IF NOT EXISTS idx_alerts_dest_ip ON alerts(dest_ip);
CREATE INDEX IF NOT EXISTS idx_alerts_mitre_id ON alerts(mitre_attack_id);
CREATE INDEX IF NOT EXISTS idx_alerts_timestamp ON alerts(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_cursor_ts_id ON alerts(timestamp DESC, id DESC);

-- PostgreSQL Full-Text Search Vector & GIN Index
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce(event_type, '') || ' ' || coalesce(description, '') || ' ' || coalesce(source_ip, '') || ' ' || coalesce(dest_ip, ''))) STORED;

CREATE INDEX IF NOT EXISTS idx_alerts_fts ON alerts USING gin(search_vector);

CREATE TABLE IF NOT EXISTS scan_results (
    id SERIAL PRIMARY KEY,
    target_ip VARCHAR(45) NOT NULL,
    profile VARCHAR(64) NOT NULL,
    scanned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    open_ports JSONB NOT NULL,
    raw_output TEXT
);

CREATE TABLE IF NOT EXISTS firewall_rules (
    id VARCHAR(32) PRIMARY KEY,
    ip VARCHAR(45) UNIQUE NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    action VARCHAR(16) DEFAULT 'DROP',
    reason TEXT,
    applied_to_system BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS system_config (
    key VARCHAR(64) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Immutable Append-Only Audit Log Table (Retained 1 Year Minimum)
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    user_id VARCHAR(64) NOT NULL,
    action VARCHAR(32) NOT NULL,
    target_ip VARCHAR(45),
    alert_id VARCHAR(64),
    reason TEXT,
    analyst_ip VARCHAR(45) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);

-- Compressed Alert Archive Table (Older than 90 Days)
CREATE TABLE IF NOT EXISTS archived_alerts (
    id VARCHAR(64) PRIMARY KEY,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    severity VARCHAR(16) NOT NULL,
    event_type VARCHAR(128) NOT NULL,
    source_ip VARCHAR(64) NOT NULL,
    dest_ip VARCHAR(64) NOT NULL,
    description TEXT,
    mitre_attack_id VARCHAR(32),
    confidence_score INT DEFAULT 80,
    archived_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    anonymized BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_archived_alerts_src_ip ON archived_alerts(source_ip);
CREATE INDEX IF NOT EXISTS idx_archived_alerts_timestamp ON archived_alerts(timestamp DESC);

-- Notification Channels Table (Slack, MS Teams, Discord, SMTP Email)
CREATE TABLE IF NOT EXISTS notification_channels (
    id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(64) NOT NULL,
    type VARCHAR(16) NOT NULL,
    target TEXT NOT NULL,
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Smart Routing Rules Table
CREATE TABLE IF NOT EXISTS routing_rules (
    id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    condition_severity VARCHAR(32),
    condition_mitre VARCHAR(64),
    channel_id VARCHAR(32),
    recipient_email VARCHAR(128),
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- On-Call Rotation Schedule Table
CREATE TABLE IF NOT EXISTS on_call_schedules (
    id VARCHAR(32) PRIMARY KEY,
    analyst_name VARCHAR(64) NOT NULL,
    role VARCHAR(32) NOT NULL,
    email VARCHAR(128) NOT NULL,
    phone VARCHAR(32) NOT NULL,
    shift_start VARCHAR(32) NOT NULL,
    shift_end VARCHAR(32) NOT NULL,
    active BOOLEAN DEFAULT TRUE
);

