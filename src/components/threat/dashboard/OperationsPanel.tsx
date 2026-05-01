"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { ThreatEvent, isoToFlagEmoji } from "./mockData";

interface Props {
  threats: ThreatEvent[];
}

const severityBadge: Record<string, string> = {
  critical: "bg-red-500/20 text-red-300 border-red-400/40",
  medium: "bg-amber-500/20 text-amber-300 border-amber-400/40",
  low: "bg-cyan-500/20 text-cyan-300 border-cyan-400/40",
};

export default function OperationsPanel({ threats }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(threats[0]?.id ?? null);
  const feed = useMemo(() => [...threats].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)), [threats]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-blue-200">Live Threat Feed</h3>
        <div className="space-y-3">
          {feed.map((event) => {
            const isOpen = expandedId === event.id;
            return (
              <div key={event.id} className="rounded-xl border border-white/10 bg-[#0B1226]">
                <button
                  onClick={() => setExpandedId(isOpen ? null : event.id)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left"
                >
                  <div>
                    <div className="text-xs text-slate-400">{new Date(event.timestamp).toLocaleTimeString()}</div>
                    <div className="text-sm font-semibold text-slate-100">{event.attackType}</div>
                    <div className="text-xs text-slate-300">
                      {isoToFlagEmoji(event.source.countryCode)} {event.source.country} {"->"} {isoToFlagEmoji(event.target.countryCode)} {event.target.country}
                    </div>
                    <div className="mt-0.5 text-[10px] uppercase tracking-wide text-blue-300">feed: {event.feedSource}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full border px-2 py-1 text-[10px] uppercase ${severityBadge[event.severity]}`}>
                      {event.severity}
                    </span>
                    {isOpen ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                  </div>
                </button>
                {isOpen && (
                  <div className="border-t border-white/10 px-3 py-3 text-xs text-slate-300">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <div className="text-slate-500">IOC</div>
                        <div className="font-mono text-slate-100">{event.ioc}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">MITRE ATT&CK</div>
                        <div className="text-slate-100">{event.mitre}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">Confidence</div>
                        <div className="text-slate-100">{event.confidence}%</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
