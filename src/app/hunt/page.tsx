"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { Search, Filter, ShieldAlert, Clock, Database, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const VERDICT_COLORS: Record<string, string> = {
  malicious: "text-red-600",
  suspicious: "text-amber-600",
  clean: "text-emerald-600",
  unknown: "text-slate-500",
};

const TYPES = ["ip", "domain", "url", "md5", "sha256", "cve", "email"];
const VERDICTS = ["malicious", "suspicious", "clean", "unknown"];

function HuntContent() {
  const searchParams = useSearchParams();
  const [indicators, setIndicators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [verdictFilter, setVerdictFilter] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetch("/api/indicators?limit=500")
      .then(r => r.json())
      .then(d => setIndicators(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let result = indicators;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      result = result.filter(ind => ind.value.toLowerCase().includes(q));
    }
    if (typeFilter) result = result.filter(ind => ind.type === typeFilter);
    if (verdictFilter) result = result.filter(ind => ind.verdict === verdictFilter);
    return result;
  }, [indicators, query, typeFilter, verdictFilter]);

  const clearFilters = () => { setQuery(""); setTypeFilter(null); setVerdictFilter(null); };
  const hasFilters = query || typeFilter || verdictFilter;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Threat Hunting</h1>
          <p className="text-sm text-slate-500 mt-1">
            Search and pivot through historical indicators stored in the local intelligence database.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search historical IOCs..."
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm w-64 focus:ring-2 focus:ring-blue-500 outline-none"
            />
            {query && (
              <button onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(v => !v)}
            className={`flex items-center px-4 py-2 border text-sm font-medium rounded-lg transition-colors ${showFilters ? "bg-blue-50 border-blue-200 text-blue-700" : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"}`}
          >
            <Filter className="w-4 h-4 mr-2 text-slate-500" />
            Filters
            {(typeFilter || verdictFilter) && <span className="ml-1.5 h-2 w-2 rounded-full bg-blue-500 inline-block" />}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-4 items-center">
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2 uppercase">Type</p>
            <div className="flex flex-wrap gap-1.5">
              {TYPES.map(t => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(typeFilter === t ? null : t)}
                  className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${typeFilter === t ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"}`}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="h-10 w-px bg-slate-200" />
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2 uppercase">Verdict</p>
            <div className="flex flex-wrap gap-1.5">
              {VERDICTS.map(v => (
                <button
                  key={v}
                  onClick={() => setVerdictFilter(verdictFilter === v ? null : v)}
                  className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors capitalize ${verdictFilter === v ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"}`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          {hasFilters && (
            <button onClick={clearFilters} className="ml-auto text-xs text-red-500 hover:text-red-700 font-medium flex items-center gap-1">
              <X className="w-3 h-3" /> Clear all
            </button>
          )}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
          <h3 className="text-base font-semibold text-slate-800 flex items-center">
            <Database className="w-4 h-4 mr-2 text-blue-600" />
            {hasFilters ? "Filtered Results" : "Recent Database Ingestions"}
          </h3>
          <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
            {filtered.length} {filtered.length !== indicators.length ? `of ${indicators.length} ` : ""}record{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 font-medium">
                <th className="px-6 py-3 border-b border-slate-200">Indicator</th>
                <th className="px-6 py-3 border-b border-slate-200">Type</th>
                <th className="px-6 py-3 border-b border-slate-200">Verdict</th>
                <th className="px-6 py-3 border-b border-slate-200">Risk</th>
                <th className="px-6 py-3 border-b border-slate-200">Ingested At</th>
                <th className="px-6 py-3 border-b border-slate-200"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">Loading historical data...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    {hasFilters ? (
                      <span>No results match your filters. <button onClick={clearFilters} className="text-blue-600 hover:underline">Clear filters</button></span>
                    ) : (
                      "No indicators stored yet. Search for some on the home page!"
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((ind, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 transition-colors cursor-pointer group">
                    <td className="px-6 py-3">
                      <div className="font-mono text-sm text-slate-800 truncate max-w-xs">{ind.value}</div>
                    </td>
                    <td className="px-6 py-3">
                      <span className="text-xs font-medium text-slate-500 uppercase">{ind.type}</span>
                    </td>
                    <td className="px-6 py-3">
                      <span className={`inline-flex items-center text-xs font-bold uppercase ${VERDICT_COLORS[ind.verdict] ?? "text-slate-500"}`}>
                        {ind.verdict}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full ${ind.riskScore > 60 ? "bg-red-500" : ind.riskScore > 25 ? "bg-amber-500" : "bg-emerald-500"}`}
                            style={{ width: `${Math.max(ind.riskScore, 2)}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-slate-700">{ind.riskScore}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-slate-500 text-sm">
                      <span className="flex items-center">
                        <Clock className="w-3.5 h-3.5 mr-1.5" />
                        {new Date(ind.cachedAt || ind.createdAt).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Link href={`/ioc/${encodeURIComponent(ind.value)}`} className="text-blue-600 hover:text-blue-800 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ChevronRight className="w-5 h-5 inline" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function HuntPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Loading hunter module...</div>}>
      <HuntContent />
    </Suspense>
  );
}
