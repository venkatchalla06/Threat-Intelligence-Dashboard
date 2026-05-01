"use client";

import { useState } from "react";

const tabs = [
  "Threat Intelligence",
  "Vulnerability Management",
  "Asset Exposure",
  "IOC Search",
] as const;

const tabContent: Record<(typeof tabs)[number], string> = {
  "Threat Intelligence":
    "Cross-source telemetry from VirusTotal, AbuseIPDB, and OTX. Focus on campaign-level correlations and high-confidence indicators.",
  "Vulnerability Management":
    "Prioritized remediation queue based on exploitability and active attack telemetry linked to exposed CVEs.",
  "Asset Exposure":
    "External attack surface view with exposed services, risky geo exposure, and misconfiguration watchlist.",
  "IOC Search":
    "Fast analyst search workspace for IPs, domains, hashes, and CVEs with linked case context.",
};

export default function AnalystWorkspace() {
  const [active, setActive] = useState<(typeof tabs)[number]>("Threat Intelligence");

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-blue-200">Analyst Workspace</h3>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActive(tab)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              active === tab
                ? "bg-blue-500/30 text-blue-100 border border-blue-400/50"
                : "bg-[#0B1226] text-slate-300 border border-white/10 hover:border-blue-500/40"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>
      <div className="rounded-xl border border-white/10 bg-[#0B1226] p-4">
        <p className="text-sm text-slate-300">{tabContent[active]}</p>
      </div>
    </section>
  );
}
