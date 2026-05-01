"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Shield, Globe, AlertTriangle, CheckCircle, Clock, Tag, ChevronLeft, ExternalLink, Copy, Users, Cpu, RefreshCw, Download } from "lucide-react";
import clsx from "clsx";
import { useToast } from "@/components/ui/Toast";
import IOCGraph from "@/components/threat/IOCGraph";

const VERDICT_CONFIG: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  malicious: { label: "Malicious", color: "text-red-700", bg: "bg-red-50 border-red-200", icon: AlertTriangle },
  suspicious: { label: "Suspicious", color: "text-amber-700", bg: "bg-amber-50 border-amber-200", icon: AlertTriangle },
  clean: { label: "Clean", color: "text-green-700", bg: "bg-green-50 border-green-200", icon: CheckCircle },
  unknown: { label: "Unknown", color: "text-slate-600", bg: "bg-slate-50 border-slate-200", icon: Shield },
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="rounded p-1 text-slate-400 hover:text-slate-600 transition-colors">
      <Copy size={13} />
      {copied && <span className="ml-1 text-xs text-green-600">Copied!</span>}
    </button>
  );
}

function DetectionBar({ detections }: { detections: any }) {
  if (!detections) return null;
  const total = detections.total || 89;
  const malPct = (detections.malicious / total) * 100;
  const susPct = (detections.suspicious / total) * 100;
  return (
    <div className="mt-4">
      <div className="mb-2 flex justify-between text-sm">
        <span className="font-semibold text-slate-800">{detections.malicious} / {total} security vendors flagged this</span>
        <span className="text-slate-500">{detections.clean} clean</span>
      </div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-red-500 transition-all duration-700" style={{ width: `${malPct}%` }} />
        <div className="h-full bg-amber-400 transition-all duration-700" style={{ width: `${susPct}%` }} />
      </div>
      <div className="mt-2 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500 inline-block" /> {detections.malicious} Malicious</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400 inline-block" /> {detections.suspicious} Suspicious</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-300 inline-block" /> {detections.clean} Clean</span>
      </div>
    </div>
  );
}

