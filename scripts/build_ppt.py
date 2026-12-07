from __future__ import annotations

import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT / "backend"
IMG_DIR = ROOT / "frontend" / "public" / "images"
ASSET_TMP = ROOT / "scripts" / "_ppt_assets"
ASSET_TMP.mkdir(parents=True, exist_ok=True)

sys.path.insert(0, str(BACKEND_DIR))

from app.benchmark import run_benchmark_suite  # noqa: E402
from app.models import BenchmarkRequest, TrafficPatternType  # noqa: E402
from app.traffic import TrafficGenerator  # noqa: E402

C_WHITE = RGBColor(255, 255, 255)
C_BG_SOFT = RGBColor(244, 244, 245)
C_INK = RGBColor(24, 21, 18)
C_MUTED = RGBColor(92, 88, 84)
C_ORANGE = RGBColor(255, 84, 0)
C_BUTTER = RGBColor(254, 247, 214)
C_SKY = RGBColor(227, 238, 255)
C_PEACH = RGBColor(253, 233, 223)
C_LAVENDER = RGBColor(247, 235, 241)
C_BLUE = RGBColor(37, 99, 235)
C_BORDER = RGBColor(228, 228, 231)

FONT_HEAD = "Segoe UI"
FONT_BODY = "Segoe UI"
FONT_MONO = "Consolas"


