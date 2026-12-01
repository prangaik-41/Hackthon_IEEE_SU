"use client";

import { useEffect, useRef } from "react";

/**
 * Abstract 3D "innovation network" globe: nodes on a sphere joined to their nearest
 * neighbours, slowly rotating. Pure canvas, no assets. Respects prefers-reduced-motion
 * and pauses while off-screen or when the tab is hidden.
 */
type Vec = [number, number, number];

function buildNetwork(count: number) {
  const nodes: Vec[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = golden * i;
    nodes.push([Math.cos(theta) * radius, y, Math.sin(theta) * radius]);
  }
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  nodes.forEach((a, i) => {
    const nearest = nodes
      .map((b, j) => ({ j, d: (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 }))
      .filter((x) => x.j !== i)
      .sort((p, q) => p.d - q.d)
      .slice(0, 3);
    for (const { j } of nearest) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    }
  });
  return { nodes, edges };
}

export function HeroGlobe({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const { nodes, edges } = buildNetwork(150);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let angle = 0.6;
    let frame = 0;
    let visible = true;
    let width = 0;
    let height = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      const radius = Math.min(width, height) * 0.46;
      const cx = width / 2;
      const cy = height / 2;
      const tilt = 0.35;
      const cosA = Math.cos(angle), sinA = Math.sin(angle), cosT = Math.cos(tilt), sinT = Math.sin(tilt);
      const projected = nodes.map(([x, y, z]) => {
        const rx = x * cosA + z * sinA;
        const rz = -x * sinA + z * cosA;
        const ry = y * cosT - rz * sinT;
        const depth = y * sinT + rz * cosT;
        return { x: cx + rx * radius, y: cy + ry * radius, depth };
      });

      // Soft halo behind the sphere
      const halo = context.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.15);
      halo.addColorStop(0, "rgba(61, 193, 242, 0.18)");
      halo.addColorStop(0.7, "rgba(21, 101, 216, 0.06)");
      halo.addColorStop(1, "rgba(21, 101, 216, 0)");
      context.fillStyle = halo;
      context.beginPath();
      context.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
      context.fill();

      context.lineWidth = 1;
      for (const [i, j] of edges) {
        const a = projected[i], b = projected[j];
        const depth = (a.depth + b.depth) / 2;
        const alpha = 0.08 + (depth + 1) * 0.22;
        context.strokeStyle = `rgba(21, 101, 216, ${alpha.toFixed(3)})`;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.stroke();
      }
      projected.forEach((p, index) => {
        const front = (p.depth + 1) / 2;
        const size = 1.2 + front * 2.6;
        const accent = index % 17 === 0;
        context.fillStyle = accent ? `rgba(247, 148, 29, ${0.35 + front * 0.6})` : `rgba(14, 165, 233, ${0.25 + front * 0.7})`;
        context.beginPath();
        context.arc(p.x, p.y, accent ? size + 1.2 : size, 0, Math.PI * 2);
        context.fill();
      });
    };

    const loop = () => {
      if (visible && !document.hidden) {
        angle += 0.0016;
        draw();
      }
      frame = requestAnimationFrame(loop);
    };

    resize();
    draw();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      draw();
    });
    resizeObserver.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    intersection.observe(canvas);
    if (!reduceMotion) frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}
