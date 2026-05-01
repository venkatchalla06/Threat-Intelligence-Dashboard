import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ThreatEvent, Severity } from "@/components/threat/dashboard/mockData";

const TARGETS = [
  { name: "United States", code: "US", lat: 38.9072, lng: -77.0369 },
  { name: "United Kingdom", code: "GB", lat: 51.5074, lng: -0.1278 },
  { name: "Japan", code: "JP", lat: 35.6762, lng: 139.6503 },
  { name: "Germany", code: "DE", lat: 50.1109, lng: 8.6821 },
  { name: "Singapore", code: "SG", lat: 1.3521, lng: 103.8198 },
  { name: "Australia", code: "AU", lat: -33.8688, lng: 151.2093 },
  { name: "India", code: "IN", lat: 28.6139, lng: 77.209 },
  { name: "France", code: "FR", lat: 48.8566, lng: 2.3522 },
];

const ORIGINS: Record<string, { lat: number; lng: number; name: string }> = {
  CN: { lat: 35.8617, lng: 104.1954, name: "China" },
  RU: { lat: 55.7558, lng: 37.6173, name: "Russia" },
  US: { lat: 37.0902, lng: -95.7129, name: "United States" },
  BR: { lat: -14.235, lng: -51.9253, name: "Brazil" },
  IN: { lat: 20.5937, lng: 78.9629, name: "India" },
  DE: { lat: 51.1657, lng: 10.4515, name: "Germany" },
  NL: { lat: 52.1326, lng: 5.2913, name: "Netherlands" },
  UA: { lat: 48.3794, lng: 31.1656, name: "Ukraine" },
  KR: { lat: 35.9078, lng: 127.7669, name: "South Korea" },
  JP: { lat: 36.2048, lng: 138.2529, name: "Japan" },
  IR: { lat: 35.6892, lng: 51.389, name: "Iran" },
  VN: { lat: 21.0278, lng: 105.8342, name: "Vietnam" },
};

const ATTACK_TYPES = [
  "SSH Brute Force",
  "SQL Injection",
  "DDoS Payload",
  "XSS Attempt",
  "Malware C2",
  "Port Scan",
  "Phishing Infra",
];

function inferSeverity(verdict?: string, confidence?: number): Severity {
  const conf = confidence ?? 50;
  if (verdict === "malicious" || conf >= 85) return "critical";
  if (verdict === "suspicious" || conf >= 65) return "medium";
  return "low";
}

function inferAttackType(source: string, indicatorType?: string) {
  if (source === "abuseipdb") return "SSH Brute Force";
  if (source === "openphish") return "Phishing Infra";
  if (source === "urlhaus") return "Malware C2";
  if (source === "threatfox") return "Malware C2";
  if (indicatorType === "url") return "XSS Attempt";
  if (indicatorType === "domain") return "Malware C2";
  if (indicatorType === "ip") return "DDoS Payload";
  return ATTACK_TYPES[Math.floor(Math.random() * ATTACK_TYPES.length)];
}

function campaignFromSource(source: string) {
  const names: Record<string, string> = {
    virustotal: "VT Correlation",
    abuseipdb: "AbuseIP Reputation",
    otx: "OTX Pulse Stream",
    urlhaus: "URLhaus Malware",
    malwarebazaar: "MalwareBazaar Hunt",
    threatfox: "ThreatFox Intel",
    feodotracker: "Feodo Botnet Watch",
    openphish: "OpenPhish Alerts",
    cisa_kev: "CISA KEV Tracking",
  };
  return names[source] ?? "Unified Threat Pipeline";
}

function countryFromRaw(raw: any): string | undefined {
  return raw?.data?.countryCode || raw?.country_code || raw?.countryCode || raw?.country;
}

