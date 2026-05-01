"use client";

import { useEffect, useMemo, useState } from "react";
import ThreatMapHero from "@/components/threat/dashboard/ThreatMapHero";
import IntelligenceSummaryPanel from "@/components/threat/dashboard/IntelligenceSummaryPanel";
import OperationsPanel from "@/components/threat/dashboard/OperationsPanel";
import { MapApiResponse, threatEvents } from "@/components/threat/dashboard/mockData";

export default function ThreatMapPage() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [mapVariant, setMapVariant] = useState<"A" | "B">("A");
  const [liveData, setLiveData] = useState<MapApiResponse | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/map")
      .then((r) => r.json())
      .then((payload: MapApiResponse) => {
        if (mounted && payload?.threats?.length) setLiveData(payload);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const baseThreats = liveData?.threats?.length ? liveData.threats : threatEvents;
  const computedStats = useMemo(() => {
    const countries: Record<string, number> = {};
    const types: Record<string, number> = {};
    for (const threat of baseThreats) {
      countries[threat.source.country] = (countries[threat.source.country] || 0) + 1;
      types[threat.attackType] = (types[threat.attackType] || 0) + 1;
    }
    return {
      total24h: baseThreats.length,
      activeSensors: Object.keys(countries).length,
      criticalAlerts: baseThreats.filter((t) => t.severity === "critical").length,
      countries: Object.entries(countries)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      types: Object.entries(types)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
    };
  }, [baseThreats]);
  const baseStats = liveData?.stats ?? computedStats;

  const filteredThreats = useMemo(
    () => (activeCategory ? baseThreats.filter((t) => t.attackType === activeCategory) : baseThreats),
    [activeCategory, baseThreats]
  );

  return (
    <div className="min-h-screen bg-[#050B18] text-slate-100">
      <main className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 lg:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070f21]/80 px-4 py-3">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-base font-bold tracking-wide text-slate-100">NextGen Threat Intellegence Map</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-slate-400">Map style</span>
            {(["A", "B"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setMapVariant(v)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  mapVariant === v
                    ? "border-blue-400/60 bg-blue-500/20 text-blue-100"
                    : "border-white/10 bg-white/5 text-slate-300 hover:border-blue-500/40"
                }`}
              >
                Option {v}
              </button>
            ))}
          </div>
        </div>
        <ThreatMapHero
          threats={filteredThreats}
          activeCategory={activeCategory}
          onCategoryFilter={setActiveCategory}
          variant={mapVariant}
        />

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <IntelligenceSummaryPanel
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            threats={filteredThreats}
            stats={baseStats}
          />
          <OperationsPanel
            threats={filteredThreats}
          />
        </section>
      </main>
    </div>
  );
}
