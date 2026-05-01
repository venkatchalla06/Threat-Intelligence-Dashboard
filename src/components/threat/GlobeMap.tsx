"use client";
import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Loader2, Activity, ShieldAlert, Crosshair, Zap, Target, TrendingUp, AlertTriangle, Minimize2, Maximize2 } from "lucide-react";

const Globe = dynamic(() => import('react-globe.gl'), { 
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[600px] items-center justify-center bg-slate-950 text-slate-400">
      <Loader2 className="w-8 h-8 animate-spin" />
    </div>
  )
});

interface AttackEvent {
  id: string;
  time: string;
  origin: string;
  target: string;
  type: string;
  severity: 'high' | 'medium' | 'low';
}

export default function GlobeMap() {
  const globeRef = useRef<any>();
  const [data, setData] = useState<any>({ points: [], arcs: [], stats: { total24h: 0, countries: [], types: [] } });
  const [loading, setLoading] = useState(true);
  const [attacks, setAttacks] = useState<AttackEvent[]>([]);
  const [isFeedMinimized, setIsFeedMinimized] = useState(false);
  const [isSourcesMinimized, setIsSourcesMinimized] = useState(false);
  const [isCategoriesMinimized, setIsCategoriesMinimized] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/map");
        const json = await res.json();
        setData(json);
        setLoading(false);
      } catch (e) {
        console.error("Failed to fetch map data", e);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const addAttack = () => {
      if (!data.arcs.length) return;
      const arc = data.arcs[Math.floor(Math.random() * data.arcs.length)];
      
      const newAttack: AttackEvent = {
        id: Math.random().toString(36).substr(2, 9),
        time: new Date().toLocaleTimeString(),
        origin: arc.origin,
        target: arc.target,
        type: arc.type,
        severity: ['high', 'medium', 'low'][Math.floor(Math.random() * 3)] as any
      };

      setAttacks(prev => [newAttack, ...prev].slice(0, 15));
    };

    const timer = setInterval(addAttack, 2000);
    return () => clearInterval(timer);
  }, [data]);

  return (
    <div className="relative flex flex-col h-screen max-h-[850px] bg-slate-950 overflow-hidden font-sans">
      {/* Background Effect */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-slate-950 to-slate-950 pointer-events-none" />
      
      {/* Top Bar Stats */}
      <div className="absolute top-28 left-6 right-6 z-20 flex flex-wrap gap-4 items-center justify-between pointer-events-none">
        <div className="flex gap-6 pointer-events-auto">
          <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-4 rounded-2xl shadow-2xl">
            <div className="flex items-center gap-2 text-blue-400 mb-1">
              <Zap size={14} className="fill-current" />
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">Total Attacks (24h)</span>
            </div>
            <div className="text-3xl font-black text-white tracking-tighter">
              {data?.stats?.total24h?.toLocaleString() ?? "0"}
            </div>
          </div>
          <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-4 rounded-2xl shadow-2xl">
            <div className="flex items-center gap-2 text-emerald-400 mb-1">
              <Activity size={14} />
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">Active Nodes</span>
            </div>
            <div className="text-3xl font-black text-white tracking-tighter">
              {data?.stats?.activeSensors ?? "0"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 px-4 py-2 rounded-full backdrop-blur-md pointer-events-auto">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
          <span className="text-xs font-black text-red-400 uppercase tracking-widest">Global Threat Alert: High Intensity</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex flex-1 relative">
        {/* Left Side: Stats Overlay */}
        <div className="absolute left-6 top-40 bottom-6 z-20 w-72 flex flex-col gap-4 pointer-events-none">
          {/* Top Sources */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-5 rounded-2xl shadow-2xl pointer-events-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <TrendingUp size={12} /> Top Attack Sources
              </h4>
              <button
                type="button"
                onClick={() => setIsSourcesMinimized((prev) => !prev)}
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                title={isSourcesMinimized ? "Expand Top Attack Sources" : "Minimize Top Attack Sources"}
              >
                {isSourcesMinimized ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
              </button>
            </div>
            {!isSourcesMinimized && (
              <div className="space-y-3">
                {(data?.stats?.countries || []).map((c: any, i: number) => (
                  <Link href={`/hunt?q=${encodeURIComponent(c.name)}`} key={i} className="flex flex-col gap-1.5 group/link cursor-pointer">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-200 font-bold group-hover/link:text-blue-400 transition-colors">{c.name}</span>
                      <span className="text-blue-400 font-mono">{c.count}</span>
                    </div>
                    <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full group-hover/link:bg-blue-400 transition-colors" style={{ width: `${Math.min(c.count, 100)}%` }} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Top Types */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 p-5 rounded-2xl shadow-2xl pointer-events-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <AlertTriangle size={12} /> Threat Categories
              </h4>
              <button
                type="button"
                onClick={() => setIsCategoriesMinimized((prev) => !prev)}
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                title={isCategoriesMinimized ? "Expand Threat Categories" : "Minimize Threat Categories"}
              >
                {isCategoriesMinimized ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
              </button>
            </div>
            {!isCategoriesMinimized && (
              <div className="space-y-3">
                {(data?.stats?.types || []).map((t: any, i: number) => (
                  <Link href={`/hunt?q=${encodeURIComponent(t.name)}`} key={i} className="flex items-center justify-between text-[11px] p-2 rounded-lg bg-slate-950/40 border border-slate-800/50 hover:border-blue-500/50 hover:bg-slate-900/60 transition-colors group/link cursor-pointer">
                    <span className="text-slate-300 font-medium group-hover/link:text-blue-400 transition-colors">{t.name}</span>
                    <span className="text-red-400 font-mono font-bold">{t.count}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center: Globe */}
        <div className="flex-1 cursor-grab active:cursor-grabbing">
          <Globe
            ref={globeRef}
            globeImageUrl="//unpkg.com/three-globe/example/img/earth-dark.jpg"
            bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
            backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
            arcsData={data.arcs}
            arcColor="color"
            arcDashLength={0.5}
            arcDashGap={2}
            arcDashAnimateTime={1200}
            arcStroke={0.7}
            arcCurveResolution={128}
            pointsData={data?.points || []}
            pointColor="color"
            pointRadius={0.6}
            pointAltitude={0.02}
            pointLabel="label"
            atmosphereColor="#1d4ed8"
            atmosphereAltitude={0.2}
          />
        </div>

        {/* Right Side: Live Log */}
        <div className="absolute right-6 top-32 bottom-6 z-20 w-80 flex flex-col pointer-events-none">
          <div className="flex-1 bg-slate-900/60 backdrop-blur-2xl border border-white/5 rounded-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col pointer-events-auto">
            <div className="p-6 border-b border-white/5 bg-white/5 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xs font-black text-white uppercase tracking-[0.2em]">
                <Activity size={14} className="text-red-500" /> Forensic Feed
              </h3>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <div className="w-1 h-1 rounded-full bg-red-500 animate-ping" />
                  <span className="text-[9px] font-mono text-slate-400 font-bold uppercase tracking-widest">Live</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFeedMinimized((prev) => !prev)}
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                  title={isFeedMinimized ? "Expand Forensic Feed" : "Minimize Forensic Feed"}
                >
                  {isFeedMinimized ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
                </button>
              </div>
            </div>
            {!isFeedMinimized && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                {attacks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full opacity-30">
                    <Loader2 className="w-8 h-8 animate-spin mb-3" />
                    <span className="text-[10px] font-bold tracking-[0.3em]">SYNCHRONIZING</span>
                  </div>
                ) : (
                  attacks.map((attack) => (
                    <Link href={`/hunt?q=${encodeURIComponent(attack.origin)}`} key={attack.id} className="block p-4 rounded-2xl bg-white/[0.03] border border-white/5 transition-all hover:bg-white/[0.05] hover:border-blue-500/30 group animate-in slide-in-from-right duration-300 cursor-pointer">
                      <div className="flex justify-between items-center mb-2.5">
                        <span className="text-[9px] font-mono font-bold text-slate-500">{attack.time}</span>
                        <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                          attack.severity === 'high' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 
                          attack.severity === 'medium' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20' : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'
                        }`}>
                          {attack.severity}
                        </div>
                      </div>
                      <div className="text-[12px] text-white font-black mb-1.5 group-hover:text-blue-400 transition-colors uppercase tracking-tight leading-tight">{attack.type}</div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold">
                        <span className="truncate group-hover:text-slate-300 transition-colors">{attack.origin}</span>
                        <Zap size={8} className="text-slate-600 flex-shrink-0" />
                        <span className="truncate text-blue-400 group-hover:text-blue-300 transition-colors">{attack.target}</span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Bottom Legend Overlay */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex gap-10 px-10 py-4 bg-slate-900/80 backdrop-blur-3xl border border-white/10 rounded-full shadow-[0_32px_64px_rgba(0,0,0,0.8)] pointer-events-auto">
        <div className="flex items-center gap-3 group cursor-default">
          <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
          <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] opacity-70 group-hover:opacity-100 transition-opacity">Origin Nodes</span>
        </div>
        <div className="flex items-center gap-3 group cursor-default">
          <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.8)]" />
          <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] opacity-70 group-hover:opacity-100 transition-opacity">Targets</span>
        </div>
        <div className="w-px h-5 bg-white/10" />
        <div className="flex items-center gap-3">
          <div className="flex gap-1 items-center">
            {[1, 2, 3].map(i => <div key={i} className="w-0.5 h-3 bg-amber-500/40 rounded-full" />)}
          </div>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Global OSINT Telemetry</span>
        </div>
      </div>
    </div>
  );
}
