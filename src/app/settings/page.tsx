"use client";
import { useState, useEffect } from "react";
import { Settings as SettingsIcon, Key, Database, Activity, CheckCircle2, XCircle, ExternalLink, Loader2 } from "lucide-react";

interface FeedStatus {
  id: string;
  name: string;
  configured: boolean;
  status: string;
  totalReports: number;
  keyEnv: string | null;
  tier: string;
}

const FEED_DOCS: Record<string, string> = {
  virustotal:    "https://www.virustotal.com/gui/user/apikey",
  abuseipdb:    "https://www.abuseipdb.com/account/api",
  otx:          "https://otx.alienvault.com/api",
  threatfox:    "https://abuse.ch/blog/api/",
  malwarebazaar:"https://bazaar.abuse.ch/api/",
  urlhaus:      "https://urlhaus.abuse.ch/api/",
  feodotracker: "https://feodotracker.abuse.ch/",
  openphish:    "https://openphish.com/api.html",
  cisa_kev:     "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
};

const ENV_VARS: Record<string, string> = {
  virustotal:    "VIRUSTOTAL_API_KEY",
  abuseipdb:    "ABUSEIPDB_API_KEY",
  otx:          "OTX_API_KEY",
  threatfox:    "ABUSECH_AUTH_KEY",
  malwarebazaar:"ABUSECH_AUTH_KEY",
  urlhaus:      "(no key needed)",
  feodotracker: "(no key needed)",
  openphish:    "(no key needed)",
  cisa_kev:     "(no key needed)",
};

export default function SettingsPage() {
  const [feeds, setFeeds] = useState<FeedStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"integrations" | "database">("integrations");
  const [dbStats, setDbStats] = useState<any>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/feeds").then(r => r.json()),
      fetch("/api/dashboard").then(r => r.json()),
    ])
      .then(([f, d]) => {
        setFeeds(Array.isArray(f) ? f : []);
        setDbStats(d);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const configured = feeds.filter(f => f.configured).length;
  const totalReports = feeds.reduce((s, f) => s + f.totalReports, 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-slate-500" />
          Platform Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">API integrations, database status, and platform configuration.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sidebar nav */}
        <div className="md:col-span-1 space-y-1">
          {[
            { id: "integrations" as const, icon: Key, label: "API Integrations" },
            { id: "database" as const, icon: Database, label: "Database Stats" },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`w-full flex items-center px-4 py-2.5 font-medium rounded-lg text-sm transition-colors ${tab === id ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}
            >
              <Icon className="w-4 h-4 mr-3" /> {label}
            </button>
          ))}

          {!loading && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Feeds Configured</span>
                <span className="font-bold text-slate-800">{configured}/{feeds.length}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Total DB Reports</span>
                <span className="font-bold text-slate-800">{totalReports.toLocaleString()}</span>
              </div>
              {dbStats && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Total Indicators</span>
                  <span className="font-bold text-slate-800">{dbStats.total?.toLocaleString() ?? "—"}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="md:col-span-2">
          {loading ? (
            <div className="flex items-center justify-center py-20 gap-3 text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading settings...
            </div>
          ) : tab === "integrations" ? (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">Intelligence Feed API Keys</h3>
                <span className="text-xs text-slate-500">{configured}/{feeds.length} configured</span>
              </div>
              <div className="divide-y divide-slate-50">
                {feeds.map(feed => (
                  <div key={feed.id} className="px-6 py-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">{feed.name}</span>
                        <span className="text-xs text-slate-400">{feed.tier}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <code className="text-xs text-slate-400 font-mono bg-slate-50 px-1.5 py-0.5 rounded">
                          {ENV_VARS[feed.id] || "—"}
                        </code>
                        <span className="text-xs text-slate-400">{feed.totalReports.toLocaleString()} reports in DB</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {feed.configured ? (
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2.5 py-1">
                          <CheckCircle2 size={11} /> Configured
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-100 rounded-full px-2.5 py-1">
                          <XCircle size={11} /> Missing Key
                        </span>
                      )}
                      {FEED_DOCS[feed.id] && (
                        <a
                          href={FEED_DOCS[feed.id]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-6 py-4 bg-blue-50 border-t border-blue-100">
                <p className="text-xs text-blue-700">
                  <strong>To configure:</strong> Add the environment variable to your{" "}
                  <code className="bg-blue-100 px-1 rounded">.env.local</code> file and restart the server.
                  Keys are never exposed client-side.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
                <h3 className="text-sm font-semibold text-slate-800">Database Statistics</h3>
              </div>
              <div className="p-6 grid grid-cols-2 gap-4">
                {dbStats ? [
                  { label: "Total Indicators", value: dbStats.total?.toLocaleString() ?? "0", icon: Activity },
                  { label: "Malicious", value: dbStats.malicious?.toLocaleString() ?? "0", icon: Activity },
                  { label: "Suspicious", value: dbStats.suspicious?.toLocaleString() ?? "0", icon: Activity },
                  { label: "Active Feeds", value: dbStats.feedCount?.toLocaleString() ?? "0", icon: Activity },
                  { label: "Added Today", value: dbStats.todayCount?.toLocaleString() ?? "0", icon: Activity },
                  { label: "IOC Types", value: dbStats.byType?.length?.toString() ?? "0", icon: Activity },
                ].map(stat => (
                  <div key={stat.label} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{stat.label}</div>
                  </div>
                )) : (
                  <div className="col-span-2 text-center text-sm text-slate-400 py-8">
                    Database unavailable or no data yet.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