def make_rounded_image(
    src_path: Path,
    out_path: Path,
    size: tuple[int, int],
    radius: int = 44,
    notches: str = "none",
    tint_cerulean: bool = False,
) -> Path:
    im = Image.open(src_path).convert("RGBA")
    tw, th = size
    sw, sh = im.size
    target_ratio = tw / th
    src_ratio = sw / sh
    if src_ratio > target_ratio:
        new_w = int(sh * target_ratio)
        left = (sw - new_w) // 2
        im = im.crop((left, 0, left + new_w, sh))
    else:
        new_h = int(sw / target_ratio)
        top = (sh - new_h) // 2
        im = im.crop((0, top, sw, top + new_h))
    im = im.resize((tw, th), Image.Resampling.LANCZOS)

    if tint_cerulean:
        overlay = Image.new("RGBA", (tw, th), (62, 136, 194, 135))
        im = Image.alpha_composite(im, overlay)

    mask = Image.new("L", (tw, th), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle([(0, 0), (tw, th)], radius=radius, fill=255)

    if notches == "hero":
        draw.rounded_rectangle([(int(tw * 0.29), -20), (int(tw * 0.35), 44)], radius=24, fill=0)
        draw.rounded_rectangle([(-20, int(th * 0.72)), (42, int(th * 0.84))], radius=22, fill=0)
        draw.rounded_rectangle([(tw - 42, int(th * 0.72)), (tw + 20, int(th * 0.84))], radius=22, fill=0)
    elif notches == "cta":
        draw.rounded_rectangle([(-20, -20), (140, 62)], radius=26, fill=0)
        draw.rounded_rectangle([(int(tw * 0.43), -20), (int(tw * 0.51), 56)], radius=24, fill=0)
        draw.rounded_rectangle([(tw - 130, -20), (tw + 20, 68)], radius=26, fill=0)
        draw.rounded_rectangle([(-20, th - 60), (int(tw * 0.28), th + 20)], radius=26, fill=0)
        draw.rounded_rectangle([(int(tw * 0.54), th - 56), (int(tw * 0.62), th + 20)], radius=22, fill=0)
        draw.rounded_rectangle([(tw - 100, th - 56), (tw + 20, th + 20)], radius=22, fill=0)

    out = Image.new("RGBA", (tw, th), (255, 255, 255, 0))
    out.paste(im, (0, 0), mask)
    out.save(out_path, format="PNG")
    return out_path


def generate_clean_charts() -> dict[str, Path]:
    plt.rcParams["font.family"] = "sans-serif"
    plt.rcParams["font.sans-serif"] = ["Segoe UI", "Arial", "DejaVu Sans"]
    plt.rcParams["axes.edgecolor"] = "#E4E4E7"
    plt.rcParams["axes.linewidth"] = 0.8

    paths: dict[str, Path] = {}

    fig, ax = plt.subplots(figsize=(6.8, 3.8), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FAFAFA")
    ticks = list(range(120))
    patterns = [
        (TrafficPatternType.FLASH_CROWD, "Flash Spike", "#FF5400", 2.4),
        (TrafficPatternType.DIURNAL_WAVE, "Day/Night Wave", "#2563EB", 2.1),
        (TrafficPatternType.BURSTY_PARETO, "Random Bursts", "#7C3AED", 1.5),
        (TrafficPatternType.STEP_RAMP, "Step Load", "#059669", 1.9),
    ]
    for pat, label, color, lw in patterns:
        tg = TrafficGenerator(seed=42)
        vals = [tg.target_rps(t, pat, 60.0, 320.0) for t in ticks]
        ax.plot(ticks, vals, label=label, color=color, lw=lw, alpha=0.92)

    ax.set_ylim(20, 425)
    ax.set_xlabel("Time (Seconds)", fontsize=9.5, color="#181512")
    ax.set_ylabel("Requests / Second", fontsize=9.5, color="#181512")
    ax.tick_params(labelsize=8.5, colors="#5C5854")
    ax.grid(True, linestyle=":", alpha=0.55, color="#D4D4D8")
    ax.legend(loc="upper center", ncol=4, fontsize=7.8, frameon=True, facecolor="#FFFFFF")
    plt.tight_layout()
    p_traf = ASSET_TMP / "easy_traffic.png"
    fig.savefig(p_traf, dpi=300)
    plt.close(fig)
    paths["traffic"] = p_traf

    bench_flash = run_benchmark_suite(BenchmarkRequest(seed=42, ticks=120, traffic_pattern=TrafficPatternType.FLASH_CROWD, base_rps=60, peak_rps=320, sla_latency_ms=180))
    bench_diurnal = run_benchmark_suite(BenchmarkRequest(seed=42, ticks=120, traffic_pattern=TrafficPatternType.DIURNAL_WAVE, base_rps=60, peak_rps=320, sla_latency_ms=180))
    bench_pareto = run_benchmark_suite(BenchmarkRequest(seed=42, ticks=120, traffic_pattern=TrafficPatternType.BURSTY_PARETO, base_rps=60, peak_rps=320, sla_latency_ms=180))
    bench_step = run_benchmark_suite(BenchmarkRequest(seed=42, ticks=120, traffic_pattern=TrafficPatternType.STEP_RAMP, base_rps=60, peak_rps=320, sla_latency_ms=180))

    fig, ax = plt.subplots(figsize=(6.8, 4.0), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FAFAFA")
    palette = ["#E11D48", "#D97706", "#7C3AED", "#2563EB", "#059669"]
    for idx, r in enumerate(bench_flash.results):
        ax.plot(
            range(1, len(r.latency_series) + 1),
            r.latency_series,
            label=r.name,
            color=palette[idx],
            lw=2.4 if idx == 4 else 1.5,
            alpha=0.98 if idx == 4 else 0.72,
        )
    ax.axhline(180, color="#FF5400", ls="--", lw=1.6, label="Target Speed (180 ms)")
    ax.set_ylim(0, 2900)
    ax.set_xlabel("Time (Seconds)", fontsize=9.5, color="#181512")
    ax.set_ylabel("Response Wait Time (ms)", fontsize=9.5, color="#181512")
    ax.tick_params(labelsize=8.5, colors="#5C5854")
    ax.grid(True, linestyle=":", alpha=0.55, color="#D4D4D8")
    ax.legend(loc="upper left", fontsize=7.5, frameon=True, facecolor="#FFFFFF")
    plt.tight_layout()
    p_flash = ASSET_TMP / "easy_flash_latency.png"
    fig.savefig(p_flash, dpi=300)
    plt.close(fig)
    paths["flash_latency"] = p_flash

    fig, ax = plt.subplots(figsize=(6.8, 4.0), dpi=300)
    fig.patch.set_facecolor("#FFFFFF")
    ax.set_facecolor("#FAFAFA")
    regimes = ["Flash Spike", "Day/Night Wave", "Random Bursts", "Step Load"]
    benches = [bench_flash, bench_diurnal, bench_pareto, bench_step]
    x = np.arange(len(regimes))
    width = 0.25

    s_static = [b.results[0].sla_compliance_pct for b in benches]
    s_reactive = [b.results[1].sla_compliance_pct for b in benches]
    s_hybrid = [b.results[4].sla_compliance_pct for b in benches]

    b1 = ax.bar(x - width, s_static, width, label="Static (No Scaling)", color="#E4E4E7", edgecolor="#A1A1AA")
    b2 = ax.bar(x, s_reactive, width, label="Reactive Scaling", color="#93C5FD", edgecolor="#2563EB")
    b3 = ax.bar(x + width, s_hybrid, width, label="Smart Hybrid + AI", color="#FF5400")

    for bars, col in [(b1, "#5C5854"), (b2, "#1E40AF"), (b3, "#181512")]:
        for bar in bars:
            h = bar.get_height()
            ax.text(bar.get_x() + bar.get_width() / 2, h + 1.8, f"{h:.0f}%", ha="center", va="bottom", fontsize=8, fontweight="bold", color=col)

    ax.set_ylim(0, 108)
    ax.set_xticks(x)
    ax.set_xticklabels(regimes, fontsize=9, color="#181512")
    ax.set_ylabel("Requests Meeting Target (%)", fontsize=9.5, color="#181512")
    ax.grid(axis="y", linestyle=":", alpha=0.55, color="#D4D4D8")
    ax.legend(loc="upper center", ncol=3, fontsize=7.8, frameon=True, facecolor="#FFFFFF")
    plt.tight_layout()
    p_sla = ASSET_TMP / "easy_multi_sla.png"
    fig.savefig(p_sla, dpi=300)
    plt.close(fig)
    paths["multi_sla"] = p_sla

    return paths


def add_rect(slide, left, top, width, height, fill_color, border_color=None, rounded=True):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(left), Inches(top), Inches(width), Inches(height))
    if rounded:
        try:
            shp.adjustments[0] = 0.09
        except Exception:
            pass
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill_color
    if border_color:
        shp.line.color.rgb = border_color
        shp.line.width = Pt(0.8)
    else:
        shp.line.fill.background()
    return shp


def add_text(
    slide,
    left,
    top,
    width,
    height,
    text,
    size=14,
    color=C_INK,
    bold=False,
    font=FONT_BODY,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Pt(2)
    tf.margin_right = Pt(2)
    tf.margin_top = Pt(2)
    tf.margin_bottom = Pt(2)
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.name = font
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    return tb


def add_header(slide, eyebrow: str, title: str, slide_num: int):
    add_text(slide, 0.70, 0.36, 6.0, 0.28, eyebrow.upper(), size=9.5, color=C_ORANGE, bold=True, font=FONT_MONO)
    add_text(slide, 0.70, 0.62, 10.4, 0.55, title, size=26, color=C_INK, bold=False, font=FONT_HEAD)
    pill = add_rect(slide, 11.45, 0.44, 1.20, 0.34, C_BG_SOFT, rounded=True)
    pill.adjustments[0] = 0.5
    add_text(slide, 11.45, 0.44, 1.20, 0.34, f"S · {slide_num:02d}/10", size=9, color=C_MUTED, font=FONT_MONO, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    add_rect(slide, 0.70, 1.24, 11.95, 0.015, C_BORDER, rounded=False)


def set_notes(slide, text: str):
    slide.notes_slide.notes_text_frame.text = text


def build_deck() -> Path:
    charts = generate_clean_charts()
    hero_img = make_rounded_image(IMG_DIR / "hero-cloud-datacenter.jpg", ASSET_TMP / "e_hero.png", (1600, 680), radius=48, notches="hero")
    cta_img = make_rounded_image(IMG_DIR / "showcase-server-racks.jpg", ASSET_TMP / "e_cta.png", (1600, 760), radius=48, notches="cta", tint_cerulean=True)
    racks_img = make_rounded_image(IMG_DIR / "showcase-server-racks.jpg", ASSET_TMP / "e_racks.png", (760, 560), radius=36)
    iso_campus = make_rounded_image(IMG_DIR / "iso-cluster-site.jpg", ASSET_TMP / "e_campus.png", (520, 440), radius=32)
    iso_scale = make_rounded_image(IMG_DIR / "iso-stage-scale.jpg", ASSET_TMP / "e_scale.png", (520, 440), radius=32)

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    s1 = prs.slides.add_slide(blank)
    add_text(s1, 0.70, 0.38, 4.5, 0.3, "Cloud Computing Project Presentation", size=11, color=C_MUTED)
    add_rect(s1, 6.45, 0.34, 0.44, 0.34, C_INK, rounded=True)
    add_text(s1, 6.45, 0.34, 0.44, 0.34, "S", size=12, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    p_tag = add_rect(s1, 11.00, 0.35, 1.65, 0.32, C_INK, rounded=True)
    p_tag.adjustments[0] = 0.5
    add_text(s1, 11.00, 0.35, 1.65, 0.32, "StrataScale · 2026", size=9.5, color=C_WHITE, bold=True, font=FONT_MONO, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    add_text(
        s1, 0.70, 0.98, 7.8, 1.48,
        "DYNAMIC LOAD BALANCING &\nAUTO-SCALING IN THE CLOUD",
        size=33, color=C_INK, font=FONT_HEAD
    )
    add_text(
        s1, 8.60, 1.12, 4.05, 1.0,
        "A simulation framework to test how cloud servers handle sudden traffic, scale smartly, and stay fast without wasting money.",
        size=13, color=C_MUTED
    )

    s1.shapes.add_picture(str(hero_img), Inches(0.70), Inches(2.65), width=Inches(11.95), height=Inches(4.35))

    add_rect(s1, 1.20, 4.85, 3.85, 1.72, C_INK, border_color=C_WHITE, rounded=True)
    b_or = add_rect(s1, 1.42, 5.05, 1.60, 0.26, C_ORANGE, rounded=True)
    b_or.adjustments[0] = 0.5
    add_text(s1, 1.42, 5.05, 1.60, 0.26, "PROJECT TOPIC", size=8.5, color=C_WHITE, bold=True, font=FONT_MONO, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    add_text(s1, 1.42, 5.42, 3.4, 0.35, "StrataScale Simulator", size=15.5, color=C_WHITE, bold=True)
    add_text(s1, 1.42, 5.82, 3.4, 0.55, "Topic -> Core Concepts -> What We Built", size=11, color=RGBColor(212, 212, 216))
    set_notes(s1, "Welcome! Today I present StrataScale: A Simulation Framework for Dynamic Load Balancing and Auto-Scaling in Cloud Environments.")

    s2 = prs.slides.add_slide(blank)
    add_header(s2, "Part 1 · The Topic", "What is this project really about?", 2)
    add_text(s2, 0.70, 1.75, 4.2, 1.45, "Keeping apps fast & cheap when users surge", size=24, color=C_INK, font=FONT_HEAD)
    add_text(s2, 0.70, 3.40, 4.1, 1.5, "Apps don't get steady traffic. They get sudden spikes (flash sales, viral posts) and quiet nights.", size=13.5, color=C_MUTED)
    p2 = add_rect(s2, 0.70, 5.25, 3.20, 0.52, C_INK, rounded=True)
    p2.adjustments[0] = 0.5
    add_text(s2, 0.70, 5.25, 3.20, 0.52, "Why Simulate? Zero Cloud Bill Risk", size=11, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    cards_s2 = [
        (5.25, 1.65, 3.60, 2.45, C_PEACH, "Too Few Servers", "App Crashes", "Users wait forever or get 503 errors during spikes."),
        (9.05, 1.65, 3.60, 2.45, C_BUTTER, "Too Many Servers", "Money Wasted", "Servers sit idle at night burning cloud budget & power."),
        (5.25, 4.35, 7.40, 2.50, C_SKY, "Our Project Goal", "Build a Safe Virtual Cloud Sandbox", "Test smart routing & automatic scaling strategies safely before deploying to real AWS/GCP clusters."),
    ]
    for x, y, w, h, bg, tag, title, sub in cards_s2:
        add_rect(s2, x, y, w, h, bg, rounded=True)
        add_text(s2, x + 0.30, y + 0.28, w - 0.6, 0.30, tag.upper(), size=9.5, color=C_ORANGE, bold=True, font=FONT_MONO)
        add_text(s2, x + 0.30, y + 0.68, w - 0.6, 0.42, title, size=18, color=C_INK, bold=True, font=FONT_HEAD)
        add_text(s2, x + 0.30, y + 1.22, w - 0.6, 1.0, sub, size=12.5, color=C_MUTED)
    set_notes(s2, "Websites face unpredictable traffic. Too few servers crash the app; too many servers waste money. Our simulator tests strategies safely.")

    s3 = prs.slides.add_slide(blank)
    add_header(s3, "Part 2 · Core Concept 01", "What is Dynamic Load Balancing?", 3)
    add_rect(s3, 0.70, 1.55, 5.85, 5.35, C_BG_SOFT, rounded=True)
    add_text(s3, 0.98, 1.80, 5.3, 0.32, "THINK OF IT AS A SMART TRAFFIC COP", size=9.5, color=C_ORANGE, bold=True, font=FONT_MONO)
    add_text(s3, 0.98, 2.15, 5.3, 0.60, "Sends each user to the best free server", size=17, color=C_INK, bold=True)
    add_rect(s3, 2.35, 3.00, 2.55, 0.55, C_INK, rounded=True)
    add_text(s3, 2.35, 3.00, 2.55, 0.55, "Load Balancer", size=12, color=C_WHITE, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    add_text(s3, 1.55, 3.65, 1.0, 0.4, "Busy", size=11, color=C_MUTED, align=PP_ALIGN.CENTER)
    add_text(s3, 4.65, 3.65, 1.0, 0.4, "Free!", size=11, color=C_ORANGE, bold=True, align=PP_ALIGN.CENTER)
    add_rect(s3, 1.00, 4.20, 2.40, 1.25, C_PEACH, rounded=True)
    add_text(s3, 1.15, 4.35, 2.1, 0.35, "Server A (95% CPU)", size=12, color=C_INK, bold=True, align=PP_ALIGN.CENTER)
    add_text(s3, 1.15, 4.78, 2.1, 0.45, "Skip - Slow Queue", size=11, color=C_MUTED, align=PP_ALIGN.CENTER)
    add_rect(s3, 3.80, 4.20, 2.40, 1.25, C_SKY, rounded=True)
    add_text(s3, 3.95, 4.35, 2.1, 0.35, "Server B (22% CPU)", size=12, color=C_INK, bold=True, align=PP_ALIGN.CENTER)
    add_text(s3, 3.95, 4.78, 2.1, 0.45, "Route Here - Fast!", size=11, color=C_BLUE, bold=True, align=PP_ALIGN.CENTER)
    add_text(s3, 1.00, 5.80, 5.25, 0.85, "Static routing takes turns blindly. Dynamic routing checks live speed, CPU & queues before deciding.", size=11.5, color=C_MUTED, align=PP_ALIGN.CENTER)

    strategies = [
        (C_BG_SOFT, "Round Robin (Simple)", "Takes turns 1-2-3 blindly, even if Server 1 is overloaded."),
        (C_BUTTER, "Least Connections", "Picks whichever server currently has the fewest active users."),
        (C_SKY, "Least Response Time", "Measures real-time speed and routes to the fastest server."),
        (C_LAVENDER, "Power of Two Choices", "Picks 2 random servers and sends traffic to the lighter one."),
        (C_INK, "Adaptive AI Score (Best)", "Checks CPU + Queue + Speed + Health all together."),
    ]
    for idx, (bg, name, desc) in enumerate(strategies):
        y = 1.55 + idx * 1.10
        add_rect(s3, 6.80, y, 5.85, 0.94, bg, rounded=True)
        dark = (bg == C_INK)
        add_text(s3, 7.05, y + 0.14, 5.35, 0.32, name, size=13.5, color=C_WHITE if dark else C_INK, bold=True)
        add_text(s3, 7.05, y + 0.48, 5.35, 0.38, desc, size=11, color=RGBColor(212, 212, 216) if dark else C_MUTED)
    set_notes(s3, "Concept 1: Dynamic Load Balancing routes each user to the healthiest, fastest server instead of blindly taking turns.")

    s4 = prs.slides.add_slide(blank)
    add_header(s4, "Part 2 · Core Concept 02", "What is Elastic Auto-Scaling?", 4)
    add_rect(s4, 0.70, 1.55, 4.70, 5.35, C_SKY, rounded=True)
    add_text(s4, 0.98, 1.82, 4.15, 0.30, "ELASTICITY IN ACTION", size=9.5, color=C_BLUE, bold=True, font=FONT_MONO)
    add_text(s4, 0.98, 2.18, 4.15, 0.70, "Grow when busy.\nShrink when quiet.", size=20, color=C_INK, font=FONT_HEAD)
    s4.shapes.add_picture(str(iso_scale), Inches(1.25), Inches(3.22), width=Inches(3.60))

    scale_concepts = [
        (C_PEACH, "1. The Cold-Start Problem", "A new cloud server isn't instant - it takes time to boot up before helping users."),
        (C_BUTTER, "2. Reactive Scaling (Wait & React)", "Waits until CPU hits 75%, then adds servers. Often too late during sudden spikes!"),
        (C_SKY, "3. Predictive Scaling (Look Ahead)", "Watches traffic trends and boots servers BEFORE the rush hits."),
        (C_ORANGE, "4. Graceful Scale-In (Save Money)", "Drains leftover requests cleanly and shuts down expensive idle servers."),
    ]
    for idx, (bg, title, desc) in enumerate(scale_concepts):
        y = 1.55 + idx * 1.37
        add_rect(s4, 5.65, y, 7.00, 1.20, bg, rounded=True)
        is_or = (bg == C_ORANGE)
        add_text(s4, 5.95, y + 0.20, 6.4, 0.35, title, size=14.5, color=C_WHITE if is_or else C_INK, bold=True)
        add_text(s4, 5.95, y + 0.60, 6.4, 0.50, desc, size=11.5, color=RGBColor(255, 240, 230) if is_or else C_MUTED)
    set_notes(s4, "Concept 2: Elastic Auto-Scaling grows and shrinks server capacity while handling cold-start boot times.")

    s5 = prs.slides.add_slide(blank)
    add_header(s5, "Part 2 · Core Concept 03", "SLAs, Availability Zones & Chaos Testing", 5)
    pillars = [
        (0.70, C_BUTTER, "SLA Target", "Speed Promise", "e.g., 95% of requests must finish under 180 ms.\n\nIf servers get overloaded, latency shoots up and we break the SLA."),
        (4.85, C_SKY, "Multi-AZ", "3 Backup Zones", "Servers are spread across 3 separate zones (us-east-1a/b/c).\n\nIf one zone slows down, smart routing shifts traffic to healthy zones."),
        (9.00, C_PEACH, "Chaos Testing", "Break on Purpose", "We deliberately kill servers or slow down a zone during testing.\n\nProves our system heals itself automatically without downtime."),
    ]
    for x, bg, tag, title, body in pillars:
        add_rect(s5, x, 1.65, 3.65, 5.20, bg, rounded=True)
        pill = add_rect(s5, x + 0.30, 1.95, 1.55, 0.34, C_WHITE, rounded=True)
        pill.adjustments[0] = 0.5
        add_text(s5, x + 0.30, 1.95, 1.55, 0.34, tag.upper(), size=9.5, color=C_ORANGE, bold=True, font=FONT_MONO, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
        add_text(s5, x + 0.30, 2.55, 3.05, 0.50, title, size=20, color=C_INK, bold=True, font=FONT_HEAD)
        add_text(s5, x + 0.30, 3.25, 3.05, 3.10, body, size=13, color=C_MUTED)
    set_notes(s5, "Three key cloud pillars: SLA latency targets, multi-AZ fault isolation, and chaos engineering.")

    s6 = prs.slides.add_slide(blank)
    add_header(s6, "Part 3 · What We Built", "StrataScale: Full-stack interactive cloud simulator", 6)
    parts = [
        (0.70, C_SKY, "1. Interactive Web Dashboard", "Built with React & Tailwind", "A visual control room where you watch traffic flow across 3 zones, click servers, and see live graphs update every second."),
        (4.85, C_BG_SOFT, "2. Real-Time Engine", "Built with Python & FastAPI", "Simulates realistic user requests, server CPU/memory limits, queues, boot delays, electricity usage, and dollar costs."),
        (9.00, C_BUTTER, "3. Benchmark & Export Lab", "Built-in Experiment Suite", "Runs the exact same traffic spike across 5 different strategies side-by-side and exports CSV/JSON reports."),
    ]
    for x, bg, title, sub, body in parts:
        add_rect(s6, x, 1.60, 3.65, 3.45, bg, rounded=True)
        add_text(s6, x + 0.28, 1.88, 3.1, 0.38, title, size=15.5, color=C_INK, bold=True, font=FONT_HEAD)
        add_text(s6, x + 0.28, 2.30, 3.1, 0.30, sub, size=10.5, color=C_ORANGE, bold=True, font=FONT_MONO)
        add_text(s6, x + 0.28, 2.75, 3.1, 2.0, body, size=12, color=C_MUTED)

    add_rect(s6, 0.70, 5.30, 11.95, 1.60, C_BG_SOFT, rounded=True)
    s6.shapes.add_picture(str(iso_campus), Inches(10.35), Inches(5.38), height=Inches(1.44))
    add_text(s6, 1.00, 5.58, 8.8, 0.38, "Models Real Cloud Hardware & Costs", size=16, color=C_INK, bold=True)
    add_text(s6, 1.00, 5.98, 8.8, 0.65, "4 Server Sizes (Micro 2-core -> Turbo 8-core)  ·  Real hourly pricing ($/hr)  ·  Power consumption (Watts & kWh)", size=12, color=C_MUTED)
    set_notes(s6, "StrataScale combines a React web cockpit, a FastAPI WebSocket engine, and an A/B Benchmark Lab.")

    s7 = prs.slides.add_slide(blank)
    add_header(s7, "Part 3 · How It Works", "Inside one tick of our cloud simulator", 7)
    add_rect(s7, 0.70, 1.55, 6.75, 5.35, C_WHITE, border_color=C_BORDER, rounded=True)
    add_text(s7, 0.95, 1.72, 6.2, 0.30, "LIVE TRAFFIC PATTERNS GENERATED IN OUR APP", size=9.5, color=C_ORANGE, bold=True, font=FONT_MONO)
    s7.shapes.add_picture(str(charts["traffic"]), Inches(0.82), Inches(2.15), width=Inches(6.50))

    steps = [
        (C_SKY, "Step 1 · Generate Users", "Creates API, Database, ML & Batch requests using 4 traffic shapes."),
        (C_BUTTER, "Step 2 · Pick a Server", "Our chosen Load Balancer picks the best healthy node across 3 zones."),
        (C_PEACH, "Step 3 · Process & Measure", "Tracks wait time, CPU %, dropped users, cost ($), and power (kWh)."),
        (C_LAVENDER, "Step 4 · Auto-Scale Fleet", "Auto-Scaler adds booting servers or gracefully drains idle ones."),
    ]
    for idx, (bg, title, desc) in enumerate(steps):
        y = 1.55 + idx * 1.37
        add_rect(s7, 7.70, y, 4.95, 1.20, bg, rounded=True)
        add_text(s7, 7.98, y + 0.18, 4.4, 0.35, title, size=14.5, color=C_INK, bold=True)
        add_text(s7, 7.98, y + 0.58, 4.4, 0.50, desc, size=11.5, color=C_MUTED)
    set_notes(s7, "Every simulated second runs 4 steps: traffic arrival, load balancing, processing/contention, and auto-scaling.")

    s8 = prs.slides.add_slide(blank)
    add_header(s8, "Part 3 · Interactive Features", "Everything you can control live in the UI", 8)
    add_rect(s8, 0.70, 1.55, 4.70, 5.35, C_BG_SOFT, rounded=True)
    s8.shapes.add_picture(str(racks_img), Inches(0.95), Inches(1.80), width=Inches(4.20))
    add_text(s8, 0.98, 5.20, 4.15, 0.38, "Hands-On Cloud Control Room", size=16, color=C_INK, bold=True)
    add_text(s8, 0.98, 5.62, 4.15, 0.90, "Switch strategies live, click any server, or export full CSV logs.", size=12, color=C_MUTED)

    actions = [
        (C_SKY, "1. Hot-Swap Policies Anytime", "Click between 6 Load Balancers & 5 Auto-Scalers without restarting."),
        (C_BUTTER, "2. Click Any Server Card", "Upgrade its CPU tier, pause traffic (Cordon), stress CPU, drain, or kill it."),
        (C_PEACH, "3. Trigger Chaos Faults", "Click an AZ to slow it (+110ms) or launch a sudden +3.2x traffic burst."),
        (C_LAVENDER, "4. Watch Live Requests & Bookmark", "See every request pass/fail live and bookmark runs to compare."),
    ]
    for idx, (bg, title, desc) in enumerate(actions):
        y = 1.55 + idx * 1.37
        add_rect(s8, 5.65, y, 7.00, 1.20, bg, rounded=True)
        add_text(s8, 5.95, y + 0.18, 6.4, 0.36, title, size=15, color=C_INK, bold=True)
        add_text(s8, 5.95, y + 0.60, 6.4, 0.45, desc, size=11.5, color=C_MUTED)
    set_notes(s8, "Operators can swap algorithms live, cordon/upgrade/stress/kill nodes, degrade an AZ, and watch live request traces.")

    s9 = prs.slides.add_slide(blank)
    add_header(s9, "Part 3 · Real Project Results", "What happened during a sudden 5x Flash Spike", 9)
    add_rect(s9, 0.70, 1.50, 7.35, 5.40, C_WHITE, border_color=C_BORDER, rounded=True)
    s9.shapes.add_picture(str(charts["flash_latency"]), Inches(0.82), Inches(1.90), width=Inches(7.10))

    add_rect(s9, 8.30, 1.50, 4.35, 1.65, C_ORANGE, rounded=True)
    add_text(s9, 8.58, 1.72, 3.8, 0.28, "DROPPED USERS", size=9.5, color=RGBColor(255, 225, 210), bold=True, font=FONT_MONO)
    add_text(s9, 8.58, 2.08, 3.8, 0.58, "32.2% -> 0.0%", size=26, color=C_WHITE, bold=True, font=FONT_HEAD)
    add_text(s9, 8.58, 2.70, 3.8, 0.30, "Zero dropped users with Smart Hybrid AI", size=11, color=RGBColor(255, 240, 230))

    add_rect(s9, 8.30, 3.35, 4.35, 1.65, C_SKY, rounded=True)
    add_text(s9, 8.58, 3.57, 3.8, 0.28, "WAIT TIME IMPROVEMENT", size=9.5, color=C_BLUE, bold=True, font=FONT_MONO)
    add_text(s9, 8.58, 3.93, 3.8, 0.58, "~80% Faster", size=26, color=C_INK, bold=True, font=FONT_HEAD)
    add_text(s9, 8.58, 4.55, 3.8, 0.30, "2,038 ms wait dropped down to 419 ms", size=11, color=C_MUTED)

    add_rect(s9, 8.30, 5.20, 4.35, 1.70, C_BUTTER, rounded=True)
    add_text(s9, 8.58, 5.42, 3.8, 0.28, "WHY IT WORKED", size=9.5, color=C_INK, bold=True, font=FONT_MONO)
    add_text(s9, 8.58, 5.78, 3.8, 0.50, "Pre-Warmed Early", size=22, color=C_INK, bold=True, font=FONT_HEAD)
    add_text(s9, 8.58, 6.36, 3.8, 0.35, "Added servers before queues overflowed", size=11, color=C_MUTED)
    set_notes(s9, "Flash Crowd results: Static RR drops 32.2% of requests, while Hybrid + Adaptive AI cuts drops to 0.0% and lowers p95 wait by ~80%.")

    s10 = prs.slides.add_slide(blank)
    add_header(s10, "Part 3 · Summary & Live Demo", "Performance across all traffic types & live demo", 10)
    add_rect(s10, 0.70, 1.50, 7.20, 5.40, C_WHITE, border_color=C_BORDER, rounded=True)
    s10.shapes.add_picture(str(charts["multi_sla"]), Inches(0.82), Inches(1.90), width=Inches(6.95))

    s10.shapes.add_picture(str(cta_img), Inches(8.15), Inches(1.50), width=Inches(4.50), height=Inches(5.40))
    add_text(s10, 8.35, 1.85, 4.10, 0.90, "LET'S SEE IT\nIN ACTION", size=25, color=C_WHITE, font=FONT_HEAD, align=PP_ALIGN.CENTER)

    add_rect(s10, 8.42, 3.05, 3.96, 2.75, C_INK, border_color=C_WHITE, rounded=True)
    add_text(s10, 8.62, 3.22, 3.55, 0.28, "LIVE DEMO PLAN", size=9.5, color=C_ORANGE, bold=True, font=FONT_MONO)
    add_text(
        s10, 8.62, 3.58, 3.55, 2.05,
        "1. Watch Static scaling struggle\n2. Switch live to Adaptive AI\n3. Break an AZ & stress a server\n4. Compare all 5 in Benchmark Lab",
        size=11.5, color=C_WHITE
    )

    p_q = add_rect(s10, 8.95, 6.08, 2.90, 0.44, C_WHITE, rounded=True)
    p_q.adjustments[0] = 0.5
    add_text(s10, 8.95, 6.08, 2.90, 0.44, "Thank You · Any Questions?", size=11.5, color=C_INK, bold=True, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    set_notes(s10, "Across all 4 traffic patterns, Smart Hybrid + Adaptive AI delivers zero dropped requests. Switching to the live app for demo.")

    out_pptx = ROOT / "StrataScale_Presentation.pptx"
    try:
        prs.save(str(out_pptx))
    except PermissionError:
        out_pptx = ROOT / "StrataScale_Presentation_Final.pptx"
        prs.save(str(out_pptx))
    print(f"Saved presentation to {out_pptx}")
    return out_pptx


if __name__ == "__main__":
    build_deck()
