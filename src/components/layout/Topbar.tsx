"use client";
import { Bell, HelpCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function Topbar() {
  const [opCount, setOpCount] = useState<{ operational: number; total: number } | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    fetch("/api/feeds")
      .then(r => r.json())
      .then((feeds: any[]) => {
        if (!Array.isArray(feeds)) return;
        setOpCount({ operational: feeds.filter(f => f.status === "operational").length, total: feeds.length });
      })
      .catch(() => {});

    fetch("/api/alerts/count")
      .then(r => r.json())
      .then(d => setUnread(d.unread ?? 0))
      .catch(() => {});
  }, []);

  const allOp = opCount && opCount.operational === opCount.total;
  const someOp = opCount && opCount.operational > 0;

  return (
    <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div className="flex items-center gap-2">
        {opCount === null ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-400">Checking feeds...</span>
        ) : allOp ? (
          <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
            <CheckCircle2 size={12} /> All {opCount.total} Feeds Operational
          </span>
        ) : someOp ? (
          <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
            <AlertTriangle size={12} /> {opCount.operational}/{opCount.total} Feeds Active
          </span>
        ) : (
          <Link href="/feeds" className="flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700 hover:bg-red-200 transition-colors">
            <AlertTriangle size={12} /> No feeds configured
          </Link>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Link href="/alerts" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-50">
          <Bell size={18} />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white leading-none px-0.5">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>
        <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-50"><HelpCircle size={18} /></button>
        <div className="ml-2 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-xs font-bold text-white shadow-sm">AN</div>
          <div className="leading-none">
            <div className="text-xs font-semibold text-slate-800">Analyst</div>
            <div className="text-[10px] text-slate-400">SOC Team</div>
          </div>
        </div>
      </div>
    </header>
  );
}
