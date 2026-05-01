"use client";

import { ArrowDownRight, ArrowUpRight, ShieldAlert, Radar, Siren, ActivitySquare } from "lucide-react";
import { ThreatEvent, isoToFlagEmoji } from "./mockData";

const COUNTRY_CODE_BY_NAME: Record<string, string> = {
  "United States": "US",
  USA: "US",
  "United Kingdom": "GB",
  UK: "GB",
  Germany: "DE",
  France: "FR",
  India: "IN",
  Russia: "RU",
  China: "CN",
  Brazil: "BR",
  Singapore: "SG",
  Japan: "JP",
  Australia: "AU",
  Netherlands: "NL",
};

interface Props {
  onSelectCategory: (name: string) => void;
  activeCategory: string | null;
  threats: ThreatEvent[];
  stats: {
    total24h: number;
    activeSensors: number;
    criticalAlerts: number;
    countries: { name: string; count: number }[];
    types: { name: string; count: number }[];
  };
}

export default function IntelligenceSummaryPanel({ onSelectCategory, activeCategory, threats, stats }: Props) {
  const maxTypeCount = Math.max(1, ...stats.types.map((t) => t.count));
  const riskScore = Math.min(
    100,
    Math.round(
      (threats.reduce((acc, t) => acc + (t.severity === "critical" ? 3 : t.severity === "medium" ? 2 : 1), 0) /
        Math.max(1, threats.length * 3)) *
        100
    )
  );

  const sourceSummary = stats.countries.map((country, index, arr) => {
    const prev = arr[index + 1]?.count ?? Math.max(1, country.count - 1);
    const delta = Math.round(((country.count - prev) / prev) * 100);
    return {
      country: country.name,
      flag: COUNTRY_CODE_BY_NAME[country.name] ?? "US",
      count: country.count,
      trend: delta >= 0 ? "up" : "down",
      delta,
    };
  });

  const categorySummary = stats.types.map((type, idx) => ({
    name: type.name,
    count: type.count,
    color: ["#EF4444", "#F97316", "#F59E0B", "#06B6D4", "#3B82F6"][idx % 5],
  }));

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-blue-200">Threat Overview</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Total Attacks (24h)", value: stats.total24h.toLocaleString(), icon: ActivitySquare, color: "text-blue-300" },
            { label: "Active Nodes", value: String(stats.activeSensors), icon: Radar, color: "text-cyan-300" },
            { label: "Critical Alerts", value: String(stats.criticalAlerts), icon: Siren, color: "text-red-300" },
            { label: "Dynamic Risk Score", value: `${riskScore}/100`, icon: ShieldAlert, color: "text-amber-300" },
          ].map((metric) => (
            <div key={metric.label} className="rounded-xl border border-white/10 bg-[#0B1226] p-3">
              <div className={`mb-1 flex items-center gap-2 text-[11px] uppercase tracking-wide ${metric.color}`}>
                <metric.icon size={13} /> {metric.label}
              </div>
              <div className="text-xl font-bold text-white">{metric.value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-blue-200">Top Attack Sources</h3>
        <div className="space-y-3">
          {sourceSummary.slice(0, 5).map((item) => (
            <div key={item.country} className="rounded-xl border border-white/10 bg-[#0B1226] p-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-slate-100">
                  {isoToFlagEmoji(item.flag)} {item.country}
                </div>
                <div className="text-sm font-bold text-blue-300">{item.count}</div>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <div className={`flex items-center gap-1 ${item.trend === "up" ? "text-emerald-300" : "text-amber-300"}`}>
                  {item.trend === "up" ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                  {Math.abs(item.delta)}%
                </div>
                <div className="text-slate-400">vs previous window</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-blue-200">Threat Categories</h3>
        <div className="space-y-3">
          {categorySummary.map((cat) => (
            <button
              key={cat.name}
              onClick={() => onSelectCategory(cat.name)}
              className={`w-full rounded-xl border p-3 text-left transition ${
                activeCategory === cat.name
                  ? "border-blue-400/60 bg-blue-500/10"
                  : "border-white/10 bg-[#0B1226] hover:border-blue-500/40"
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-100">{cat.name}</span>
                <span className="font-semibold text-slate-300">{cat.count}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-900">
                <div className="h-2 rounded-full" style={{ width: `${Math.min((cat.count / maxTypeCount) * 100, 100)}%`, backgroundColor: cat.color }} />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
