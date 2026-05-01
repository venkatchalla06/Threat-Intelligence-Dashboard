"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Search, Globe, FileSearch,
  Bell, BookOpen, Settings, ChevronRight, FolderOpen, Map, Database, Eye
} from "lucide-react";
import clsx from "clsx";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/map", icon: Map, label: "Threat Map" },
  { href: "/hunt", icon: Globe, label: "Hunt" },
  { href: "/cases", icon: FolderOpen, label: "Cases" },
  { href: "/watchlists", icon: Eye, label: "Watchlists" },
  { href: "/bulk", icon: FileSearch, label: "Bulk Lookup" },
  { href: "/feeds", icon: BookOpen, label: "Feed Status" },
  { href: "/alerts", icon: Bell, label: "Alerts" },
];

import { useSession, signOut } from "next-auth/react";
import { UserCircle, LogOut } from "lucide-react";

export default function Sidebar() {
  const path = usePathname();
  const { data: session } = useSession();
  const [unread, setUnread] = useState(0);
  const [totalIOCs, setTotalIOCs] = useState<number | null>(null);

  useEffect(() => {
    const fetchBadge = () =>
      fetch("/api/alerts/count")
        .then(r => r.json())
        .then(d => setUnread(d.unread ?? 0))
        .catch(() => {});

    const fetchStats = () =>
      fetch("/api/dashboard")
        .then(r => r.json())
        .then(d => setTotalIOCs(d.total ?? 0))
        .catch(() => {});

    fetchBadge();
    fetchStats();
    const interval = setInterval(fetchBadge, 30_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside className="flex h-full w-56 flex-col border-r border-slate-200 bg-white shadow-sm">
      {/* Logo */}
      <Link href="/" className="flex h-14 items-center border-b border-slate-100 px-5 hover:bg-slate-50 transition-colors">
        <img
          src="https://www.apeasternpower.com/resources/images/apepdcl_old1-n.png"
          alt="AP Eastern Power"
          className="h-11 w-auto object-contain"
        />
      </Link>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">Platform</div>
        <ul className="space-y-0.5">
          {NAV.map(({ href, icon: Icon, label }) => {
            const active = path === href || (href !== "/" && path.startsWith(href));
            const isAlerts = href === "/alerts";
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={clsx(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                    active ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <Icon size={16} className={active ? "text-blue-600" : "text-slate-400"} />
                  {label}
                  {isAlerts && unread > 0 && (
                    <span className="ml-auto flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white leading-none">
                      {unread > 99 ? "99+" : unread}
                    </span>
                  )}
                  {active && !isAlerts && <ChevronRight size={12} className="ml-auto text-blue-400" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom */}
      <div className="border-t border-slate-100 p-3 flex flex-col gap-1">
        <Link href="/settings" className={clsx(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          path === "/settings" ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
        )}>
          <Settings size={16} className="text-slate-400" />
          Settings
        </Link>
        <div className="mt-1 rounded-lg bg-slate-50 border border-slate-100 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Database size={11} className="text-slate-400" />
            IOC Database
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {totalIOCs === null ? "—" : totalIOCs.toLocaleString()}
          </div>
        </div>

        {/* User Profile */}
        {session?.user && (
          <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-100 bg-white p-2 shadow-sm">
            <div className="flex items-center gap-2 overflow-hidden">
              <UserCircle size={28} className="text-slate-400 flex-shrink-0" />
              <div className="truncate">
                <div className="truncate text-xs font-bold text-slate-900">{session.user.name || "Analyst"}</div>
                <div className="truncate text-[10px] text-slate-500">{session.user.email}</div>
              </div>
            </div>
            <button 
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex-shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 transition-colors"
              title="Sign Out"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
