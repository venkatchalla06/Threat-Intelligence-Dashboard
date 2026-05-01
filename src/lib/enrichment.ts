import {
  fetchVirusTotal, fetchAbuseIPDB, fetchOTX,
  fetchURLhaus, fetchURLhausHost, fetchMalwareBazaar,
  fetchThreatFox, fetchFeodoTracker, fetchOpenPhish, fetchCISAKev,
  SourceResult
} from "./integrations";
import { getCache, setCache, deleteCache } from "./redis";

export type IndicatorType = "ip" | "domain" | "url" | "md5" | "sha256" | "cve" | "email";

export function detectType(q: string): IndicatorType {
  const s = q.trim();
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) return "ip";
  if (/^[a-f0-9]{32}$/i.test(s)) return "md5";
  if (/^[a-f0-9]{64}$/i.test(s)) return "sha256";
  if (/^cve-\d{4}-\d+$/i.test(s)) return "cve";
  if (/^https?:\/\//i.test(s)) return "url";
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "email";
  return "domain";
}

export interface EnrichmentResult {
  indicator: string;
  type: IndicatorType;
  verdict: "malicious" | "suspicious" | "clean" | "unknown";
  riskScore: number;
  confidence: number;
  sources: SourceResult[];
  fromCache: boolean;
  first_seen?: string | number;
  last_seen?: string | number;
  threat_actor?: string;
  malware_family?: string;
  geoip?: any;
  whois?: any;
  mitre_techniques?: string[];
  passive_dns?: any[];
  tags?: string[];
  detections?: { malicious: number; suspicious: number; clean: number; total: number };
}

// Weighted scoring — sources with more data carry more weight
const SOURCE_WEIGHTS: Record<string, number> = {
  virustotal:    0.35,
  abuseipdb:    0.20,
  otx:          0.15,
  threatfox:    0.10,
  malwarebazaar: 0.08,
  urlhaus:       0.05,
  feodotracker:  0.04,
  openphish:     0.02,
  cisa_kev:      0.01,
};

function computeVerdict(sources: SourceResult[]): {
  verdict: EnrichmentResult["verdict"];
  riskScore: number;
  confidence: number;
} {
  let weightedScore = 0;
  let totalWeight = 0;
  for (const s of sources) {
    const w = SOURCE_WEIGHTS[s.source] || 0.02;
    const verdictScore = s.verdict === "malicious" ? 100 : s.verdict === "suspicious" ? 50 : 0;
    weightedScore += verdictScore * w * (s.confidence / 100);
    totalWeight += w;
  }
  const riskScore = Math.round(totalWeight > 0 ? weightedScore / totalWeight : 0);
  const confidence = Math.round(sources.reduce((a, s) => a + s.confidence, 0) / (sources.length || 1));
  const verdict =
    riskScore > 60 ? "malicious" :
    riskScore > 25 ? "suspicious" :
    riskScore > 0  ? "clean"      : "unknown";
  return { verdict, riskScore, confidence };
}