export default function IocReportPage() {
  const { indicator } = useParams<{ indicator: string }>();
  const decoded = decodeURIComponent(indicator);
  const router = useRouter();
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState("overview");

  const fetchData = (refresh = false) => {
    if (refresh) setRefreshing(true); else setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(decoded)}${refresh ? "&refresh=1" : ""}`)
      .then(r => r.json())
      .then(d => {
        setData(d);
        if (refresh) {
          toast({ type: "success", title: "Cache refreshed", message: "Live data re-fetched from all sources." });
        } else if (d.verdict === "malicious") {
          toast({ type: "error", title: "Malicious indicator detected", message: `Risk score: ${d.riskScore}/100` });
        } else if (d.verdict === "suspicious") {
          toast({ type: "warning", title: "Suspicious indicator", message: `Risk score: ${d.riskScore}/100` });
        }
      })
      .finally(() => { setLoading(false); setRefreshing(false); });
  };

  useEffect(() => { fetchData(); }, [decoded]);

  const exportJSON = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ioc-report-${decoded.replace(/[^a-zA-Z0-9]/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ type: "success", title: "Report exported", message: "JSON file downloaded." });
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="h-10 w-10 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
      <p className="text-sm text-slate-500">Analyzing <span className="font-mono font-bold text-slate-700">{decoded}</span>...</p>
    </div>
  );

  const v = VERDICT_CONFIG[data?.verdict] || VERDICT_CONFIG.unknown;
  const VIcon = v.icon;
  const TABS = ["overview", "sources", "relations", "community"];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Back + Actions */}
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors">
          <ChevronLeft size={16} /> Back to Search
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={exportJSON}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Download size={13} /> Export JSON
          </button>
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors shadow-sm disabled:opacity-60"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh Cache"}
          </button>
        </div>
      </div>

      {/* Header Card */}
      <div className={clsx("rounded-2xl border p-6 shadow-sm", v.bg)}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <VIcon size={18} className={v.color} />
              <span className={clsx("text-sm font-bold uppercase tracking-widest", v.color)}>{v.label}</span>
              <span className="rounded-full bg-white/70 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-500 capitalize">{data.type}</span>
            </div>
            <div className="flex items-center gap-2 font-mono text-lg font-bold text-slate-900 break-all">
              {decoded}
              <CopyButton text={decoded} />
              <button className="rounded p-1 text-slate-400 hover:text-slate-600"><ExternalLink size={13} /></button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {(data.tags || []).map((t: any, i: number) => {
                const text = typeof t === "object" ? (t.name || t.display_name || t.id || String(t)) : String(t);
                return (
                  <span key={i} className="flex items-center gap-1 rounded-full bg-white/80 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    <Tag size={10} /> {text}
                  </span>
                );
              })}
            </div>
          </div>
          <div className="text-right">
            <div className={clsx("text-5xl font-bold", v.color)}>{data.riskScore}</div>
            <div className="text-xs text-slate-500 mt-1">Risk Score / 100</div>
          </div>
        </div>
        <DetectionBar detections={data.detections} />
      </div>

      {/* Quick Meta */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { icon: Clock, label: "First Seen", value: data.first_seen ? new Date(data.first_seen).toLocaleDateString() : "-" },
          { icon: Clock, label: "Last Seen", value: data.last_seen ? new Date(data.last_seen).toLocaleDateString() : "-" },
          { icon: Users, label: "Threat Actor", value: data.threat_actor || "-" },
          { icon: Cpu, label: "Malware Family", value: data.malware_family || "-" },
        ].map(m => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400 uppercase tracking-wide mb-1"><Icon size={13} /> {m.label}</div>
              <div className="text-sm font-semibold text-slate-800">{m.value}</div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} className={clsx("px-5 py-3 text-sm font-medium capitalize border-b-2 -mb-[1px] transition-colors", tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-800")}>
            {t}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* GeoIP */}
          {data.geoip && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700"><Globe size={16} className="text-blue-500" /> GeoIP / ASN</div>
              <table className="w-full text-sm"><tbody>
                {Object.entries(data.geoip).map(([k, v]) => (
                  <tr key={k} className="border-b border-slate-50 last:border-0">
                    <td className="py-2 text-xs font-medium uppercase text-slate-400 w-28">{k}</td>
                    <td className="py-2 font-medium text-slate-800">{String(v)}</td>
                  </tr>
                ))}
              </tbody></table>
            </div>
          )}
          {/* Whois */}
          {data.whois && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 text-sm font-semibold text-slate-700">WHOIS Details</div>
              <table className="w-full text-sm"><tbody>
                {Object.entries(data.whois).map(([k, v]) => (
                  <tr key={k} className="border-b border-slate-50 last:border-0">
                    <td className="py-2 text-xs font-medium uppercase text-slate-400 w-28">{k}</td>
                    <td className="py-2 font-medium text-slate-800">{String(v)}</td>
                  </tr>
                ))}
              </tbody></table>
            </div>
          )}
          {/* MITRE */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-2">
            <div className="mb-3 text-sm font-semibold text-slate-700">MITRE ATT&CK Techniques</div>
            <div className="flex flex-wrap gap-2">
              {(data.mitre_techniques || []).map((t: any, i: number) => {
                const text = typeof t === "object" ? `${t.id || ""} ${t.display_name || t.name || ""}`.trim() : String(t);
                return (
                  <span key={i} className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
                    {text || "Unknown Technique"}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === "sources" && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b border-slate-100 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3">Source</th><th className="px-5 py-3">Verdict</th><th className="px-5 py-3">Last Updated</th>
            </tr></thead>
            <tbody>
              {(data.sources || []).map((s: any) => (
                <tr key={s.source} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3 font-medium text-slate-800 capitalize">{s.source}</td>
                  <td className="px-5 py-3">
                    <span className={clsx("rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize", s.verdict === "malicious" ? "bg-red-100 text-red-700" : s.verdict === "suspicious" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700")}>{s.verdict}</span>
                  </td>
                  <td className="px-5 py-3 text-slate-500">{s.fetchedAt ? new Date(s.fetchedAt).toLocaleString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "relations" && (
        <div className="space-y-4">
          <IOCGraph indicator={decoded} verdict={data.verdict} rawJson={data.rawJson} />
          {data.passive_dns && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm mt-4">
              <div className="mb-3 text-sm font-semibold text-slate-700">Passive DNS History</div>
              <table className="min-w-full text-sm"><thead><tr className="text-left text-xs text-slate-400 border-b border-slate-100"><th className="pb-2">Domain</th><th className="pb-2">First Seen</th><th className="pb-2">Last Seen</th></tr></thead>
                <tbody>{data.passive_dns.map((r: any) => (<tr key={r.domain} className="border-b border-slate-50"><td className="py-2 font-mono text-blue-600">{r.domain}</td><td className="py-2 text-slate-500">{r.first_seen}</td><td className="py-2 text-slate-500">{r.last_seen}</td></tr>))}</tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "community" && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-semibold text-slate-700">{data.community_reports} Community Reports</div>
            <button className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">+ Submit Report</button>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm text-slate-500">Crowdsourced abuse reports from the security community will appear here.</div>
        </div>
      )}
    </div>
  );
}
