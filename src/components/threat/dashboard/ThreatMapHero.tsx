"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Filter, Layers, Maximize2, Minimize2, ShieldAlert } from "lucide-react";
import { Severity, ThreatEvent, isoToFlagEmoji } from "./mockData";
import SonicWallMap from "./SonicWallMap";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });

const severityColor: Record<Severity, string> = {
  critical: "#EF4444",
  medium: "#F59E0B",
  low: "#06B6D4",
};

interface Props {
  threats: ThreatEvent[];
  onCategoryFilter: (attackType: string | null) => void;
  activeCategory: string | null;
  variant?: "A" | "B" | "C" | "D";
}

const VARIANT_STYLES = {
  A: {
    card: "bg-white/5 border-white/10",
    panel: "bg-[#020617]/85 border-blue-900/40",
    mapShell: "border-blue-900/40",
    dashLength: 0.4,
    dashGap: 0.6,
    animateMs: 1500,
  },
  B: {
    card: "bg-slate-950/80 border-cyan-500/20",
    panel: "bg-[#020817]/95 border-cyan-700/30",
    mapShell: "border-cyan-700/30",
    dashLength: 0.28,
    dashGap: 0.35,
    animateMs: 1100,
  },
  C: {
    card: "bg-[#0B1226]/90 border-indigo-500/25",
    panel: "bg-[#070f21]/95 border-indigo-700/30",
    mapShell: "border-indigo-700/30",
    dashLength: 0.55,
    dashGap: 0.9,
    animateMs: 1700,
  },
  D: {
    card: "bg-black/50 border-red-500/20",
    panel: "bg-[#070b15]/95 border-red-700/25",
    mapShell: "border-red-700/25",
    dashLength: 0.35,
    dashGap: 0.5,
    animateMs: 1200,
  },
} as const;

