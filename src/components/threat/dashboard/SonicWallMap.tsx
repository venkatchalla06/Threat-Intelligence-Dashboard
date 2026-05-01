"use client";

import { useEffect, useRef } from "react";
import { Severity, ThreatEvent } from "./mockData";

type SonicVariant = "B" | "C" | "D";

interface Props {
  threats: ThreatEvent[];
  variant: SonicVariant;
  fullscreen?: boolean;
}

const PALETTES: Record<
  SonicVariant,
  {
    primary: string;
    secondary: string;
    accent: string;
    headerBg: string;
    label: string;
  }
> = {
  B: {
    primary: "#F97316",
    secondary: "#EAB308",
    accent: "#EF4444",
    headerBg: "bg-[#F97316]",
    label: "SonicWall · Orange",
  },
  C: {
    primary: "#06B6D4",
    secondary: "#3B82F6",
    accent: "#A855F7",
    headerBg: "bg-[#06B6D4]",
    label: "SonicWall · Cyan",
  },
  D: {
    primary: "#EF4444",
    secondary: "#F59E0B",
    accent: "#EC4899",
    headerBg: "bg-[#EF4444]",
    label: "SonicWall · Critical",
  },
};

function project(lat: number, lng: number, w: number, h: number) {
  const x = ((lng + 180) / 360) * w;
  const y = ((90 - lat) / 180) * h;
  return { x, y };
}

function severityColor(sev: Severity, palette: typeof PALETTES["B"]) {
  if (sev === "critical") return palette.accent;
  if (sev === "medium") return palette.primary;
  return palette.secondary;
}

