<div align="center">

<br />

# STRATASCALE // CLOUDSIM X

**A Simulation Framework for Dynamic Load Balancing and Elastic Auto-Scaling in Multi-AZ Cloud Environments**

<p>
  <img src="https://img.shields.io/badge/Python-3.12-181512?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-FF5400?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-18-181512?style=flat-square&logo=react&logoColor=61DAFB" alt="React 18" />
  <img src="https://img.shields.io/badge/Tailwind-v4-2563EB?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/WebSocket-Real--Time-059669?style=flat-square" alt="WebSocket Streaming" />
  <img src="https://img.shields.io/badge/Tests-5%2F5_Passing-181512?style=flat-square" alt="Pytest" />
</p>

<p>
  <a href="#architecture">Architecture</a> &nbsp;&middot;&nbsp;
  <a href="#quick-start">Quick Start</a> &nbsp;&middot;&nbsp;
  <a href="#interactive-demo-playbook">Demo Playbook</a> &nbsp;&middot;&nbsp;
  <a href="#interactive-backend-playground">API Playground</a> &nbsp;&middot;&nbsp;
  <a href="#mathematical-specification">Math Model</a> &nbsp;&middot;&nbsp;
  <a href="#empirical-benchmarks">Benchmarks</a>
</p>

<br />

</div>

---

## Overview

Cloud applications rarely experience uniform traffic. Diurnal cycles, viral flash crowds, and heavy-tailed request bursts push static infrastructure from under-utilized to saturated within seconds—while testing elasticity policies directly on live cloud providers incurs high financial cost and outage risk.

**StrataScale** is a full-stack discrete-tick cloud simulation framework and interactive mission-control workbench. It models heterogeneous VM tiers across three Availability Zones (`us-east-1a`, `us-east-1b`, `us-east-1c`), non-linear $M/M/k$-inspired CPU and queue contention, VM cold-start provisioning delays, graceful connection draining, SPECpower wattage/cost accounting, and live chaos fault injection—streamed in real time over WebSockets.

> [!NOTE]
> **One-Command Local Stack:** Running the FastAPI backend automatically serves the compiled React frontend at `http://127.0.0.1:8000` alongside interactive OpenAPI documentation at `/docs`.

---

## Capabilities Matrix