export async function enrichIndicator(indicator: string, opts?: { refresh?: boolean }): Promise<EnrichmentResult> {
  const type = detectType(indicator);
  const cacheKey = `tip:enrich:v3:${indicator}`;

  if (opts?.refresh) await deleteCache(cacheKey);

  // Check Redis cache first
  const cached = await getCache<EnrichmentResult>(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  // Fan out to all relevant sources in parallel
  let tasks: Promise<SourceResult>[] = [];

  if (type === "ip") {
    tasks = [
      fetchVirusTotal(indicator, type),
      fetchAbuseIPDB(indicator),
      fetchOTX(indicator, type),
      fetchThreatFox(indicator),
      fetchFeodoTracker(indicator),
      fetchURLhausHost(indicator),
    ];
  } else if (type === "domain") {
    tasks = [
      fetchVirusTotal(indicator, type),
      fetchOTX(indicator, type),
      fetchThreatFox(indicator),
      fetchURLhausHost(indicator),
    ];
  } else if (type === "url") {
    tasks = [
      fetchVirusTotal(indicator, type),
      fetchURLhaus(indicator),
      fetchOpenPhish(indicator),
      fetchThreatFox(indicator),
    ];
  } else if (type === "md5" || type === "sha256") {
    tasks = [
      fetchVirusTotal(indicator, type),
      fetchMalwareBazaar(indicator),
      fetchThreatFox(indicator),
      fetchOTX(indicator, type),
    ];
  } else if (type === "cve") {
    tasks = [fetchCISAKev(indicator)];
  } else {
    tasks = [fetchOTX(indicator, type), fetchThreatFox(indicator)];
  }

  const sources = await Promise.all(tasks);
  const { verdict, riskScore, confidence } = computeVerdict(sources);

  // Extract metadata from raw sources
  let first_seen, last_seen, threat_actor, malware_family;
  let geoip: any = null;
  let whois: any = null;
  let mitre_techniques: string[] = [];
  let passive_dns: any[] = [];
  let tags: string[] = [];
  let detections = { malicious: 0, suspicious: 0, clean: 0, total: sources.length };

  for (const s of sources) {
    if (s.verdict === "malicious") detections.malicious++;
    else if (s.verdict === "suspicious") detections.suspicious++;
    else if (s.verdict === "clean") detections.clean++;

    if (s.source === "virustotal" && s.rawJson?.data?.attributes) {
      const attrs = s.rawJson.data.attributes;
      if (attrs.first_submission_date) first_seen = attrs.first_submission_date * 1000;
      if (attrs.last_submission_date) last_seen = attrs.last_submission_date * 1000;
      if (attrs.tags) tags = [...new Set([...tags, ...attrs.tags])];
      if (attrs.whois) whois = { "Raw WHOIS": attrs.whois.substring(0, 150) + "..." };
      if (attrs.as_owner) geoip = { ...geoip, "AS Owner": attrs.as_owner, "ASN": attrs.asn };
    }
    if (s.source === "abuseipdb" && s.rawJson?.data) {
      const data = s.rawJson.data;
      if (data.countryCode || data.isp) {
        geoip = {
          ...geoip,
          Country: data.countryCode,
          ISP: data.isp,
          Domain: data.domain,
          UsageType: data.usageType
        };
      }
      if (data.totalReports) detections.malicious += (data.totalReports > 0 ? 1 : 0);
    }
    if (s.source === "threatfox" && s.rawJson?.data?.[0]) {
      const d = s.rawJson.data[0];
      if (d.threat_type) tags.push(d.threat_type);
      if (d.malware_printable) malware_family = d.malware_printable;
      if (d.first_seen) first_seen = d.first_seen;
    }
    if (s.source === "otx" && s.rawJson?.pulse_info?.pulses) {
      const pulses = s.rawJson.pulse_info.pulses;
      pulses.forEach((p: any) => {
        if (p.tags) tags = [...new Set([...tags, ...p.tags])];
        if (p.malware_families && p.malware_families.length) malware_family = p.malware_families[0];
        if (p.adversary) threat_actor = p.adversary;
        if (p.attack_ids) mitre_techniques = [...new Set([...mitre_techniques, ...p.attack_ids])];
      });
      if (s.rawJson.passive_dns) passive_dns = s.rawJson.passive_dns.slice(0, 15);
    }
    if (s.source === "malwarebazaar" && s.rawJson?.data?.[0]) {
      const d = s.rawJson.data[0];
      if (d.signature) malware_family = d.signature;
      if (d.tags) tags = [...new Set([...tags, ...d.tags])];
      if (d.first_seen) first_seen = d.first_seen;
    }
  }

  const result: EnrichmentResult = { 
    indicator, type, verdict, riskScore, confidence, sources, fromCache: false,
    first_seen, last_seen, threat_actor, malware_family, geoip, whois, mitre_techniques, passive_dns, tags,
    detections
  };

  // Cache in Redis
  await setCache(cacheKey, result);

  return result;
}
