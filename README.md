# Production access

Before upgrading, prepare a private JSON operator file outside the repository. The production server will refuse to start without it. Use separate random values of at least 32 characters for JWT_SECRET and IPC_HMAC_SECRET. Rotate the JWT key on upgrade and whenever removing an operator to invalidate previous sessions.

With Node 24 and dependencies installed, pipe a password from a secret manager into `node scripts/new-operator.mjs operator viewer /private/operators.json`. The helper creates a new file and refuses to overwrite an existing one. Choose a lowercase username and the least privileged role needed. Each record has username, role and passwordHash. Multiple records may share a JSON array. Set SOC_USERS_FILE to its absolute host path and ensure the container service account can read it. Restart after changes. Use TLS for remote access.

The in-memory preview accounts are for local development only. The production login uses the operator file. Alert storage and live system integrations still require environment-specific validation.

## Browser access

The dashboard binds to 127.0.0.1 by default. Use localhost or 127.0.0.1 on the configured port. For a reverse proxy, set ALLOWED_ORIGINS to the exact HTTPS origin, for example https://console.example. Separate multiple origins with commas. Set HOST explicitly if the proxy requires a different bind address. Keep authentication enabled. Browser origin checks do not authenticate clients.

Run `node --test tests/origins.test.mjs` on Node 24 to check the policy, then `npm run build`.

<div align="center">
  <h1>🛡️ OBSIDIAN SOC</h1>
  <p><b>Enterprise-grade Security Operations Center & Command Dashboard</b></p>

  <p>
    <a href="https://github.com/BaggaByte/obsidian-soc/stargazers"><img src="https://img.shields.io/github/stars/BaggaByte/obsidian-soc?style=for-the-badge&color=00ff9d&logo=github" alt="Stars" /></a>
    <a href="https://github.com/BaggaByte/obsidian-soc/network/members"><img src="https://img.shields.io/github/forks/BaggaByte/obsidian-soc?style=for-the-badge&color=00ff9d&logo=github" alt="Forks" /></a>
    <a href="https://github.com/BaggaByte/obsidian-soc/issues"><img src="https://img.shields.io/github/issues/BaggaByte/obsidian-soc?style=for-the-badge&color=ff4757&logo=github" alt="Issues" /></a>
    <a href="https://github.com/BaggaByte/obsidian-soc/blob/main/LICENSE"><img src="https://img.shields.io/github/license/BaggaByte/obsidian-soc?style=for-the-badge&color=00ff9d" alt="MIT License" /></a>
  </p>
</div>

<br />

**OBSIDIAN SOC** is a modern, high-performance Security Operations Center (SOC) platform designed for real-time threat intelligence and incident response. It provides dynamic system telemetry streaming, IDS log integration, live threat intelligence enrichment, active Nmap port scanning, and automated host firewall mitigation—all presented in a sleek, high-density React dashboard.

---

## ✨ Core Features & Capabilities

- ⚡ **Real-Time Telemetry & Monitoring:** Live WebSocket stream hooked directly into underlying kernel metrics providing real-time data on CPU, RAM, active TCP/UDP connections, and network I/O.
- 🌍 **Geo-Threat Tracking:** Dynamic threat mapping with IP geolocation enrichment to visualize attack origins globally.
- 🎯 **MITRE ATT&CK Matrix:** Automatic mapping of network events and threat signatures to specific TTPs (Tactics, Techniques, and Procedures).
- 🛡️ **Active Mitigation & Incident Response:** Integrated firewall controls with a CAP_NET_ADMIN separated daemon for blocking malicious IPs. Includes smart whitelist verification to prevent self-lockout.
- 📊 **High-Density Analytics:** Beautiful Recharts data visualizations for threat severity distributions, active connection states, and incident correlations.
- 📡 **Sigma Rules & Sensor Management:** Centralized management for SIEM Sigma rules and remote sensor health monitoring.
- 🐳 **Containerized Ready:** Seamless deployment pipeline using Docker and Docker Compose for Node.js, PostgreSQL, and supporting services.

---

## 🏗️ Architecture

Obsidian SOC uses a decoupled architecture for maximum stability and performance:

