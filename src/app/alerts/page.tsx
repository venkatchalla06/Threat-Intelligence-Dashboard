"use client";

import { Bell, ShieldAlert, AlertTriangle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { useState, useEffect, useCallback, type ReactElement } from "react";
import Link from "next/link";

interface Alert {
  id: string;
  title: string;
  description: string;
  severity: string;
  status: string;
  createdAt: string;
  watchlist?: { name: string; query: string } | null;
}

const SEV_ICON: Record<string, ReactElement> = {
  critical: <ShieldAlert className="w-5 h-5 text-purple-600" />,
  high:     <ShieldAlert className="w-5 h-5 text-red-500" />,
  medium:   <AlertTriangle className="w-5 h-5 text-amber-500" />,
};

const SEV_COLOR: Record<string, string> = {
  critical: "text-purple-700",
  high:     "text-red-700",
  medium:   "text-amber-700",
};

const STATUS_STYLE: Record<string, string> = {
  new:          "bg-red-50 text-red-700",
  acknowledged: "bg-amber-50 text-amber-700",
  dismissed:    "bg-slate-100 text-slate-600",
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/alerts");
      const data = await res.json();
      setAlerts(Array.isArray(data) ? data : []);
    } catch {
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  const updateStatus = async (id: string, status: string) => {
    setUpdating(id);
    try {
      await fetch("/api/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    } finally {
      setUpdating(null);
    }
  };

  const openCount = alerts.filter(a => a.status === "new").length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <Bell className="w-6 h-6 mr-2 text-red-500" />
            Active Watchlist Alerts
            {openCount > 0 && (
              <span className="ml-3 inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">{openCount}</span>
            )}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Auto-generated alerts for high-risk indicators detected during enrichment.
          </p>
        </div>
        <button
          onClick={fetchAlerts}
          disabled={loading}
          className="flex items-center px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading alerts...
          </div>
        ) : alerts.length === 0 ? (
          <div className="py-16 text-center">
            <CheckCircle2 className="mx-auto mb-3 text-emerald-400" size={40} />
            <p className="text-sm font-semibold text-slate-600">No alerts</p>
            <p className="text-xs text-slate-400 mt-1">
              Alerts are created automatically when malicious indicators are detected.{" "}
              <Link href="/" className="text-blue-600 hover:underline">Search for an indicator</Link> to get started.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {alerts.map(alert => (
              <div key={alert.id} className="p-5 flex items-start gap-4 hover:bg-slate-50 transition-colors group">
                <div className="mt-1">{SEV_ICON[alert.severity] ?? SEV_ICON.medium}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="text-sm font-semibold text-slate-800">{alert.title}</h3>
                    <span className="text-xs text-slate-400 whitespace-nowrap flex-shrink-0">
                      {new Date(alert.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">{alert.description}</p>
                  {alert.watchlist && (
                    <span className="mt-1.5 inline-block text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                      Watchlist: {alert.watchlist.name}
                    </span>
                  )}
                  <div className="mt-2 flex items-center gap-3">
                    <span className={`text-xs font-medium uppercase tracking-wide ${SEV_COLOR[alert.severity] ?? SEV_COLOR.medium}`}>
                      {alert.severity} Priority
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-2 items-end flex-shrink-0">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_STYLE[alert.status] ?? STATUS_STYLE.new}`}>
                    {alert.status.charAt(0).toUpperCase() + alert.status.slice(1)}
                  </span>
                  {alert.status === "new" && (
                    <button
                      disabled={updating === alert.id}
                      onClick={() => updateStatus(alert.id, "acknowledged")}
                      className="text-xs font-medium text-blue-600 hover:text-blue-800 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                    >
                      {updating === alert.id ? "..." : "Acknowledge"}
                    </button>
                  )}
                  {alert.status === "acknowledged" && (
                    <button
                      disabled={updating === alert.id}
                      onClick={() => updateStatus(alert.id, "dismissed")}
                      className="text-xs font-medium text-slate-400 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                    >
                      {updating === alert.id ? "..." : "Dismiss"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
