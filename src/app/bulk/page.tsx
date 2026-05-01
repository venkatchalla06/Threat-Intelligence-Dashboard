"use client";

import { useState, useRef } from "react";
import { Search, Loader2, ArrowRight, ShieldAlert, ShieldCheck, HelpCircle, Upload, FileText, Download } from "lucide-react";
import Link from "next/link";

interface BulkResult {
  indicator: string;
  type: string;
  verdict: "malicious" | "suspicious" | "clean" | "unknown";
  riskScore: number;
  status: "pending" | "loading" | "success" | "error";
  error?: string;
}

export default function BulkLookupPage() {
  const [input, setInput] = useState("");
  const [results, setResults] = useState<BulkResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        // Append to existing input or replace if empty
        setInput((prev) => (prev ? `${prev}\n${content}` : content));
      }
    };
    reader.readAsText(file);
    
    // Reset file input so the same file can be uploaded again if needed
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleProcess = async () => {
    // Extract non-empty lines/tokens as indicators
    const tokens = input
      .split(/[\n, ]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    if (tokens.length === 0) return;

    // Initialize results state
    const initialResults: BulkResult[] = tokens.map((indicator) => ({
      indicator,
      type: "unknown",
      verdict: "unknown",
      riskScore: 0,
      status: "pending",
    }));

    setResults(initialResults);
    setIsProcessing(true);

    for (let i = 0; i < tokens.length; i++) {
      const indicator = tokens[i];

      setResults((prev) =>
        prev.map((r, idx) => (idx === i ? { ...r, status: "loading" } : r))
      );

      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(indicator)}`);
        if (!res.ok) throw new Error("API Error");
        const data = await res.json();

        setResults((prev) =>
          prev.map((r, idx) =>
            idx === i
              ? {
                  ...r,
                  status: "success",
                  type: data.type,
                  verdict: data.verdict,
                  riskScore: data.riskScore,
                }
              : r
          )
        );
      } catch (err: any) {
        setResults((prev) =>
          prev.map((r, idx) =>
            idx === i ? { ...r, status: "error", error: "Failed to enrich" } : r
          )
        );
      }
    }

    setIsProcessing(false);
  };

  const currentTokens = input.split(/[\n, ]+/).filter(Boolean);
  const completed = results.filter((r) => r.status === "success" || r.status === "error").length;

  const exportCSV = () => {
    const rows = [["Indicator", "Type", "Verdict", "Risk Score"]];
    results.filter(r => r.status === "success").forEach(r => {
      rows.push([r.indicator, r.type, r.verdict, String(r.riskScore)]);
    });
    const csv = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ioc-bulk-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Bulk IOC Analysis</h1>
          <p className="text-sm text-slate-500 mt-1">
            Analyze multiple IPs, Domains, URLs, or Hashes simultaneously.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-2">
          <label className="block text-sm font-medium text-slate-700">
            Indicators of Compromise (IOCs)
          </label>
          <div>
            <input 
              type="file" 
              accept=".txt,.csv" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md"
            >
              <Upload className="w-4 h-4 mr-1.5" />
              Upload TXT / CSV
            </button>
          </div>
        </div>
        
        <textarea
          rows={8}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm font-mono text-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none"
          placeholder="Paste indicators here, or upload a file containing IOCs separated by newlines or commas...&#10;e.g.&#10;8.8.8.8&#10;google.com&#10;185.220.101.45"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isProcessing}
        />

        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm font-medium text-slate-500 flex items-center">
            <FileText className="w-4 h-4 mr-1.5 text-slate-400" />
            {currentTokens.length} indicator{currentTokens.length !== 1 ? 's' : ''} ready to verify
          </div>
          <button
            onClick={handleProcess}
            disabled={isProcessing || currentTokens.length === 0}
            className="flex items-center px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing ({completed}/{results.length})
              </>
            ) : (
              <>
                <Search className="w-4 h-4 mr-2" />
                Verify {currentTokens.length > 0 ? currentTokens.length : ''} IOCs
              </>
            )}
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
            <h3 className="text-base font-semibold text-slate-800 flex items-center">
              <ShieldCheck className="w-5 h-5 mr-2 text-blue-600" />
              Verification Results
            </h3>
            <div className="flex items-center gap-3">
              {!isProcessing && results.some(r => r.status === "success") && (
                <button
                  onClick={exportCSV}
                  className="flex items-center px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Export CSV
                </button>
              )}
            {isProcessing && (
              <div className="w-64 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-300 ease-out"
                  style={{ width: `${(completed / results.length) * 100}%` }}
                />
              </div>
            )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 font-medium">
                  <th className="px-6 py-3 border-b border-slate-200">Indicator</th>
                  <th className="px-6 py-3 border-b border-slate-200">Type</th>
                  <th className="px-6 py-3 border-b border-slate-200">Verdict</th>
                  <th className="px-6 py-3 border-b border-slate-200">Risk Score</th>
                  <th className="px-6 py-3 border-b border-slate-200 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3">
                      <div className="font-mono text-sm text-slate-700 truncate max-w-xs">
                        {r.indicator}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <span className="text-xs font-medium text-slate-500 uppercase">
                        {r.status === "loading" || r.status === "pending" ? "..." : r.type}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      {r.status === "pending" ? (
                        <span className="text-xs text-slate-400 font-medium">Waiting to verify...</span>
                      ) : r.status === "loading" ? (
                        <div className="flex items-center text-blue-600 text-xs font-medium">
                          <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
                          Verifying
                        </div>
                      ) : r.status === "error" ? (
                        <span className="text-xs text-red-500 font-medium">Failed</span>
                      ) : (
                        <div className="flex items-center">
                          {r.verdict === "malicious" && <ShieldAlert className="w-4 h-4 text-red-500 mr-1.5" />}
                          {r.verdict === "suspicious" && <ShieldAlert className="w-4 h-4 text-amber-500 mr-1.5" />}
                          {r.verdict === "clean" && <ShieldCheck className="w-4 h-4 text-emerald-500 mr-1.5" />}
                          {r.verdict === "unknown" && <HelpCircle className="w-4 h-4 text-slate-400 mr-1.5" />}
                          
                          <span
                            className={`text-xs font-semibold uppercase tracking-wide ${
                              r.verdict === "malicious" ? "text-red-700" :
                              r.verdict === "suspicious" ? "text-amber-700" :
                              r.verdict === "clean" ? "text-emerald-700" :
                              "text-slate-600"
                            }`}
                          >
                            {r.verdict}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      {r.status === "success" ? (
                        <div className="flex items-center">
                          <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden mr-2">
                            <div
                              className={`h-full ${
                                r.riskScore > 60 ? "bg-red-500" : r.riskScore > 25 ? "bg-amber-500" : "bg-emerald-500"
                              }`}
                              style={{ width: `${Math.max(r.riskScore, 2)}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-700">{r.riskScore}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Link
                        href={`/ioc/${encodeURIComponent(r.indicator)}`}
                        className={`inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          r.status === "success" 
                            ? "text-blue-700 bg-blue-50 hover:bg-blue-100" 
                            : "text-slate-400 bg-slate-50 cursor-not-allowed pointer-events-none"
                        }`}
                      >
                        Report <ArrowRight className="w-3 h-3 ml-1" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