| Subsystem | Implemented Capabilities |
| :--- | :--- |
| **Data Plane (6 Routers)** | `adaptive_ai_score`, `power_of_two_choices`, `least_response_time`, `least_connections`, `weighted_round_robin`, `round_robin` |
| **Control Plane (5 Scalers)** | `hybrid_cost_aware`, `predictive_forecast` (Holt), `queue_slo` (Little's Law), `reactive_threshold`, `none` (static baseline) |
| **Workload Synthesis** | 5 arrival patterns (`flash_crowd`, `diurnal_wave`, `bursty_pareto`, `step_ramp`, `steady`) &times; 4 request mixes (`balanced`, `api_heavy`, `ml_surge`, `db_heavy`) |
| **Multi-AZ Fleet Physics** | 4 VM tiers (`micro-t3`, `compute-c6i`, `memory-r6i`, `turbo-c7g`), 6-state lifecycle (`PROVISIONING`, `HEALTHY`, `OVERLOADED`, `CORDONED`, `DRAINING`, `FAILED`) |
| **Live Operator & Chaos** | Per-node tier upgrade, cordon/uncordon, `+42%` noisy-neighbor stress, graceful drain, kill/revive, AZ `+110ms` impairment, burst waves |
| **Evaluation & Export** | Deterministic seeded A/B Benchmark Lab, live request trace stream (`200 OK` / `SLA BREACH` / `503 SHED`), run bookmarks, CSV & JSON export |

---

## Architecture

```mermaid
flowchart LR
    UI["React 18 + Vite + Tailwind UI<br/>Landing &middot; Live Cockpit &middot; Benchmark Lab"] <-->|"WebSocket /ws/simulation<br/>+ REST /api/*"| API["FastAPI Control Server<br/>backend/app/main.py"]
    API --> ENG["SimulationEngine<br/>backend/app/engine.py"]
    API --> BENCH["BenchmarkRunner<br/>backend/app/benchmark.py"]
    ENG --> TR["TrafficGenerator<br/>traffic.py"]
    ENG --> LB["LoadBalancer<br/>balancers.py"]
    ENG --> AS["AutoScaler + HoltForecaster<br/>autoscalers.py"]
    ENG --> CL["CloudNode Multi-AZ Pool<br/>cluster.py"]
    BENCH --> ENG
```

### Discrete-Tick Execution Loop (`1 Tick = 1.0 Simulated Second`)

```mermaid
sequenceDiagram
    participant T as TrafficGenerator
    participant L as LoadBalancer
    participant N as CloudNodes (3 AZs)
    participant A as AutoScaler
    participant W as WebSocket Clients

    T->>L: Synthesize request batch (API / DB / ML / ETL)
    L->>N: Dispatch each request to optimal routable node
    N->>N: Advance work items, M/M/k contention & SPECpower Watts
    N-->>A: Report CPU%, queue depth, p95 latency & predicted RPS
    A->>N: Trigger cold-start scale-out or cost-aware graceful drain
    N-->>W: Broadcast SimulationSnapshot + sampled RequestTraces
```

---

## Quick Start

### Option A — Single-Click PowerShell Launcher
```powershell
.\start.ps1
```
Open **`http://localhost:5173`**.

### Option B — Development Mode (Hot Reload)
```powershell
# Terminal 1 — FastAPI Backend (:8000)
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — Vite React Frontend (:5173)
cd frontend
npm install
npm run dev
```

### Option C — Single-Terminal Production Server
```powershell
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open **`http://127.0.0.1:8000`** (Swagger API explorer available at **`http://127.0.0.1:8000/docs`**).

---

## Interactive Demo Playbook

Follow these steps inside the UI to observe every core mechanism end-to-end:

<details>
<summary><strong>Stage 01 &mdash; Observe Static Overload vs. Adaptive Recovery</strong></summary>

1. Open the **Simulator** tab and click **`Static Collapse Demo`**.
2. Observe the 6 KPI cards as traffic ramps from `60` to `320 RPS`: `p95 Tail Latency` exceeds `1,500 ms` and dropped requests spike (`~32%` load shedding).
3. Without resetting, click **`Adaptive AI`** (Load Balancer) and **`Hybrid AI`** (Auto-Scaler) in the left **Control Deck**.
4. Watch **`+Booting`** badges and dashed **`BOOT 5T`** cards appear at the top of `us-east-1a/b/c`, `Queue Depth` drain to zero, and drop rate stabilize at **`0.0%`**.

</details>

<details>
<summary><strong>Stage 02 &mdash; Test Multi-AZ Failover & Live Node Operations</strong></summary>

1. Click the **`us-east-1a`** zone header in the Topology Mesh to inject a `+110 ms` network impairment. Watch `Adaptive AI` shift incoming `req/t` toward `us-east-1b` and `us-east-1c`.
2. Click **`+ turbo`** in the topology toolbar to provision an `8-vCPU` instance alongside smaller tiers.
3. Click any server card to open the **Node Inspector** and test **`Upgrade Tier`**, **`Cordon`**, **`Inject CPU Stress (+42%)`**, **`Graceful Drain`**, or **`Kill Instance`**.
4. Click **`Bookmark Snapshot`** in the bottom console to save runs and compare them side-by-side.

</details>

<details>
<summary><strong>Stage 03 &mdash; Run Controlled A/B Strategy Benchmarks</strong></summary>

1. Switch to the **Benchmark** tab.
2. Keep `seed = 42` and `ticks = 120`, optionally compose a custom `(LB x Scaler)` pair, and click **`Run Benchmark`**.
3. Sort the comparison table by **`SLA %`**, **`p95 Latency`**, or **`$/1k Req`** and inspect the synchronized overlay trajectories.

</details>

---

## Interactive Backend API Playground

Every UI action is backed by a clean REST + WebSocket endpoint. Start the backend (`127.0.0.1:8000`) and run these commands in a terminal while watching the live dashboard react in real time.

<details>
<summary><strong>1. Cluster Lifecycle &mdash; Health, Start, Pause, Single-Tick Step</strong></summary>

```bash
# Inspect backend health & active node count
curl -s http://127.0.0.1:8000/api/health

# Start real-time simulation loop
curl -s -X POST http://127.0.0.1:8000/api/simulation/start

# Advance exactly 1 simulated second
curl -s -X POST http://127.0.0.1:8000/api/simulation/step

# Reset cluster to clean initial seed
curl -s -X POST http://127.0.0.1:8000/api/simulation/reset
```

**PowerShell:**
```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
Invoke-RestMethod -Method Post http://127.0.0.1:8000/api/simulation/start
```

</details>

<details>
<summary><strong>2. Hot-Swap Policies & Workload Mix Mid-Run</strong></summary>

```bash
curl -s -X PUT http://127.0.0.1:8000/api/simulation/config \
  -H "Content-Type: application/json" \
  -d '{
    "seed": 42,
    "tick_interval_ms": 500,
    "initial_nodes": 4,
    "min_nodes": 2,
    "max_nodes": 18,
    "default_tier": "compute-c6i",
    "load_balancer": "adaptive_ai_score",
    "auto_scaler": "hybrid_cost_aware",
    "traffic_pattern": "flash_crowd",
    "workload_profile": "ml_surge",
    "base_rps": 60,
    "peak_rps": 320,
    "sla_latency_ms": 180
  }'
```

</details>

<details>
<summary><strong>3. Provision Heterogeneous VMs & Live Node Operations</strong></summary>

```bash
# Provision an 8-vCPU turbo instance in us-east-1b
curl -s -X POST http://127.0.0.1:8000/api/simulation/node/add \
  -H "Content-Type: application/json" \
  -d '{"tier": "turbo-c7g", "az": "us-east-1b"}'

# Cordon a node (stop new routing while draining active jobs)
curl -s -X POST http://127.0.0.1:8000/api/simulation/node/action \
  -H "Content-Type: application/json" \
  -d '{"node_id": "node-001", "action": "cordon"}'

# Vertically upgrade a node tier in-place
curl -s -X POST http://127.0.0.1:8000/api/simulation/node/action \
  -H "Content-Type: application/json" \
  -d '{"node_id": "node-001", "action": "upgrade"}'

# Inject +42% noisy-neighbor CPU stress for 12 ticks
curl -s -X POST http://127.0.0.1:8000/api/simulation/node/action \
  -H "Content-Type: application/json" \
  -d '{"node_id": "node-002", "action": "stress"}'
```

*Supported node actions:* `drain` &middot; `cordon` &middot; `uncordon` &middot; `upgrade` &middot; `stress` &middot; `revive`

</details>

<details>
<summary><strong>4. Chaos Fault Injection & Cluster Operator Commands</strong></summary>

```bash
# Inject +110ms AZ network degradation on us-east-1a
curl -s -X POST http://127.0.0.1:8000/api/simulation/chaos \
  -H "Content-Type: application/json" \
  -d '{"action": "az_outage", "target": "us-east-1a"}'

# Terminate a live instance
curl -s -X POST http://127.0.0.1:8000/api/simulation/chaos \
  -H "Content-Type: application/json" \
  -d '{"action": "kill_node"}'

# Heal all failed nodes & clear AZ network faults
curl -s -X POST http://127.0.0.1:8000/api/simulation/chaos \
  -H "Content-Type: application/json" \
  -d '{"action": "heal_all"}'

# Trigger an instant 4x burst wave or manual scale-out
curl -s -X POST http://127.0.0.1:8000/api/simulation/cluster/op \
  -H "Content-Type: application/json" \
  -d '{"action": "send_burst", "count": 2}'
```

*Supported cluster ops:* `force_scale_out` &middot; `force_scale_in` &middot; `rebalance_az` &middot; `flush_queues` &middot; `send_burst`

</details>

<details>
<summary><strong>5. WebSocket Stream, A/B Benchmark API & CSV Export</strong></summary>

```bash
# Run deterministic 5-strategy benchmark suite
curl -s -X POST http://127.0.0.1:8000/api/benchmark \
  -H "Content-Type: application/json" \
  -d '{"seed": 42, "ticks": 120, "traffic_pattern": "flash_crowd", "base_rps": 60, "peak_rps": 320, "sla_latency_ms": 180}'

# Export 20-column telemetry trace as CSV
curl -s -o stratascale_telemetry.csv http://127.0.0.1:8000/api/export/csv
```

```python
# Stream real-time SimulationSnapshot frames in Python
import asyncio, json, websockets

async def stream_metrics():
    async with websockets.connect("ws://127.0.0.1:8000/ws/simulation") as ws:
        while True:
            snap = json.loads(await ws.recv())
            m = snap["current_metrics"]
            print(
                f"t={m['tick']:03d} | rps={m['incoming_rps']:5.1f} | "
                f"pred={m['predicted_rps']:5.1f} | p95={m['p95_latency_ms']:5.1f}ms | "
                f"nodes={m['active_nodes']} | sla={m['sla_compliance_pct']}%"
            )

asyncio.run(stream_metrics())
```

</details>

---

## Mathematical Specification

<details>
<summary><strong>Contention Curve, Adaptive Routing Objective, Holt Forecasting & SPECpower Model</strong></summary>

### Adaptive AI Multi-Score Cost Function (`balancers.py`)
For routable node $n$ with normalized pressure $\tilde{\rho}_n = \frac{|A_n| + 1.4|Q^{\text{buf}}_n|}{M_n}$, the router selects $n^* = \arg\min_n J(n)$:

$$J(n) = 2.2\,\tilde{\rho}_n + 1.15\left(\frac{U^{\text{cpu}}_n}{100}\right) + 18.0\left(\max(0, \tilde{\rho}_n - 0.78)\right)^2 + \frac{\bar{L}_n + \Delta_{\text{AZ},n}}{50.0} + \frac{100.0 - H_n}{60.0}$$

### Holt Double Exponential Smoothing (`autoscalers.py`)
With $\alpha = 0.45$, $\beta = 0.28$, and forecast horizon $h = \max(3, T_{\text{cold}} + 2)$:

$$\ell_t = \alpha \lambda_t + (1-\alpha)(\ell_{t-1} + b_{t-1}), \qquad b_t = \beta(\ell_t - \ell_{t-1}) + (1-\beta)b_{t-1}$$

$$\hat{\lambda}_{t+h} = \max\!\left(1.0,\; \ell_t + b_t \sum_{i=1}^{h} 0.85^i\right)$$

### Non-Linear $M/M/k$ Saturation & SPECpower Wattage (`cluster.py`)
$$C(\rho) = \begin{cases} 1.0 + 0.45\rho & \rho < 0.70 \\ 1.315 + 8.5(\rho - 0.70)^{1.65} & \rho \ge 0.70 \end{cases}$$

$$P(u) = P_{\text{idle}} + (P_{\text{peak}} - P_{\text{idle}})\left(0.7u + 0.3u^{1.4}\right) \quad [\text{Watts}]$$

</details>

---

## Empirical Benchmarks

Deterministic evaluation (`seed = 42`, `120 ticks`, `60 -> 320 RPS`, `SLA = 180 ms`) under **Viral Flash Crowd**:

| Strategy | SLA % | Avg / p95 / p99 (ms) | Drop % | $/1k Req | Energy (kWh) | Osc Index |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Static + Round Robin | 31.07% | 408.2 / 2037.7 / 2773.7 | 32.15% | `$0.0020` | 0.0268 | 0.00 |
| Reactive + Least Conn | 49.77% | 193.1 / 727.9 / 881.3 | 6.96% | `$0.0037` | 0.0522 | 0.00 |
| Predictive + P2C | 43.48% | 233.8 / 859.6 / 1043.8 | 13.22% | `$0.0029` | 0.0427 | 0.00 |
| Queue SLO + Least Latency | 47.84% | 205.6 / 602.3 / 757.6 | 7.96% | `$0.0045` | 0.0554 | 0.00 |
| **Hybrid Cost-Aware + Adaptive AI** | **79.90%** | **87.0 / 418.5 / 461.1** | **0.00%** | `$0.0046` | 0.0676 | **0.00** |

> [!TIP]
> Under a `180 ms` SLA target, `20%` of the balanced workload consists of multi-tick `ml_inference` (`2 ticks`) and `batch_etl` (`3 ticks`) jobs, establishing the `~80%` SLA ceiling while achieving **`0.00%` dropped requests** and **`0.00` scaling oscillation**.

---

## Project Structure & Testing

```text
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI REST + WebSocket server & SPA mount
│   │   ├── engine.py                # Discrete-tick simulation orchestrator & chaos ops
│   │   ├── cluster.py               # CloudNode physics, tiers, AZs & power model
│   │   ├── balancers.py             # 6 dynamic load balancing algorithms
│   │   ├── autoscalers.py           # 5 auto-scaling policies + Holt forecaster
│   │   ├── traffic.py               # 5 traffic curves & 4 workload profiles
│   │   ├── benchmark.py             # Deterministic A/B strategy benchmark suite
│   │   └── models.py                # Pydantic v2 schemas
│   ├── tests/
│   │   └── test_simulation.py       # Unit & integration test suite
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.jsx                  # Mission-control shell & WebSocket client
│       └── components/              # LandingPage, TopologyCanvas, TelemetryCharts, ControlDeck, BenchmarkLab
├── scripts/
│   └── build_ppt.py                 # Automated presentation & chart generator
├── RESEARCH_PAPER_DOCUMENT.md       # IEEE/ACM paper reference & BibTeX
├── StrataScale_Presentation.pptx    # 10-slide presentation deck
└── start.ps1                        # One-click local launcher
```

Run the automated backend test suite:
```powershell
cd backend
pytest -v
```
