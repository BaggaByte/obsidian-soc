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

**OBSIDIAN SOC** is a modern, full-stack Security Operations Center (SOC) platform. It provides real-time system telemetry streaming, Suricata EVE JSON IDS log tailing, live threat intelligence enrichment, active Nmap port scanning, and automated host firewall mitigation—all presented in a sleek, high-density React dashboard.

---

## ✨ Core Features

- ⚡ **Real-Time Telemetry:** Live WebSocket stream hooked directly into underlying kernel metrics (CPU, RAM, network I/O, active TCP connections).
- 🌍 **Geo-Threat Tracking:** Dynamic threat mapping and IP geolocation enrichment.
- 🎯 **MITRE ATT&CK Matrix:** Automatic mapping of threat signatures to TTPs (Tactics, Techniques, and Procedures).
- 🛡️ **Active Mitigation:** Integrated firewall controls with smart whitelist verification to prevent self-lockout.
- 📊 **High-Density Analytics:** Beautiful Recharts data visualizations for threat severity, risk distributions, and network behavior.
- 🐳 **Containerized Ready:** Seamless deployment via Docker Compose (Node.js, PostgreSQL 15, InfluxDB).

---

## 💻 Tech Stack

### Frontend
- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS (Dark Cyber-Terminal aesthetic)
- **Data Viz:** Recharts & React-Leaflet
- **Icons:** Lucide-React

### Backend
- **Server:** Node.js 20 + Express
- **Real-Time:** Native WebSocket API (`ws`)
- **Database:** PostgreSQL (managed via Prisma ORM) + InfluxDB 
- **Security Tools:** Suricata / Zeek Integrations & Nmap CLI wrappers

---

## 🚀 Quickstart

### Prerequisites
- Node.js (v20+)
- Docker & Docker Compose
- PostgreSQL (or use the provided docker-compose)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/BaggaByte/obsidian-soc.git
   cd obsidian-soc
   ```

2. **Set up Environment Variables**
   ```bash
   cp .env.example .env
   # Edit .env with your specific secrets and database credentials
   ```

3. **Spin up the Database**
   ```bash
   docker-compose up -d
   ```

4. **Install Dependencies & Seed DB**
   ```bash
   npm install
   npx prisma db push
   npm run seed
   ```

5. **Start the Platform**
   ```bash
   # Run the development server
   npm run dev
   
   # OR build and run production
   npm run build
   npm run start
   ```

6. **Access the Dashboard**
   Navigate to `http://localhost:3000` in your browser!

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! 
Feel free to check out the [issues page](https://github.com/BaggaByte/obsidian-soc/issues). If you'd like to contribute, please fork the repository and make changes as you'd like. Pull requests are warmly welcome.

## 📝 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for more information.

<div align="center">
  <sub>Built with ❤️ by BaggaByte & Community</sub>
</div>
