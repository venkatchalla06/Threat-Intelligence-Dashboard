import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const FEED_DEFS = [
  { id: "virustotal",    name: "VirusTotal",           type: "API",       tier: "Free (500/day)",  keyEnv: "VIRUSTOTAL_API_KEY" },
  { id: "abuseipdb",    name: "AbuseIPDB",             type: "API",       tier: "Free (1k/day)",   keyEnv: "ABUSEIPDB_API_KEY" },
  { id: "otx",          name: "AlienVault OTX",        type: "API",       tier: "Unlimited",       keyEnv: "OTX_API_KEY" },
  { id: "threatfox",    name: "ThreatFox",             type: "API",       tier: "Unlimited",       keyEnv: "ABUSECH_AUTH_KEY" },
  { id: "malwarebazaar",name: "MalwareBazaar",         type: "API",       tier: "Unlimited",       keyEnv: "ABUSECH_AUTH_KEY" },
  { id: "urlhaus",      name: "URLhaus",               type: "Blocklist", tier: "Unlimited",       keyEnv: null },
  { id: "feodotracker", name: "FeodoTracker",          type: "Blocklist", tier: "Unlimited",       keyEnv: null },
  { id: "openphish",    name: "OpenPhish",             type: "Blocklist", tier: "Unlimited",       keyEnv: null },
  { id: "cisa_kev",     name: "CISA KEV",              type: "Blocklist", tier: "Unlimited",       keyEnv: null },
  { id: "abuseipdb_sitemap", name: "AbuseIPDB Sitemap", type: "Sitemap", tier: "Public", keyEnv: null },
];

export async function GET() {
  try {
    const sourceCounts = await prisma.sourceReport.groupBy({
      by: ["source"],
      _count: { id: true },
    });
    const countMap = Object.fromEntries(sourceCounts.map(s => [s.source, s._count.id]));

    const feeds = FEED_DEFS.map(f => ({
      ...f,
      configured: f.keyEnv ? !!process.env[f.keyEnv] : true,
      totalReports: countMap[f.id] || 0,
      status: (f.keyEnv ? !!process.env[f.keyEnv] : true) ? "operational" : "no_key",
    }));

    return NextResponse.json(feeds);
  } catch {
    return NextResponse.json(
      FEED_DEFS.map(f => ({
        ...f,
        configured: f.keyEnv ? !!process.env[f.keyEnv] : true,
        totalReports: 0,
        status: (f.keyEnv ? !!process.env[f.keyEnv] : true) ? "operational" : "no_key",
      }))
    );
  }
}
