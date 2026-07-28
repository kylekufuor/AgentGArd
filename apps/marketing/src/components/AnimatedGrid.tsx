"use client";

import { useEffect, useRef } from "react";

/** Short forms of the eleven threat types the engine actually returns. */
const THREAT_LABELS = [
  "PI",
  "JB",
  "DE",
  "SO",
  "PII",
  "HC",
  "OT",
  "TP",
  "TOI",
  "SQLi",
  "IT",
];

export function AnimatedGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let animId: number;
    const gap = 40;

    // ── Guard (pac-man agent) ──
    const guard = {
      col: 0,
      row: 0,
      x: 0,
      y: 0,
      targetCol: 0,
      targetRow: 0,
      speed: 1.2,
      trail: [] as { x: number; y: number; age: number }[],
    };

    // ── Threats ──
    interface Threat {
      col: number;
      row: number;
      label: string;
      life: number;
      state: "alive" | "dying";
      deathFrame: number;
    }
    const threats: Threat[] = [];

    // ── Ambient cells (keep subtle background glow) ──
    interface Cell {
      col: number;
      row: number;
      life: number;
      maxLife: number;
    }
    const cells: Cell[] = [];

    let cols = 0;
    let rows = 0;

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      canvas!.width = canvas!.offsetWidth * dpr;
      canvas!.height = canvas!.offsetHeight * dpr;
      // setTransform, not scale: scale compounds and leaves the right hand
      // side of the canvas unpainted after any second call.
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.floor(canvas!.offsetWidth / gap);
      rows = Math.floor(canvas!.offsetHeight / gap);
    }

    function pickNewTarget() {
      // Pick a direction: prefer heading toward nearest threat, else random
      const nearest = threats
        .filter((t) => t.state === "alive")
        .sort(
          (a, b) =>
            Math.abs(a.col - guard.col) +
            Math.abs(a.row - guard.row) -
            (Math.abs(b.col - guard.col) + Math.abs(b.row - guard.row))
        )[0];

      if (nearest && Math.random() < 0.7) {
        // Move one step toward nearest threat (manhattan)
        const dc = Math.sign(nearest.col - guard.col);
        const dr = Math.sign(nearest.row - guard.row);
        // Prefer the axis with larger distance
        if (Math.abs(nearest.col - guard.col) >= Math.abs(nearest.row - guard.row)) {
          guard.targetCol = guard.col + dc;
          guard.targetRow = guard.row;
        } else {
          guard.targetCol = guard.col;
          guard.targetRow = guard.row + dr;
        }
      } else {
        // Random walk along grid
        const dirs = [
          [1, 0], [-1, 0], [0, 1], [0, -1],
        ];
        const d = dirs[Math.floor(Math.random() * dirs.length)];
        guard.targetCol = guard.col + d[0];
        guard.targetRow = guard.row + d[1];
      }
      // Clamp
      guard.targetCol = Math.max(0, Math.min(cols - 1, guard.targetCol));
      guard.targetRow = Math.max(0, Math.min(rows - 1, guard.targetRow));
    }

    function spawnThreat() {
      if (threats.filter((t) => t.state === "alive").length >= 5) return;
      const col = Math.floor(Math.random() * cols);
      const row = Math.floor(Math.random() * rows);
      // Don't spawn on guard or existing threat
      if (col === guard.col && row === guard.row) return;
      if (threats.some((t) => t.col === col && t.row === row && t.state === "alive")) return;
      threats.push({
        col,
        row,
        label: THREAT_LABELS[Math.floor(Math.random() * THREAT_LABELS.length)],
        life: 0,
        state: "alive",
        deathFrame: 0,
      });
    }

    function spawnAmbientCell() {
      const col = Math.floor(Math.random() * cols);
      const row = Math.floor(Math.random() * rows);
      if (cells.some((c) => c.col === col && c.row === row)) return;
      cells.push({ col, row, life: 0, maxLife: 80 + Math.random() * 120 });
    }

    function draw() {
      const w = canvas!.offsetWidth;
      const h = canvas!.offsetHeight;
      ctx!.clearRect(0, 0, w, h);

      // ── Grid lines ──
      ctx!.strokeStyle = "rgba(247,243,237,0.055)";
      ctx!.lineWidth = 1;
      for (let x = 0; x <= w; x += gap) {
        ctx!.beginPath();
        ctx!.moveTo(x, 0);
        ctx!.lineTo(x, h);
        ctx!.stroke();
      }
      for (let y = 0; y <= h; y += gap) {
        ctx!.beginPath();
        ctx!.moveTo(0, y);
        ctx!.lineTo(w, y);
        ctx!.stroke();
      }

      // ── Ambient cells ──
      for (let i = cells.length - 1; i >= 0; i--) {
        const c = cells[i];
        c.life++;
        if (c.life > c.maxLife) { cells.splice(i, 1); continue; }
        const p = c.life / c.maxLife;
        const alpha = p < 0.15 ? p / 0.15 : p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
        ctx!.fillStyle = `rgba(246,130,31,${alpha * 0.05})`;
        ctx!.fillRect(c.col * gap + 0.5, c.row * gap + 0.5, gap - 1, gap - 1);
      }
      if (Math.random() < 0.02) spawnAmbientCell();

      // ── Threats ──
      for (let i = threats.length - 1; i >= 0; i--) {
        const t = threats[i];
        t.life++;
        const x = t.col * gap;
        const y = t.row * gap;

        if (t.state === "dying") {
          t.deathFrame++;
          // Green flash then fade
          const fade = 1 - t.deathFrame / 20;
          if (fade <= 0) { threats.splice(i, 1); continue; }
          ctx!.fillStyle = `rgba(95,208,138,${fade * 0.22})`;
          ctx!.fillRect(x + 0.5, y + 0.5, gap - 1, gap - 1);
          ctx!.strokeStyle = `rgba(95,208,138,${fade * 0.4})`;
          ctx!.lineWidth = 1;
          ctx!.strokeRect(x + 0.5, y + 0.5, gap - 1, gap - 1);
          // Cleared mark, drawn to the same rules as the icon set:
          // round caps, round joins, one stroke weight. Not a text glyph.
          const cx = x + gap / 2;
          const cy = y + gap / 2;
          ctx!.strokeStyle = `rgba(95,208,138,${fade * 0.7})`;
          ctx!.lineWidth = 1.5;
          ctx!.lineCap = "round";
          ctx!.lineJoin = "round";
          ctx!.beginPath();
          ctx!.moveTo(cx - 4, cy);
          ctx!.lineTo(cx - 1.2, cy + 2.8);
          ctx!.lineTo(cx + 4, cy - 3);
          ctx!.stroke();
          continue;
        }

        // Alive threat: red pulsing square
        const pulse = 0.5 + 0.5 * Math.sin(t.life * 0.08);
        const a = 0.08 + pulse * 0.1;
        ctx!.fillStyle = `rgba(242,119,106,${a})`;
        ctx!.fillRect(x + 0.5, y + 0.5, gap - 1, gap - 1);
        ctx!.strokeStyle = `rgba(242,119,106,${a + 0.08})`;
        ctx!.lineWidth = 0.5;
        ctx!.strokeRect(x + 0.5, y + 0.5, gap - 1, gap - 1);
        // Label
        ctx!.fillStyle = `rgba(242,119,106,${0.28 + pulse * 0.28})`;
        ctx!.font = `600 9px 'JetBrains Mono', ui-monospace, monospace`;
        ctx!.textAlign = "center";
        ctx!.textBaseline = "middle";
        ctx!.fillText(t.label, x + gap / 2, y + gap / 2);
      }

      // ── Guard movement ──
      const tx = guard.targetCol * gap + gap / 2;
      const ty = guard.targetRow * gap + gap / 2;
      const dx = tx - guard.x;
      const dy = ty - guard.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < guard.speed + 1) {
        guard.x = tx;
        guard.y = ty;
        guard.col = guard.targetCol;
        guard.row = guard.targetRow;

        // Check if guard caught a threat
        for (let i = threats.length - 1; i >= 0; i--) {
          if (threats[i].col === guard.col && threats[i].row === guard.row && threats[i].state === "alive") {
            threats[i].state = "dying";
            threats[i].deathFrame = 0;
          }
        }

        pickNewTarget();
      } else {
        guard.x += (dx / dist) * guard.speed;
        guard.y += (dy / dist) * guard.speed;
      }

      // ── Guard trail ──
      guard.trail.push({ x: guard.x, y: guard.y, age: 0 });
      for (let i = guard.trail.length - 1; i >= 0; i--) {
        guard.trail[i].age++;
        if (guard.trail[i].age > 40) { guard.trail.splice(i, 1); continue; }
        const fade = 1 - guard.trail[i].age / 40;
        ctx!.beginPath();
        ctx!.arc(guard.trail[i].x, guard.trail[i].y, 2, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(246,130,31,${fade * 0.15})`;
        ctx!.fill();
      }

      // ── Guard dot ──
      // Outer glow
      ctx!.beginPath();
      ctx!.arc(guard.x, guard.y, 10, 0, Math.PI * 2);
      ctx!.fillStyle = "rgba(246,130,31,0.08)";
      ctx!.fill();
      // Shield body
      ctx!.beginPath();
      ctx!.arc(guard.x, guard.y, 5, 0, Math.PI * 2);
      ctx!.fillStyle = "rgba(246,130,31,0.6)";
      ctx!.fill();
      // Inner bright dot
      ctx!.beginPath();
      ctx!.arc(guard.x, guard.y, 2, 0, Math.PI * 2);
      ctx!.fillStyle = "rgba(246,130,31,0.9)";
      ctx!.fill();

      // ── Spawn threats periodically ──
      if (Math.random() < 0.012) spawnThreat();

      animId = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);

    // Init guard position
    guard.col = Math.floor(cols / 2);
    guard.row = Math.floor(rows / 2);
    guard.x = guard.col * gap + gap / 2;
    guard.y = guard.row * gap + gap / 2;
    guard.targetCol = guard.col;
    guard.targetRow = guard.row;
    pickNewTarget();

    // Seed some initial threats
    for (let i = 0; i < 3; i++) spawnThreat();
    // Seed ambient cells
    for (let i = 0; i < 6; i++) spawnAmbientCell();

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