1. **Frontend Presentation Layer**: A React 18 single-page application built with Vite and Tailwind CSS. It communicates securely with the backend via REST and WebSockets.
2. **Backend API & Orchestration**: A Node.js Express server handling API routing, database interactions via Prisma, rate-limiting, and JWT authentication.
3. **Real-Time Data Pipeline**: A native `ws` WebSocket server streaming continuous telemetry data from the host machine using `systeminformation`.
4. **Data Persistence**: PostgreSQL database storing user identities, audit logs, firewall rules, and persistent threat intelligence.

---

## 💻 Tech Stack

### Frontend
- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS (Dark Cyber-Terminal aesthetic)
- **Data Visualization:** Recharts & React-Leaflet
- **Icons:** Lucide-React
- **State Management:** React Context & Custom Hooks

### Backend
- **Server:** Node.js 20 + Express
- **Real-Time:** Native WebSocket API (`ws`)
- **Database:** PostgreSQL (managed via Prisma ORM)
- **Security:** Helmet, Express Rate Limit, bcrypt, JWT
- **Tools:** Suricata / Zeek Integrations & Nmap CLI wrappers

---

## 🚀 Quickstart Guide

### Prerequisites
- Node.js (v20+)
- Docker & Docker Compose (For PostgreSQL)
- (Optional) Suricata / Nmap installed on the host for advanced integrations

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/BaggaByte/obsidian-soc.git
   cd obsidian-soc
   ```

2. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   ```
   *Edit `.env` and configure your `DATABASE_URL`, `JWT_SECRET`, and `IPC_HMAC_SECRET`.*

3. **Spin up PostgreSQL via Docker**
   ```bash
   docker-compose up -d
   ```

4. **Install Dependencies & Seed Database**
   ```bash
   npm install
   npx prisma db push
   npm run seed
   ```

5. **Start the Platform**
   ```bash
   # Option A: Run the development server (Hot reloading enabled)
   npm run dev
   
   # Option B: Build and run production bundle
   npm run build
   npm start
   ```

6. **Access the Dashboard**
   Navigate to `http://localhost:3000` in your web browser. Login using the credentials defined in your `.env` or the default seeded admin account.

---

## 🛠️ Configuration & Environment

The application relies heavily on the `.env` file for configuration. Below are the critical variables you should review:

- `DATABASE_URL`: Connection string for PostgreSQL.
- `JWT_SECRET`: Secret key for signing authentication tokens. **Must be changed in production.**
- `IPC_HMAC_SECRET`: Secret used for authenticating communication with the privileged firewall daemon.
- `PORT`: The HTTP port the server will bind to (Default: 3000).
- `LOG_LEVEL`: Pino logger output level (info, debug, error).

---

## 🛡️ Security Posture

- **Privilege Separation**: Firewall actions are executed by a separate daemon requiring specific capabilities (`CAP_NET_ADMIN`), ensuring the main Node.js web server runs as an unprivileged user.
- **Authentication**: Stateless JWT-based authentication for the dashboard.
- **Rate Limiting**: Integrated `express-rate-limit` prevents brute-forcing on sensitive API endpoints.
- **Circuit Breaking**: Built-in circuit breakers for heavy operations like Nmap scanning to prevent accidental DoS against the local system.

---

## 🤝 Contributing

Contributions, issues, and feature requests are highly encouraged! 
Feel free to check out the [issues page](https://github.com/BaggaByte/obsidian-soc/issues). If you'd like to contribute:
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for more information.

<div align="center">
  <sub>Built with ❤️ by BaggaByte & Community</sub>
</div>

### Operator audit storage

Use Node 24 and set SOC_AUDIT_FILE to an absolute file in a private writable directory outside the web root. Compose mounts the audit_data volume there. The API returns the latest 1,000 entries and applies filters to this window. The database retains all entries. Monitor free space and back up the volume while stopped. Enforce access, retention and off-host archival separately. Local administrators can modify the file. The same file stores live and archived alerts including raw logs. Run a single server process. All alerts are loaded into memory at startup. Redacting archived IP fields does not remove identifiers from free text or old copies. External address enrichment is off by default in production. Only set SOC_ALLOW_EXTERNAL_INTEL=true after reviewing the provider and data policy.
