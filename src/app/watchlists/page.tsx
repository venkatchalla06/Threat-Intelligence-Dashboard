"use client";
import { useState, useEffect, useCallback } from "react";
import { Eye, Plus, X, Loader2, Trash2, Pause, Play, Bell, Mail, Webhook, RefreshCw } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

interface Watchlist {
  id: string;
  name: string;
  query: string;
  type: string;
  channel: string;
  frequency: string;
  status: string;
  createdAt: string;
  alerts?: { id: string }[];
}

const CHANNEL_ICON: Record<string, any> = { email: Mail, webhook: Webhook, slack: Bell };
const EMPTY_FORM = { name: "", query: "", channel: "email", frequency: "real-time" };

const FREQ_OPTIONS = ["real-time", "hourly", "daily", "weekly"];
const CHANNEL_OPTIONS = ["email", "webhook", "slack"];

export default function WatchlistsPage() {
  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchWatchlists = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/watchlists");
      const data = await res.json();
      setWatchlists(Array.isArray(data) ? data : []);
    } catch {
      setWatchlists([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchWatchlists(); }, [fetchWatchlists]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.query.trim()) {
      toast({ type: "error", title: "Name and query are required." });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/watchlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      toast({ type: "success", title: "Watchlist created", message: `"${form.name}" is now active.` });
      setForm(EMPTY_FORM);
      setShowForm(false);
      await fetchWatchlists();
    } catch {
      toast({ type: "error", title: "Failed to create watchlist" });
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (wl: Watchlist) => {
    setProcessing(wl.id);
    const newStatus = wl.status === "active" ? "paused" : "active";
    try {
      await fetch("/api/watchlists", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: wl.id, status: newStatus }),
      });
      setWatchlists(prev => prev.map(w => w.id === wl.id ? { ...w, status: newStatus } : w));
      toast({ type: "info", title: `Watchlist ${newStatus}`, message: wl.name });
    } catch {
      toast({ type: "error", title: "Failed to update status" });
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (wl: Watchlist) => {
    if (!confirm(`Delete watchlist "${wl.name}"? This cannot be undone.`)) return;
    setProcessing(wl.id);
    try {
      await fetch("/api/watchlists", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: wl.id }),
      });
      setWatchlists(prev => prev.filter(w => w.id !== wl.id));
      toast({ type: "success", title: "Watchlist deleted", message: wl.name });
    } catch {
      toast({ type: "error", title: "Failed to delete watchlist" });
    } finally {
      setProcessing(null);
    }
  };

  const active = watchlists.filter(w => w.status === "active").length;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Eye className="w-6 h-6 text-blue-600" />
            Watchlists
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor queries against incoming threat intel and get alerted on matches.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!loading && watchlists.length > 0 && (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">{active} active</span>
          )}
          <button onClick={fetchWatchlists} disabled={loading} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            onClick={() => { setShowForm(v => !v); setForm(EMPTY_FORM); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
          >
            {showForm ? <X size={15} /> : <Plus size={15} />}
            {showForm ? "Cancel" : "New Watchlist"}
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-blue-200 rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-800">New Watchlist</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Tor Exit Nodes"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">Query / Pattern *</label>
              <input
                type="text"
                value={form.query}
                onChange={e => setForm(f => ({ ...f, query: e.target.value }))}
                placeholder="e.g. 185.220.101.* or ransomware"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">Alert Channel</label>
              <select
                value={form.channel}
                onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">Frequency</label>
              <select
                value={form.frequency}
                onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
              >
                {FREQ_OPTIONS.map(f => <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
            <button type="submit" disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              {saving ? "Creating..." : "Create Watchlist"}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 gap-3 text-slate-400">
          <Loader2 size={20} className="animate-spin" /> Loading watchlists...
        </div>
      ) : watchlists.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-16 text-center">
          <Eye className="mx-auto mb-3 text-slate-300" size={44} />
          <p className="text-sm font-semibold text-slate-600">No watchlists yet</p>
          <p className="text-xs text-slate-400 mt-1">Create a watchlist to get alerted when matching indicators are detected.</p>
          <button onClick={() => setShowForm(true)} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">
            <Plus size={13} /> New Watchlist
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-200">
                <th className="px-6 py-3">Watchlist</th>
                <th className="px-6 py-3">Query</th>
                <th className="px-6 py-3">Channel</th>
                <th className="px-6 py-3">Frequency</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Created</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {watchlists.map(wl => {
                const ChanIcon = CHANNEL_ICON[wl.channel] ?? Bell;
                const isProcessing = processing === wl.id;
                return (
                  <tr key={wl.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3">
                      <div className="text-sm font-semibold text-slate-800">{wl.name}</div>
                    </td>
                    <td className="px-6 py-3">
                      <code className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">{wl.query}</code>
                    </td>
                    <td className="px-6 py-3">
                      <span className="flex items-center gap-1.5 text-xs text-slate-600">
                        <ChanIcon size={13} className="text-slate-400" />
                        {wl.channel}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-600 capitalize">{wl.frequency}</td>
                    <td className="px-6 py-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${wl.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                        {wl.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-400">{new Date(wl.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          disabled={isProcessing}
                          onClick={() => toggleStatus(wl)}
                          title={wl.status === "active" ? "Pause" : "Resume"}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors disabled:opacity-40"
                        >
                          {isProcessing ? <Loader2 size={14} className="animate-spin" /> : wl.status === "active" ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                        <button
                          disabled={isProcessing}
                          onClick={() => handleDelete(wl)}
                          title="Delete"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
