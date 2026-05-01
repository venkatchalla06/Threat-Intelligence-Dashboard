"use client";
import { useState, useEffect, useCallback } from "react";
import { FolderOpen, Plus, X, Loader2, ChevronDown, ChevronUp, Tag, Shield, Clock } from "lucide-react";
import Link from "next/link";

interface Case {
  id: string;
  title: string;
  summary: string | null;
  severity: string;
  status: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  indicators: { indicator: { value: string; type: string; verdict: string; riskScore: number } }[];
}

const SEV_STYLE: Record<string, string> = {
  critical: "bg-purple-100 text-purple-700 border-purple-200",
  high:     "bg-red-100 text-red-700 border-red-200",
  medium:   "bg-amber-100 text-amber-700 border-amber-200",
  low:      "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_STYLE: Record<string, string> = {
  open:          "bg-blue-100 text-blue-700",
  investigating: "bg-amber-100 text-amber-700",
  closed:        "bg-slate-100 text-slate-600",
};

const VERDICT_COLOR: Record<string, string> = {
  malicious: "text-red-600", suspicious: "text-amber-600", clean: "text-emerald-600", unknown: "text-slate-400",
};

const EMPTY_FORM = { title: "", summary: "", severity: "medium", tags: "" };

export default function CasesPage() {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [error, setError] = useState("");

  const fetchCases = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cases");
      const data = await res.json();
      setCases(Array.isArray(data) ? data : []);
    } catch {
      setCases([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCases(); }, [fetchCases]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { setError("Title is required."); return; }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          summary: form.summary.trim() || undefined,
          severity: form.severity,
          tags: form.tags ? form.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
        }),
      });
      if (!res.ok) throw new Error("Failed to create case");
      setForm(EMPTY_FORM);
      setShowForm(false);
      await fetchCases();
    } catch {
      setError("Failed to create case. Is the database connected?");
    } finally {
      setSaving(false);
    }
  };

  const openCount = cases.filter(c => c.status === "open").length;
  const criticalCount = cases.filter(c => c.severity === "critical" || c.severity === "high").length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FolderOpen className="w-6 h-6 text-blue-600" />
            Case Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track and manage threat investigation cases linked to indicators.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!loading && cases.length > 0 && (
            <>
              <span className="text-xs font-medium text-blue-700 bg-blue-100 px-2.5 py-1 rounded-full">{openCount} open</span>
              {criticalCount > 0 && <span className="text-xs font-medium text-red-700 bg-red-100 px-2.5 py-1 rounded-full">{criticalCount} critical/high</span>}
            </>
          )}
          <button
            onClick={() => { setShowForm(v => !v); setError(""); setForm(EMPTY_FORM); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? "Cancel" : "New Case"}
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-blue-200 rounded-xl shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-800">New Investigation Case</h3>
          {error && <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Case Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Cobalt Strike C2 Campaign"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Summary</label>
              <textarea
                rows={2}
                value={form.summary}
                onChange={e => setForm(f => ({ ...f, summary: e.target.value }))}
                placeholder="Brief description of this case..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Severity</label>
              <select
                value={form.severity}
                onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {["critical", "high", "medium", "low"].map(s => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Tags</label>
              <input
                type="text"
                value={form.tags}
                onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                placeholder="ransomware, apt, phishing (comma-separated)"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {saving ? "Creating..." : "Create Case"}
            </button>
          </div>
        </form>
      )}

      {/* Cases List */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-20 gap-3 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading cases...
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-16 text-center">
            <FolderOpen className="mx-auto mb-3 text-slate-300" size={44} />
            <p className="text-sm font-semibold text-slate-600">No cases yet</p>
            <p className="text-xs text-slate-400 mt-1">Create your first case to start tracking investigations.</p>
            <button onClick={() => setShowForm(true)} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">
              <Plus className="w-3.5 h-3.5" /> New Case
            </button>
          </div>
        ) : (
          cases.map(c => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden hover:border-blue-200 transition-colors">
              <div
                className="px-6 py-4 flex items-start gap-4 cursor-pointer"
                onClick={() => setExpanded(expanded === c.id ? null : c.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className={`text-[10px] font-bold uppercase border rounded-full px-2 py-0.5 ${SEV_STYLE[c.severity] ?? SEV_STYLE.medium}`}>
                      {c.severity}
                    </span>
                    <span className={`text-[10px] font-bold uppercase rounded-full px-2 py-0.5 ${STATUS_STYLE[c.status] ?? STATUS_STYLE.open}`}>
                      {c.status}
                    </span>
                    <span className="text-xs text-slate-400">{c.indicators.length} indicator{c.indicators.length !== 1 ? "s" : ""}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800">{c.title}</h3>
                  {c.summary && <p className="text-xs text-slate-500 mt-0.5 truncate">{c.summary}</p>}
                  {c.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {c.tags.map(t => (
                        <span key={t} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          <Tag size={9} /> {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock size={11} /> {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                  {expanded === c.id ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                </div>
              </div>

              {expanded === c.id && (
                <div className="border-t border-slate-100 bg-slate-50 px-6 py-4">
                  {c.indicators.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">
                      No indicators linked yet.{" "}
                      <Link href="/hunt" className="text-blue-600 hover:underline">Go to Hunt</Link> to associate indicators with this case.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Linked Indicators</p>
                      <div className="space-y-2">
                        {c.indicators.map(({ indicator: ind }, i) => (
                          <div key={i} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2">
                            <div className="flex items-center gap-3">
                              <Shield size={14} className="text-slate-400" />
                              <Link href={`/ioc/${encodeURIComponent(ind.value)}`} className="font-mono text-sm text-blue-600 hover:underline">
                                {ind.value}
                              </Link>
                              <span className="text-xs font-medium text-slate-400 uppercase">{ind.type}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`text-xs font-bold uppercase ${VERDICT_COLOR[ind.verdict] ?? "text-slate-400"}`}>{ind.verdict}</span>
                              <span className="text-xs font-medium text-slate-500">Risk: {ind.riskScore}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