export async function GET() {
  const threats: ThreatEvent[] = [];
  const countryStats: Record<string, number> = {};
  const typeStats: Record<string, number> = {};
  const sourceStats: Record<string, number> = {};
  let huntIndicators: Array<{
    value: string;
    type: string;
    verdict: string;
    riskScore: number;
    cachedAt?: string;
  }> = [];
  let totalIndicators = 0;

  try {
    const reports = await prisma.sourceReport.findMany({
      select: {
        id: true,
        source: true,
        verdict: true,
        confidence: true,
        fetchedAt: true,
        rawJson: true,
        indicator: {
          select: {
            value: true,
            type: true,
          },
        },
      },
      orderBy: { fetchedAt: "desc" },
      take: 350,
    });

    for (const r of reports) {
      const raw = r.rawJson as any;
      const code = countryFromRaw(raw);
      const origin = (code && ORIGINS[code]) || ORIGINS[Object.keys(ORIGINS)[Math.floor(Math.random() * Object.keys(ORIGINS).length)]];
      const target = TARGETS[Math.floor(Math.random() * TARGETS.length)];
      const attackType = inferAttackType(r.source, r.indicator?.type);
      const severity = inferSeverity(r.verdict, r.confidence);
      const confidence = Math.max(40, r.confidence || 55);
      const ioc = r.indicator?.value || raw?.data?.ipAddress || "unknown";
      const sourceIp = raw?.data?.ipAddress || raw?.ip || "unknown";
      const targetIp = `10.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;

      threats.push({
        id: `src-${r.id}`,
        timestamp: r.fetchedAt.toISOString(),
        attackType,
        severity,
        feedSource: r.source,
        source: {
          country: origin.name,
          countryCode: code || "US",
          lat: origin.lat,
          lng: origin.lng,
          ip: sourceIp,
        },
        target: {
          country: target.name,
          countryCode: target.code,
          lat: target.lat,
          lng: target.lng,
          ip: targetIp,
        },
        ioc,
        mitre: raw?.mitre || (severity === "critical" ? "T1071.001" : "T1190"),
        confidence,
        campaign: campaignFromSource(r.source),
      });

      countryStats[origin.name] = (countryStats[origin.name] || 0) + 1;
      typeStats[attackType] = (typeStats[attackType] || 0) + 1;
      sourceStats[r.source] = (sourceStats[r.source] || 0) + 1;
    }
  } catch (error) {
    console.error("Prisma error in map API (likely DB down), falling back to full simulation:", error);
  }

  try {
    const [recentIndicators, indicatorCount] = await Promise.all([
      prisma.indicator.findMany({
        orderBy: { cachedAt: "desc" },
        take: 8,
        select: {
          value: true,
          type: true,
          verdict: true,
          riskScore: true,
          cachedAt: true,
        },
      }),
      prisma.indicator.count(),
    ]);
    huntIndicators = recentIndicators.map((ind) => ({
      value: ind.value,
      type: ind.type,
      verdict: ind.verdict,
      riskScore: ind.riskScore,
      cachedAt: ind.cachedAt?.toISOString(),
    }));
    totalIndicators = indicatorCount;
  } catch {
    // Ignore; simulated fallback below.
  }

  const simCount = Math.max(20, 60 - threats.length);
  for (let i = 0; i < simCount; i++) {
    const codes = Object.keys(ORIGINS);
    const code = codes[Math.floor(Math.random() * codes.length)];
    const origin = ORIGINS[code];
    const target = TARGETS[Math.floor(Math.random() * TARGETS.length)];
    const type = ATTACK_TYPES[Math.floor(Math.random() * ATTACK_TYPES.length)];
    const severity = (["critical", "medium", "low"] as Severity[])[Math.floor(Math.random() * 3)];
    const confidence = severity === "critical" ? 88 : severity === "medium" ? 74 : 61;
    const feedSource = ["abuseipdb", "otx", "virustotal", "threatfox", "urlhaus"][i % 5];

    threats.push({
      id: `sim-${i}`,
      timestamp: new Date(Date.now() - i * 60_000).toISOString(),
      attackType: type,
      severity,
      feedSource,
      source: {
        country: origin.name,
        countryCode: code,
        lat: origin.lat,
        lng: origin.lng,
        ip: `185.${Math.floor(Math.random() * 200)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      },
      target: {
        country: target.name,
        countryCode: target.code,
        lat: target.lat,
        lng: target.lng,
        ip: `104.${Math.floor(Math.random() * 200)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      },
      ioc: `ioc-${i}.${feedSource}.intel`,
      mitre: severity === "critical" ? "T1071.001" : "T1498",
      confidence,
      campaign: campaignFromSource(feedSource),
    });

    countryStats[origin.name] = (countryStats[origin.name] || 0) + 1;
    typeStats[type] = (typeStats[type] || 0) + 1;
    sourceStats[feedSource] = (sourceStats[feedSource] || 0) + 1;
  }

  const sortedThreats = threats.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)).slice(0, 250);
  if (huntIndicators.length === 0) {
    huntIndicators = sortedThreats.slice(0, 8).map((t) => ({
      value: t.ioc,
      type: t.attackType.toLowerCase().includes("sql") ? "url" : t.source.ip.includes(".") ? "ip" : "domain",
      verdict: t.severity === "critical" ? "malicious" : t.severity === "medium" ? "suspicious" : "clean",
      riskScore: t.severity === "critical" ? 90 : t.severity === "medium" ? 70 : 40,
      cachedAt: t.timestamp,
    }));
    totalIndicators = huntIndicators.length;
  }
  const total24h = sortedThreats.length;
  const activeSensors = Object.keys(countryStats).length;
  const criticalAlerts = sortedThreats.filter((t) => t.severity === "critical").length;

  return NextResponse.json({
    threats: sortedThreats,
    stats: {
      total24h,
      activeSensors,
      criticalAlerts,
      countries: Object.entries(countryStats)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      types: Object.entries(typeStats)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      feeds: Object.entries(sourceStats)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
    },
    hunt: {
      indicators: huntIndicators,
      totalIndicators,
    },
    integrations: {
      abuseipdbSitemapUrl: "https://www.abuseipdb.com/sitemap",
    },
  });
}
