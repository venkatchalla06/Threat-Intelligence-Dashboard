"use client";
import { useEffect, useState, useRef } from "react";
import { 
  ShieldAlert, Target, Globe, Activity, AlertTriangle, Server, TrendingUp, Search, 
  Zap, Link as LinkIcon, Hash, AlertCircle, Paperclip, Clock, X, ChevronRight,
  ExternalLink, Calendar, Shield, Info
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";

const COLORS = ["#4285f4", "#ea4335", "#fbbc05", "#34a853", "#7c3aed", "#06b6d4"];

const VERDICT_COLORS: Record<string, string> = {
  malicious: "text-red-600",
  suspicious: "text-amber-600",
  clean: "text-emerald-600",
  unknown: "text-slate-500",
};

const EXAMPLES = [
  { label: "IP Address", value: "185.220.101.45", icon: Globe },
  { label: "Domain", value: "malware-c2.ru", icon: LinkIcon },
  { label: "SHA-256 Hash", value: "e3b0c44298fc1c149afbf4c8996fb924", icon: Hash },
  { label: "CVE", value: "CVE-2024-38475", icon: AlertCircle },
];

const HISTORY_KEY = "tip_recent_searches";
const MAX_HISTORY = 6;
function getHistory(): string[] { try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; } }
function addToHistory(v: string) { try { const p = getHistory().filter(x => x !== v); localStorage.setItem(HISTORY_KEY, JSON.stringify([v, ...p].slice(0, MAX_HISTORY))); } catch {} }

interface Indicator {
  value: string;
  type: string;
  verdict: string;
  riskScore: number;
  cachedAt: string;
}

interface DashboardData {
  total: number;
  malicious: number;
  suspicious: number;
  todayCount: number;
  feedCount: number;
  byType: { name: string; value: number }[];
  byVerdict: { verdict: string; count: number }[];
  daily: { day: string; count: number }[];
  recentIndicators: Indicator[];
  dailyFeeds: Indicator[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIndicator, setSelectedIndicator] = useState<Indicator | null>(null);

