"use client";

import { Activity, CheckCircle2, XCircle, Clock, ShieldCheck, Database, RefreshCw, KeyRound } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

interface Feed {
  id: string;
  name: string;
  type: string;
  tier: string;
  configured: boolean;
  totalReports: number;
  status: "operational" | "no_key" | "unknown";
}

export default function FeedsPage() {
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const fetchFeeds = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/feeds");
      const data = await res.json();
      setFeeds(Array.isArray(data) ? data : []);
      setLastSync(new Date());
    } catch {
      setFeeds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFeeds(); }, [fetchFeeds]);

  const operational = feeds.filter(f => f.status === "operational").length;
  const noKey = feeds.filter(f => f.status === "no_key").length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <Activity className="w-6 h-6 mr-2 text-blue-600" />
            Feed & Integration Status
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {loading ? "Checking feed configuration..." : `${operational} of ${feeds.length} feeds operational${noKey > 0 ? ` · ${noKey} need API key` : ""}`}
          </p>
          {lastSync && !loading && (
            <p className="text-xs text-slate-400 mt-0.5">Last checked: {lastSync.toLocaleTimeString()}</p>
          )}
        </div>
        <button
          onClick={fetchFeeds}
          disabled={loading}
          className="flex items-center px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Checking..." : "Refresh"}
        </button>
      </div>

      {noKey > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <KeyRound className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-amber-900 text-sm">Some feeds need API keys</h4>
            <p className="text-xs text-amber-700 mt-0.5">
              Add the missing keys to your <code className="bg-amber-100 px-1 rounded">.env</code> file and restart the server to enable those feeds.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {feeds.map(feed => (
          <div
            key={feed.id}
            className={`bg-white border rounded-xl shadow-sm overflow-hidden transition-colors ${
              feed.status === "operational" ? "border-slate-200 hover:border-blue-300" : "border-amber-200 hover:border-amber-300"
            }`}
          >
            <div className="p-5 border-b border-slate-100 flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-slate-800">{feed.name}</h3>
                <span className="inline-flex mt-1 items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600">
                  {feed.type} · {feed.tier}
                </span>
              </div>
              {feed.status === "operational" ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-500 flex-shrink-0" />
              ) : (
                <XCircle className="w-6 h-6 text-amber-400 flex-shrink-0" />
              )}
            </div>
            <div className="p-5 bg-slate-50 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 flex items-center">
                  <Activity className="w-4 h-4 mr-1.5" /> Status
                </span>
                {feed.status === "operational" ? (
                  <span className="font-medium text-emerald-600">Operational</span>
                ) : feed.status === "no_key" ? (
                  <span className="font-medium text-amber-600">No API Key</span>
                ) : (
                  <span className="font-medium text-slate-400">Unknown</span>
                )}
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 flex items-center">
                  <Clock className="w-4 h-4 mr-1.5" /> Auth
                </span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${feed.configured ? "bg-green-100 text-green-700" : "bg-red-50 text-red-600"}`}>
                  {feed.configured ? "Configured" : "Missing Key"}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 flex items-center">
                  <Database className="w-4 h-4 mr-1.5" /> DB Reports
                </span>
                <span className="font-medium text-slate-700">{feed.totalReports.toLocaleString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 flex items-start">
        <ShieldCheck className="w-6 h-6 text-blue-600 mr-3 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-blue-900">Redis Caching Active</h4>
          <p className="text-sm text-blue-700 mt-1">
            All API responses are cached in Redis with a 6-hour TTL, protecting your daily API quotas and reducing latency on repeated lookups.
          </p>
        </div>
      </div>
    </div>
  );
}
