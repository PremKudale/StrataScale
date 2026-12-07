from __future__ import annotations

import asyncio
import csv
import io
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Set

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles

from .benchmark import run_benchmark_suite
from .engine import SimulationEngine
from .models import (
    BenchmarkRequest,
    BenchmarkResponse,
    ChaosAction,
    ClusterOpRequest,
    DrainNodeRequest,
    ManualNodeRequest,
    NodeActionRequest,
    SimulationConfig,
    SimulationSnapshot,
)

engine = SimulationEngine()
clients: Set[WebSocket] = set()
sim_task: asyncio.Task | None = None


async def broadcast_snapshot(snap: SimulationSnapshot) -> None:
    if not clients:
        return
    payload = snap.model_dump_json()
    stale: list[WebSocket] = []
    for ws in list(clients):
        try:
            await ws.send_text(payload)
        except Exception:
            stale.append(ws)
    for ws in stale:
        clients.discard(ws)


async def simulation_loop() -> None:
    while True:
        try:
            if engine.running and not engine.paused:
                snap = engine.step()
                await broadcast_snapshot(snap)
            await asyncio.sleep(engine.config.tick_interval_ms / 1000.0)
        except asyncio.CancelledError:
            break
        except Exception:
            await asyncio.sleep(0.5)


@asynccontextmanager
async def lifespan(_: FastAPI):
    global sim_task
    sim_task = asyncio.create_task(simulation_loop())
    yield
    if sim_task:
        sim_task.cancel()
        try:
            await sim_task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="StrataScale Cloud Simulation Framework",
    version="1.0.0",
    description="Dynamic Load Balancing & Auto-Scaling Simulation Engine",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "tick": engine.tick, "nodes": len(engine.nodes)}


@app.get("/api/simulation/state", response_model=SimulationSnapshot)
def get_state() -> SimulationSnapshot:
    return engine.snapshot()


@app.post("/api/simulation/start", response_model=SimulationSnapshot)
async def start_sim() -> SimulationSnapshot:
    engine.running = True
    engine.paused = False
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return snap


@app.post("/api/simulation/pause", response_model=SimulationSnapshot)
async def pause_sim() -> SimulationSnapshot:
    engine.paused = not engine.paused
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return snap


@app.post("/api/simulation/step", response_model=SimulationSnapshot)
async def step_sim() -> SimulationSnapshot:
    engine.running = True
    engine.paused = True
    snap = engine.step()
    await broadcast_snapshot(snap)
    return snap


@app.post("/api/simulation/reset", response_model=SimulationSnapshot)
async def reset_sim(config: SimulationConfig | None = None) -> SimulationSnapshot:
    was_running = engine.running
    snap = engine.reset(config)
    engine.running = was_running
    engine.paused = False
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return snap


@app.put("/api/simulation/config", response_model=SimulationSnapshot)
async def update_config(config: SimulationConfig) -> SimulationSnapshot:
    engine.update_config_live(config)
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return snap


@app.post("/api/simulation/chaos")
async def trigger_chaos(payload: ChaosAction) -> dict:
    message = engine.inject_chaos(payload)
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return {"message": message, "snapshot": snap}


@app.post("/api/simulation/node/add")
async def manual_add_node(payload: ManualNodeRequest) -> dict:
    node = engine.add_node(tier=payload.tier, boot_ticks=payload.boot_ticks, az=payload.az)
    engine._record_event(
        "scale_out",
        1,
        f"Manual provision: {node.name} ({node.tier.value}, {node.az})",
    )
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return {"message": f"Provisioned {node.name}", "snapshot": snap}


@app.post("/api/simulation/node/drain")
async def manual_drain_node(payload: DrainNodeRequest) -> dict:
    message = engine.drain_node(payload.node_id)
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return {"message": message, "snapshot": snap}


@app.post("/api/simulation/node/action")
async def run_node_action(payload: NodeActionRequest) -> dict:
    message = engine.node_action(payload)
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return {"message": message, "snapshot": snap}


@app.post("/api/simulation/cluster/op")
async def run_cluster_op(payload: ClusterOpRequest) -> dict:
    message = engine.cluster_op(payload)
    snap = engine.snapshot()
    await broadcast_snapshot(snap)
    return {"message": message, "snapshot": snap}


@app.post("/api/benchmark", response_model=BenchmarkResponse)
def execute_benchmark(req: BenchmarkRequest) -> BenchmarkResponse:
    return run_benchmark_suite(req)


@app.get("/api/export/csv")
def export_csv() -> StreamingResponse:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "tick",
            "sim_time_sec",
            "incoming_rps",
            "predicted_rps",
            "processed_rps",
            "dropped_rps",
            "avg_latency_ms",
            "p95_latency_ms",
            "p99_latency_ms",
            "avg_cpu_util",
            "avg_mem_util",
            "active_nodes",
            "provisioning_nodes",
            "draining_nodes",
            "total_queue_depth",
            "sla_compliance_pct",
            "hourly_cost_rate",
            "cumulative_cost_usd",
            "power_kw",
            "cumulative_kwh",
        ]
    )
    for m in engine.history:
        writer.writerow(
            [
                m.tick,
                m.sim_time_sec,
                m.incoming_rps,
                m.predicted_rps,
                m.processed_rps,
                m.dropped_rps,
                m.avg_latency_ms,
                m.p95_latency_ms,
                m.p99_latency_ms,
                m.avg_cpu_util,
                m.avg_mem_util,
                m.active_nodes,
                m.provisioning_nodes,
                m.draining_nodes,
                m.total_queue_depth,
                m.sla_compliance_pct,
                m.hourly_cost_rate,
                m.cumulative_cost_usd,
                m.power_kw,
                m.cumulative_kwh,
            ]
        )
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=stratascale_telemetry.csv"},
    )


@app.websocket("/ws/simulation")
async def ws_simulation(websocket: WebSocket) -> None:
    await websocket.accept()
    clients.add(websocket)
    try:
        await websocket.send_text(engine.snapshot().model_dump_json())
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text('{"type":"pong"}')
    except WebSocketDisconnect:
        clients.discard(websocket)
    except Exception:
        clients.discard(websocket)


DIST_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if DIST_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(DIST_DIR), html=True), name="frontend")