export default function SonicWallMap({ threats, variant, fullscreen = false }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const countryBordersRef = useRef<Array<number[][][]>>([]);
  const palette = PALETTES[variant];
  const intensity = variant === "D" ? 2.4 : variant === "C" ? 1.2 : 1;

  const totalAttacks = threats.length;

  useEffect(() => {
    let cancelled = false;
    const loadBorders = async () => {
      try {
        const res = await fetch("https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries.geo.json");
        if (!res.ok) return;
        const geo = await res.json();
        if (cancelled || !geo?.features) return;
        const polygons: Array<number[][][]> = [];
        for (const feature of geo.features as Array<{ geometry?: { type?: string; coordinates?: unknown } }>) {
          const geometry = feature.geometry;
          if (!geometry?.type || !geometry.coordinates) continue;
          if (geometry.type === "Polygon") {
            polygons.push(geometry.coordinates as number[][][]);
          } else if (geometry.type === "MultiPolygon") {
            polygons.push(...(geometry.coordinates as number[][][][]));
          }
        }
        countryBordersRef.current = polygons;
      } catch {
        // Keep map rendering even if border data fails to load.
      }
    };
    loadBorders();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      const rect = host.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    type Pulse = {
      lat: number;
      lng: number;
      createdAt: number;
      ttl: number;
      severity: Severity;
      maxRadius: number;
    };
    type Trail = {
      startLat: number;
      startLng: number;
      endLat: number;
      endLng: number;
      createdAt: number;
      ttl: number;
      color: string;
    };

    const pulses: Pulse[] = [];
    const trails: Trail[] = [];

    const spawn = () => {
      if (threats.length === 0) return;
      const burst = Math.max(1, Math.round(intensity));
      for (let i = 0; i < burst; i++) {
        const t = threats[Math.floor(Math.random() * threats.length)];
        pulses.push({
          lat: t.target.lat,
          lng: t.target.lng,
          createdAt: performance.now(),
          ttl: 2200 + Math.random() * 1300,
          severity: t.severity,
          maxRadius: t.severity === "critical" ? 42 : t.severity === "medium" ? 28 : 18,
        });
        trails.push({
          startLat: t.source.lat,
          startLng: t.source.lng,
          endLat: t.target.lat,
          endLng: t.target.lng,
          createdAt: performance.now(),
          ttl: 1200,
          color: severityColor(t.severity, palette),
        });
      }
      const maxPulses = variant === "D" ? 180 : 90;
      const maxTrails = variant === "D" ? 260 : 120;
      if (pulses.length > maxPulses) pulses.splice(0, pulses.length - maxPulses);
      if (trails.length > maxTrails) trails.splice(0, trails.length - maxTrails);
    };

    const stream = window.setInterval(spawn, variant === "D" ? 110 : 230);

    let raf = 0;
    const render = () => {
      const rect = host.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const now = performance.now();
      ctx.clearRect(0, 0, w, h);

      const borderPolygons = countryBordersRef.current;
      if (borderPolygons.length > 0) {
        ctx.strokeStyle = "rgba(103, 232, 249, 0.62)";
        ctx.lineWidth = 0.7;
        for (const polygon of borderPolygons) {
          for (const ring of polygon) {
            if (!ring.length) continue;
            ctx.beginPath();
            for (let i = 0; i < ring.length; i++) {
              const [lng, lat] = ring[i];
              const p = project(lat, lng, w, h);
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            }
            ctx.closePath();
            ctx.stroke();
          }
        }
      }

      for (let i = trails.length - 1; i >= 0; i--) {
        const l = trails[i];
        const age = (now - l.createdAt) / l.ttl;
        if (age >= 1) {
          trails.splice(i, 1);
          continue;
        }
        const start = project(l.startLat, l.startLng, w, h);
        const end = project(l.endLat, l.endLng, w, h);
        const head = Math.min(1, age * 1.5);
        const tail = Math.max(0, head - 0.22);
        const hx = start.x + (end.x - start.x) * head;
        const hy = start.y + (end.y - start.y) * head;
        const tx = start.x + (end.x - start.x) * tail;
        const ty = start.y + (end.y - start.y) * tail;
        const grad = ctx.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, `${l.color}00`);
        grad.addColorStop(1, l.color);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();
      }

      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        const age = (now - p.createdAt) / p.ttl;
        if (age >= 1) {
          pulses.splice(i, 1);
          continue;
        }
        const center = project(p.lat, p.lng, w, h);
        const color = severityColor(p.severity, palette);
        for (let r = 0; r < 3; r++) {
          const phase = (age + r * 0.33) % 1;
          const radius = phase * p.maxRadius;
          const alpha = 1 - phase;
          ctx.strokeStyle = `${color}${Math.max(20, Math.floor(alpha * 220))
            .toString(16)
            .padStart(2, "0")}`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(center.x, center.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(stream);
      window.removeEventListener("resize", resize);
    };
  }, [threats, palette, intensity, variant]);

  return (
    <div className={`border border-white/10 bg-[#0a0e14] overflow-hidden ${fullscreen ? "h-full rounded-none" : "rounded-2xl"}`}>
      <div ref={containerRef} className={`relative bg-[#06090f] ${fullscreen ? "h-[calc(100vh-42px)]" : "h-[420px]"}`}>
        <div
          className="absolute inset-0 opacity-[0.46]"
          style={{
            backgroundImage: "url('//unpkg.com/three-globe/example/img/earth-dark.jpg')",
            backgroundPosition: "center",
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
            filter: "brightness(1.18) contrast(1.08) saturate(1.15)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              "url('https://upload.wikimedia.org/wikipedia/commons/8/80/World_map_-_low_resolution.svg')",
            backgroundPosition: "center",
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
            filter: "brightness(1.35) contrast(1.1)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020617]/55 via-transparent to-[#020617]/65" />
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>

      <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-[10px] text-slate-400">
        <span>[ Last Updated: {new Date().toISOString().slice(0, 19).replace("T", " ")} ]</span>
        <span className="flex items-center gap-2">
          <span className={`inline-block h-2 w-2 animate-pulse rounded-full ${palette.headerBg}`} />
          Live stream {totalAttacks.toLocaleString()} events
        </span>
      </div>
    </div>
  );
}
