# CronMatrix ⏱️🔥

> **Multi-Cron Timeline Inspector & Collision Detector**  
> *Simulate concurrent schedules, detect peak database lock contention, auto-stagger collisions, and translate natural language into cron expressions.*

---

## 🚀 The Daily Friction It Solves

Backend developers and DevOps engineers manage dozens of cron schedules across microservices, Kubernetes CronJobs, AWS EventBridge, and Celery beats:
1. **Hidden Cron Collisions**: Most developers set schedules to "convenient" round hours (`0 0 * * *`, `0 2 * * *`). Suddenly, 5 different heavy batch jobs (database backups, search index rebuilds, analytics rollups, billing invoice processors) fire at the exact same minute. This causes **connection pool exhaustion, severe CPU spikes, and database transaction deadlocks**.
2. **Single-Job Blindness**: Tools like crontab.guru only inspect one expression in isolation. They cannot visualize what happens when multiple services interact concurrently.
3. **Complex Syntax Friction**: Converting human intent ("every 15 minutes on weekdays between 9am and 5pm") into 5-part cron syntax often leads to subtle off-by-one errors.

**CronMatrix** solves this by providing a unified, multi-schedule 24-hour visual heat-timeline, instant collision detection, and 1-click **Auto-Stagger Optimization**.

---

## 🔒 Security Architecture: Zero-Leak Guarantee

- **Browser Content Security Policy (CSP)**:
  ```http
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; font-src 'self' data:; object-src 'none'; base-uri 'self';
  ```
  `connect-src 'none'` cryptographically ensures zero outbound network calls. Your internal service names and schedule topologies remain strictly on your local device.
- **Zero Third-Party Telemetry**:
  100% in-browser memory computation.

---

## ✨ Features

- **🔥 24-Hour Concurrency Heatmap**:
  Visualizes peak simultaneous executions across all 1,440 minutes of the day. Color codes calm execution vs dangerous collision hotspots.
- **🚨 Intelligent Collision Detector**:
  Identifies any minute where $\ge 2$ jobs fire concurrently, categorizing severity into *Moderate*, *High*, and *Critical*.
- **🪄 1-Click Auto-Stagger Optimizer**:
  Automatically analyzes collision hotspots and calculates smart minute offsets (+5m, +10m) to distribute workload smoothly across available intervals.
- **🗣️ Natural Language to Cron Translator**:
  Type human colloquial phrases (*"every 15 minutes"*, *"daily at 2am"*, *"weekdays at 9:30am"*) to generate exact 5-part cron expressions instantly.
- **📅 Upcoming Executions Preview**:
  Calculates the next 5 exact execution timestamps with relative countdowns (*"in 3h 15m"*).

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Bundler**: [Vite 6](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Testing**: [Vitest](https://vitest.dev/) (100% passing test coverage for parser, collision simulation, and natural language engine)

---

## 🚀 Quickstart

```bash
# Clone the repository
git clone https://github.com/SPY-Github22/cronmatrix.git
cd cronmatrix

# Install dependencies
npm install

# Run unit tests
npm test

# Launch local app
npm run dev
```

Open [http://localhost:5175](http://localhost:5175) in your browser.

---

## 🧪 Automated Tests

Run the Vitest test suite:
```bash
npm test
```

Includes 14 automated tests covering:
- Standard 5-part cron parsing, range expansions, and step intervals
- Discrete minute simulation over 1,440 timeline slots
- Peak concurrency collision detection and severity categorization
- Auto-stagger offset recommendation algorithms
- Natural language colloquial phrase translation

---

## 📄 License

MIT © 2026 CronMatrix Contributors