  // Search State
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<{ value: string; type: string; verdict: string }[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setHistory(getHistory());
    fetch("/api/dashboard")
      .then(r => r.json())
      .then(d => { 
        setData(d); 
        setLoading(false); 
        // Persist daily feeds locally
        if (d.dailyFeeds) {
          localStorage.setItem("TIP_DAILY_FEEDS", JSON.stringify(d.dailyFeeds));
        }
      })
      .catch(() => {
        setLoading(false);
        // Load from local storage if fetch fails
        const saved = localStorage.getItem("TIP_DAILY_FEEDS");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            setData(prev => prev ? { ...prev, dailyFeeds: parsed } : null);
          } catch {}
        }
      });
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length >= 2) {
      debounceRef.current = setTimeout(() => {
        fetch(`/api/autocomplete?q=${encodeURIComponent(query)}`)
          .then(r => r.json())
          .then(d => setSuggestions(Array.isArray(d) ? d : []))
          .catch(() => setSuggestions([]));
      }, 250);
    } else {
      setSuggestions([]);
    }
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const handleSearch = (q?: string) => {
    const val = (q ?? query).trim();
    if (!val) return;
    addToHistory(val);
    setHistory(getHistory());
    setShowDropdown(false);
    router.push(`/ioc/${encodeURIComponent(val)}`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQuery(`Computing hash for ${file.name}...`);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
      setQuery(hashHex);
      handleSearch(hashHex);
    } catch (err) {
      console.error(err);
      setQuery("");
      alert("Failed to compute file hash. Please try again.");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const metricCards = data
    ? [
        { label: "Total IOCs", value: data.total.toLocaleString(), sub: `+${data.todayCount} today`, icon: Target, color: "text-blue-600", bg: "bg-blue-50" },
        { label: "Malicious", value: data.malicious.toLocaleString(), sub: `${data.total ? Math.round((data.malicious / data.total) * 100) : 0}% of total`, icon: ShieldAlert, color: "text-red-600", bg: "bg-red-50" },
        { label: "Suspicious", value: data.suspicious.toLocaleString(), sub: `${data.total ? Math.round((data.suspicious / data.total) * 100) : 0}% of total`, icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50" },
        { label: "Added Today", value: data.todayCount.toLocaleString(), sub: "New ingestions", icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
        { label: "Active Feeds", value: data.feedCount.toString(), sub: "Data sources", icon: Activity, color: "text-purple-600", bg: "bg-purple-50" },
        { label: "IOC Types", value: data.byType.length.toString(), sub: "Distinct types", icon: Globe, color: "text-cyan-600", bg: "bg-cyan-50" },
      ]
    : [];

  const isEmpty = !data || data.total === 0;

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20 relative">
      
      {/* Unified Search Header */}
      <div className="flex flex-col items-center justify-center pt-6 pb-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Threat Intelligence Dashboard</h1>
          <button 
            onClick={() => { setLoading(true); window.location.reload(); }}
            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
            title="Refresh Dashboard"
          >
            <Activity size={18} />
          </button>
        </div>
        
        <div className="w-full max-w-3xl relative">
          <div className="flex overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_24px_rgba(0,0,0,0.06)] focus-within:border-blue-400 focus-within:shadow-[0_4px_24px_rgba(37,99,235,0.12)] transition-all duration-200">
            <div className="flex items-center pl-5 text-slate-400">
              <Search size={20} />
            </div>
            <input
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              placeholder="Search IP, domain, hash, CVE, or upload file..."
              className="flex-1 bg-transparent px-4 py-4 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
            
            <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Upload file to analyze its SHA-256 hash"
              className="flex items-center justify-center px-4 text-slate-400 hover:text-blue-600 transition-colors"
            >
              <Paperclip size={18} />
            </button>

            <button
              onClick={() => handleSearch()}
              className="m-1.5 flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all"
            >
              <Zap size={15} /> Analyze
            </button>
          </div>

          {/* Autocomplete Dropdown */}
          {showDropdown && (suggestions.length > 0 || history.length > 0) && (
            <div className="absolute top-full mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-lg z-50 overflow-hidden">
              {suggestions.length > 0 && (
                <>
                  <div className="px-4 py-1.5 border-b border-slate-100 bg-slate-50">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">From Database</span>
                  </div>
                  {suggestions.map(s => (
                    <div key={s.value} onClick={() => handleSearch(s.value)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-blue-50 cursor-pointer group">
                      <Search size={12} className="text-blue-400 flex-shrink-0" />
                      <span className="flex-1 font-mono text-sm text-slate-700 truncate">{s.value}</span>
                      <span className="text-[10px] font-medium uppercase text-slate-400">{s.type}</span>
                      <span className={`text-[10px] font-bold uppercase ${s.verdict === "malicious" ? "text-red-500" : s.verdict === "suspicious" ? "text-amber-500" : "text-slate-400"}`}>{s.verdict}</span>
                    </div>
                  ))}
                </>
              )}
              {history.filter(h => !query || h.toLowerCase().includes(query.toLowerCase())).length > 0 && (
                <>
                  <div className="px-4 py-1.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recent Searches</span>
                    <button onClick={() => { localStorage.removeItem(HISTORY_KEY); setHistory([]); }} className="text-[10px] text-slate-400 hover:text-red-500">Clear</button>
                  </div>
                  {history.filter(h => !query || h.toLowerCase().includes(query.toLowerCase())).map(h => (
                    <div key={h} onClick={() => handleSearch(h)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer group">
                      <Clock size={12} className="text-slate-300 flex-shrink-0" />
                      <span className="flex-1 font-mono text-sm text-slate-700 truncate">{h}</span>
                      <button onClick={e => { e.stopPropagation(); const next = history.filter(x => x !== h); setHistory(next); localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); }} className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-slate-500">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* Examples */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-slate-400">Try:</span>
            {EXAMPLES.map(e => {
              const Icon = e.icon;
              return (
                <button
                  key={e.value}
                  onClick={() => handleSearch(e.value)}
                  className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                >
                  <Icon size={12} /> {e.value}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dashboard Content */}
      {loading ? (
        <div className="flex items-center justify-center py-32">
          <div className="h-8 w-8 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          {isEmpty ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center max-w-3xl mx-auto">
              <Target className="mx-auto mb-3 text-slate-300" size={40} />
              <p className="text-sm font-semibold text-slate-600">Database is empty</p>
              <p className="text-xs text-slate-400 mt-1">Use the search bar above to query and ingest indicators from your configured threat feeds.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
                {metricCards.map(c => {
                  const Icon = c.icon;
                  return (
                    <div key={c.label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition-all duration-200">
                      <div className={`mb-3 inline-flex rounded-xl p-2.5 ${c.bg}`}><Icon size={18} className={c.color} /></div>
                      <div className="text-2xl font-bold text-slate-900">{c.value}</div>
                      <div className="mt-0.5 text-xs font-semibold text-slate-500">{c.label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{c.sub}</div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                  <div className="mb-4 text-sm font-semibold text-slate-700">7-Day IOC Ingestion</div>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={data!.daily} barSize={28}>
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                      <Bar dataKey="count" fill="#4285f4" radius={[6, 6, 0, 0]} name="IOCs Ingested" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                  <div className="mb-4 text-sm font-semibold text-slate-700">IOC Type Distribution</div>
                  {data!.byType.length > 0 ? (
                    <>
                      <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                          <Pie data={data!.byType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={40}>
                            {data!.byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="mt-3 grid grid-cols-2 gap-1.5">
                        {data!.byType.map((t, i) => (
                          <div key={t.name} className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                            {t.name} ({t.value})
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="py-10 text-center text-xs text-slate-400">No type data yet</p>
                  )}
                </div>
              </div>
            </>
          )}


          {/* Daily Feed Table */}
          <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Daily Threat Feed</h3>
                <p className="text-xs text-slate-500">Live ingestion log from the last 24 hours</p>
              </div>
              <Link href="/hunt" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
                Deep Hunt <ExternalLink size={12} />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 text-[10px] uppercase tracking-widest text-slate-400 font-bold">
                    <th className="px-6 py-3 border-b border-slate-100">Indicator</th>
                    <th className="px-6 py-3 border-b border-slate-100">Type</th>
                    <th className="px-6 py-3 border-b border-slate-100">Verdict</th>
                    <th className="px-6 py-3 border-b border-slate-100 text-center">Risk</th>
                    <th className="px-6 py-3 border-b border-slate-100">Ingested At</th>
                    <th className="px-6 py-3 border-b border-slate-100"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data!.dailyFeeds?.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-xs text-slate-400">No recent activity detected</td>
                    </tr>
                  )}
                  {data!.dailyFeeds?.map((ind, i) => (
                    <tr 
                      key={i} 
                      onClick={() => setSelectedIndicator(ind)}
                      className="group hover:bg-blue-50/30 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-3.5">
                        <div className="font-mono text-xs font-semibold text-slate-700 group-hover:text-blue-600 transition-colors">{ind.value}</div>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="text-[10px] font-bold uppercase text-slate-400 px-2 py-0.5 rounded-md bg-slate-100">
                          {ind.type}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className={clsx(
                          "text-[10px] font-bold uppercase",
                          VERDICT_COLORS[ind.verdict] || "text-slate-500"
                        )}>
                          {ind.verdict}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <div className={clsx(
                          "inline-flex items-center justify-center w-8 h-8 rounded-full text-[10px] font-bold border",
                          ind.riskScore > 70 ? "bg-red-50 text-red-600 border-red-100" :
                          ind.riskScore > 30 ? "bg-amber-50 text-amber-600 border-amber-100" :
                          "bg-emerald-50 text-emerald-600 border-emerald-100"
                        )}>
                          {ind.riskScore}
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <Clock size={12} className="text-slate-300" />
                          {new Date(ind.cachedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <ChevronRight size={14} className="text-slate-300 group-hover:text-blue-400 translate-x-0 group-hover:translate-x-1 transition-all" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-4 text-sm font-semibold text-slate-700">Verdict Breakdown</div>
              <div className="space-y-3">
                {data!.byVerdict.map((v, i) => (
                  <div key={v.verdict} className="flex items-center gap-3">
                    <span className="w-24 text-sm font-medium text-slate-700 capitalize">{v.verdict}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${data!.total ? (v.count / data!.total) * 100 : 0}%`, backgroundColor: COLORS[i % COLORS.length] }}
                      />
                    </div>
                    <span className="w-12 text-right text-xs font-semibold text-slate-500">{v.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              
              {/* Feed Documentation Section */}
              <div className="mt-8 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Info size={14} className="text-blue-500" />
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-widest">Feed Documentation</h4>
                </div>
                <ul className="space-y-2">
                  <li>
                    <a 
                      href="https://www.abuseipdb.com/sitemap" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-xs text-blue-600 hover:underline flex items-center justify-between group"
                    >
                      AbuseIPDB Sitemap 
                      <ExternalLink size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">Recent Indicators</span>
                <Link href="/hunt" className="text-xs text-blue-600 hover:underline">View all</Link>
              </div>
              <div className="space-y-2">
                {data!.recentIndicators.map((ind, i) => (
                  <div
                    key={i}
                    onClick={() => setSelectedIndicator(ind)}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 hover:bg-blue-50 hover:border-blue-100 cursor-pointer transition-colors group"
                  >
                    <div>
                      <div className="font-mono text-sm text-slate-800 truncate max-w-[180px] group-hover:text-blue-600 transition-colors">{ind.value}</div>
                      <div className="text-xs text-slate-400 uppercase">{ind.type}</div>
                    </div>
                    <div className="text-right">
                      <div className={`text-xs font-bold uppercase ${VERDICT_COLORS[ind.verdict] ?? "text-slate-500"}`}>{ind.verdict}</div>
                      <div className="text-xs text-slate-400">Risk: {ind.riskScore}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Indicator Detail Modal Overlay */}
      {selectedIndicator && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div 
            className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 duration-300"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={clsx(
              "px-8 py-6 flex items-center justify-between text-white",
              selectedIndicator.verdict === 'malicious' ? 'bg-red-600' : 
              selectedIndicator.verdict === 'suspicious' ? 'bg-amber-500' : 'bg-slate-800'
            )}>
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-white/20 rounded-2xl backdrop-blur-md">
                  <Shield size={24} />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-0.5">Indicator Intelligence</div>
                  <h2 className="text-xl font-bold font-mono truncate max-w-[300px] sm:max-w-md">{selectedIndicator.value}</h2>
                </div>
              </div>
              <button 
                onClick={() => setSelectedIndicator(null)}
                className="p-2 hover:bg-white/20 rounded-xl transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8">
                {/* Score Circle */}
                <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className={clsx(
                    "relative flex items-center justify-center w-28 h-28 rounded-full border-8 mb-4",
                    selectedIndicator.riskScore > 70 ? "border-red-500/20" : "border-blue-500/20"
                  )}>
                    <div className={clsx(
                      "text-3xl font-black",
                      selectedIndicator.riskScore > 70 ? "text-red-600" : "text-blue-600"
                    )}>
                      {selectedIndicator.riskScore}
                    </div>
                    <div className="absolute -bottom-1 px-3 py-0.5 bg-white border border-slate-100 rounded-full text-[10px] font-bold text-slate-400 uppercase">Risk</div>
                  </div>
                  <div className="text-sm font-bold text-slate-700 capitalize">{selectedIndicator.verdict} Verdict</div>
                </div>

                {/* Metadata List */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                    <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><Globe size={16} /></div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Type</div>
                      <div className="text-sm font-semibold text-slate-800 uppercase">{selectedIndicator.type}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                    <div className="p-2 bg-purple-50 rounded-lg text-purple-600"><Calendar size={16} /></div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">First Seen</div>
                      <div className="text-sm font-semibold text-slate-800">
                        {new Date(selectedIndicator.cachedAt).toLocaleDateString()} at {new Date(selectedIndicator.cachedAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                    <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><Shield size={16} /></div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</div>
                      <div className="text-sm font-semibold text-slate-800">Verified Intelligence</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => handleSearch(selectedIndicator.value)}
                  className="flex-1 flex items-center justify-center gap-2 py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 active:scale-95 transition-all"
                >
                  <Search size={16} /> Detailed Forensic Analysis
                </button>
                <Link 
                  href={`/ioc/${encodeURIComponent(selectedIndicator.value)}`}
                  className="px-6 py-4 border border-slate-200 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-50 active:scale-95 transition-all flex items-center gap-2"
                >
                  Full Report <ExternalLink size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