export default function ThreatMapHero({ threats, onCategoryFilter, activeCategory, variant = "A" }: Props) {
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [showOrigins, setShowOrigins] = useState(true);
  const [showTargets, setShowTargets] = useState(true);
  const [showTypes, setShowTypes] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const globeShellRef = useRef<HTMLDivElement | null>(null);
  const [globeSize, setGlobeSize] = useState({ width: 1100, height: 560 });
  const style = VARIANT_STYLES[variant];

  const toggleFullscreen = async () => {
    const host = mapHostRef.current;
    if (!host) return;
    if (!document.fullscreenElement) {
      await host.requestFullscreen();
      setIsFullscreen(true);
      return;
    }
    await document.exitFullscreen();
    setIsFullscreen(false);
  };

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    const host = globeShellRef.current;
    if (!host) return;
    const updateSize = () => {
      const rect = host.getBoundingClientRect();
      setGlobeSize({
        width: Math.max(320, Math.floor(rect.width)),
        height: Math.max(420, Math.floor(rect.height)),
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(host);
    return () => observer.disconnect();
  }, [isFullscreen, variant]);

  const countries = useMemo(
    () => Array.from(new Set(threats.flatMap((t) => [t.source.country, t.target.country]))).sort(),
    [threats]
  );

  const filtered = useMemo(() => {
    return threats.filter((t) => {
      const severityMatch = severityFilter === "all" || t.severity === severityFilter;
      const countryMatch =
        countryFilter === "all" || t.source.country === countryFilter || t.target.country === countryFilter;
      const categoryMatch = !activeCategory || t.attackType === activeCategory;
      return severityMatch && countryMatch && categoryMatch;
    });
  }, [threats, severityFilter, countryFilter, activeCategory]);

  const arcs = filtered.map((t) => ({
    startLat: t.source.lat,
    startLng: t.source.lng,
    endLat: t.target.lat,
    endLng: t.target.lng,
    color: severityColor[t.severity],
    threat: t,
  }));

  const points = filtered.flatMap((t) => [
    ...(showOrigins
      ? [{ lat: t.source.lat, lng: t.source.lng, color: "#3B82F6", label: `${isoToFlagEmoji(t.source.countryCode)} ${t.source.country}` }]
      : []),
    ...(showTargets
      ? [{ lat: t.target.lat, lng: t.target.lng, color: "#22D3EE", label: `${isoToFlagEmoji(t.target.countryCode)} ${t.target.country}` }]
      : []),
  ]);

  const labels = filtered.flatMap((t) =>
    showTypes
      ? [
          { lat: t.source.lat, lng: t.source.lng, html: `<div class="map-tag">${isoToFlagEmoji(t.source.countryCode)} ${t.source.country}</div>` },
          { lat: t.target.lat, lng: t.target.lng, html: `<div class="map-tag">${isoToFlagEmoji(t.target.countryCode)} ${t.target.country}</div>` },
        ]
      : []
  );

  const criticalCount = filtered.filter((t) => t.severity === "critical").length;
  const campaigns = new Set(filtered.map((t) => t.campaign)).size;
  const feedMix = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const threat of filtered) counts[threat.feedSource] = (counts[threat.feedSource] || 0) + 1;
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [filtered]);
  const maxFeed = Math.max(1, ...feedMix.map((f) => f.count));

  return (
    <section className="space-y-3">
      {!isFullscreen && <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          { label: "Total Attacks (live)", value: filtered.length.toLocaleString(), icon: ShieldAlert, color: "text-blue-300" },
          { label: "Active Campaigns", value: String(campaigns), icon: Layers, color: "text-cyan-300" },
          { label: "Critical Alerts", value: String(criticalCount), icon: AlertTriangle, color: "text-red-300" },
        ].map((item) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-xl border px-4 py-3 backdrop-blur-md ${style.card}`}
          >
            <div className={`mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${item.color}`}>
              <item.icon size={14} /> {item.label}
            </div>
            <div className="text-2xl font-bold text-white">{item.value}</div>
          </motion.div>
        ))}
      </div>}

      <div ref={mapHostRef} className={`relative ${isFullscreen ? "h-screen w-screen bg-[#050B18]" : ""}`}>
        <button
          onClick={toggleFullscreen}
          className="absolute right-3 top-3 z-20 rounded-lg border border-white/20 bg-[#020617]/70 p-2 text-slate-100 hover:bg-[#0B1226]"
          title="Toggle map full screen"
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
        {variant === "A" ? (
          <div
            ref={globeShellRef}
            className={`relative border bg-[#050B18] shadow-[0_0_0_1px_rgba(59,130,246,0.12),0_16px_60px_rgba(2,6,23,0.8)] overflow-hidden ${style.mapShell} ${isFullscreen ? "h-screen rounded-none" : "h-[560px] rounded-2xl"}`}
          >
            <Globe
              width={globeSize.width}
              height={globeSize.height}
              globeImageUrl="//unpkg.com/three-globe/example/img/earth-dark.jpg"
              backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
              bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
              arcsData={arcs}
              arcColor={"color"}
              arcDashLength={style.dashLength}
              arcDashGap={style.dashGap}
              arcDashAnimateTime={style.animateMs}
              arcStroke={0.7}
              pointsData={points}
              pointLat={"lat"}
              pointLng={"lng"}
              pointColor={"color"}
              pointRadius={0.28}
              pointAltitude={0.04}
              pointLabel={"label"}
              htmlElementsData={labels}
              htmlLat={"lat"}
              htmlLng={"lng"}
              htmlElement={(d: any) => {
                const el = document.createElement("div");
                el.innerHTML = d.html;
                return el;
              }}
              arcLabel={(d: any) => {
                const t = d.threat as ThreatEvent;
                return `
                  <div style="padding:8px 10px;background:#020617;color:#e2e8f0;border:1px solid #1e3a8a;border-radius:10px">
                    <div><b>${isoToFlagEmoji(t.source.countryCode)} ${t.source.country}</b> → <b>${isoToFlagEmoji(t.target.countryCode)} ${t.target.country}</b></div>
                    <div>Source IP: <code>${t.source.ip}</code></div>
                    <div>Target IP: <code>${t.target.ip}</code></div>
                    <div>Type: ${t.attackType}</div>
                    <div>Time: ${new Date(t.timestamp).toLocaleString()}</div>
                  </div>
                `;
              }}
              onGlobeClick={(p: any) => {
                if (p?.lat && p?.lng) {
                  const nearest = filtered.find((t) => Math.abs(t.source.lat - p.lat) < 8 || Math.abs(t.target.lat - p.lat) < 8);
                  if (nearest) setCountryFilter(nearest.target.country);
                }
              }}
            />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020617]/80 via-transparent to-[#020617]/80" />
          </div>
        ) : (
          <SonicWallMap threats={filtered} variant={variant} fullscreen={isFullscreen} />
        )}
      </div>

      {!isFullscreen && <div className={`rounded-2xl border p-4 shadow-[0_8px_30px_rgba(2,6,23,0.45)] ${style.panel}`}>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#020617]/80 p-3 backdrop-blur">
            <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wide text-blue-200">
              <Filter size={13} /> Filters
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value as Severity | "all")}
                className="rounded-md border border-blue-900/60 bg-[#0B1226] px-2 py-1 text-xs text-slate-100"
              >
                <option value="all">All Severity</option>
                <option value="critical">Critical</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-md border border-blue-900/60 bg-[#0B1226] px-2 py-1 text-xs text-slate-100"
              >
                <option value="all">All Countries</option>
                {countries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-span-1 lg:col-span-3 rounded-xl border border-white/10 bg-[#020617]/80 p-3 backdrop-blur">
            <div className="mb-2 text-xs uppercase tracking-wide text-blue-200">Map Layers</div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "origins", label: "Attack Origin Nodes", value: showOrigins, setter: setShowOrigins },
                { id: "targets", label: "Target Nodes", value: showTargets, setter: setShowTargets },
                { id: "types", label: "Threat Types", value: showTypes, setter: setShowTypes },
              ].map((layer) => (
                <button
                  key={layer.id}
                  onClick={() => layer.setter(!layer.value)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    layer.value ? "bg-blue-500/30 text-blue-100 border border-blue-400/40" : "bg-slate-900 text-slate-400 border border-slate-700"
                  }`}
                >
                  {layer.label}
                </button>
              ))}
              <button
                onClick={() => onCategoryFilter(null)}
                className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-100"
              >
                Clear Type Filter
              </button>
            </div>
            {feedMix.length > 0 && (
              <div className="mt-3 border-t border-white/10 pt-3">
                <div className="mb-2 text-xs uppercase tracking-wide text-blue-200">Integrated Feed Mix</div>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                  {feedMix.map((feed) => (
                    <div key={feed.name} className="rounded-lg border border-white/10 bg-[#0B1226] p-2">
                      <div className="flex items-center justify-between text-[10px] uppercase text-slate-300">
                        <span className="truncate">{feed.name}</span>
                        <span>{feed.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-slate-900">
                        <div
                          className="h-1.5 rounded-full bg-blue-500"
                          style={{ width: `${Math.max((feed.count / maxFeed) * 100, 8)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>}
    </section>
  );
}
