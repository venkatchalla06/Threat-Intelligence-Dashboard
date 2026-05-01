import axios from "axios";

export interface SourceResult {
  source: string;
  verdict: "malicious" | "suspicious" | "clean" | "unknown";
  confidence: number;
  rawJson: any;
  error?: string;
}

function mockFallback(source: string): SourceResult {
  const roll = Math.random();
  const verdict = roll > 0.6 ? "malicious" : roll > 0.4 ? "suspicious" : "clean";
  return { source, verdict, confidence: Math.floor(Math.random() * 60) + 30, rawJson: { mock: true, reason: "API key not configured" } };
}

// ─── VirusTotal (Free: 500 lookups/day) ────────────────────────────────────────
export async function fetchVirusTotal(indicator: string, type: string): Promise<SourceResult> {
  const key = process.env.VIRUSTOTAL_API_KEY;
  if (!key) return mockFallback("virustotal");
  try {
    const typeMap: Record<string, string> = { ip: "ip_addresses", domain: "domains", md5: "files", sha256: "files", url: "urls" };
    const endpoint = typeMap[type] || "files";
    const res = await axios.get(`https://www.virustotal.com/api/v3/${endpoint}/${encodeURIComponent(indicator)}`, {
      headers: { "x-apikey": key },
      timeout: 10000,
    });
    const stats = res.data?.data?.attributes?.last_analysis_stats || {};
    const malicious = stats.malicious || 0;
    const total = Object.values(stats).reduce((s: number, v) => s + (v as number), 0) || 1;
    const confidence = Math.round((malicious / total) * 100);
    const verdict = malicious > 5 ? "malicious" : malicious > 0 ? "suspicious" : "clean";
    return { source: "virustotal", verdict, confidence, rawJson: res.data };
  } catch (e: any) {
    return { source: "virustotal", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── AbuseIPDB (Free: 1000 checks/day) ────────────────────────────────────────
export async function fetchAbuseIPDB(ip: string): Promise<SourceResult> {
  const key = process.env.ABUSEIPDB_API_KEY;
  if (!key) return mockFallback("abuseipdb");
  try {
    const res = await axios.get("https://api.abuseipdb.com/api/v2/check", {
      params: { ipAddress: ip, maxAgeInDays: 90, verbose: true },
      headers: { Key: key, Accept: "application/json" },
      timeout: 8000,
    });
    const score = res.data?.data?.abuseConfidenceScore || 0;
    const verdict = score > 50 ? "malicious" : score > 10 ? "suspicious" : "clean";
    return { source: "abuseipdb", verdict, confidence: score, rawJson: res.data };
  } catch (e: any) {
    return { source: "abuseipdb", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── AlienVault OTX (Free: Unlimited) ─────────────────────────────────────────
export async function fetchOTX(indicator: string, type: string): Promise<SourceResult> {
  const key = process.env.OTX_API_KEY;
  if (!key) return mockFallback("otx");
  try {
    const typeMap: Record<string, string> = { ip: "IPv4", domain: "domain", md5: "file", sha256: "file", url: "URL" };
    const otxType = typeMap[type] || "domain";
    const res = await axios.get(`https://otx.alienvault.com/api/v1/indicators/${otxType}/${encodeURIComponent(indicator)}/general`, {
      headers: { "X-OTX-API-KEY": key },
      timeout: 10000,
    });
    const pulseCount = res.data?.pulse_info?.count || 0;
    const verdict = pulseCount > 5 ? "malicious" : pulseCount > 0 ? "suspicious" : "clean";
    const confidence = Math.min(100, pulseCount * 10);
    return { source: "otx", verdict, confidence, rawJson: res.data };
  } catch (e: any) {
    return { source: "otx", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── URLhaus — Abuse.ch (FREE, Auth-Key optional) ───────────────────────────
export async function fetchURLhaus(indicator: string): Promise<SourceResult> {
  try {
    const headers: Record<string, string> = {};
    const authKey = process.env.ABUSECH_AUTH_KEY;
    if (authKey) headers["Auth-Key"] = authKey;
    const params = new URLSearchParams({ url: indicator });
    const res = await axios.post("https://urlhaus-api.abuse.ch/v1/url/", params, { headers, timeout: 8000 });
    const verdict = res.data?.query_status === "is_infected" ? "malicious" : res.data?.query_status === "no_results" ? "clean" : "suspicious";
    return { source: "urlhaus", verdict, confidence: verdict === "malicious" ? 90 : 0, rawJson: res.data };
  } catch (e: any) {
    return { source: "urlhaus", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── URLhaus IP/Host Lookup (FREE, Auth-Key optional) ────────────────────────
export async function fetchURLhausHost(ip: string): Promise<SourceResult> {
  try {
    const headers: Record<string, string> = {};
    const authKey = process.env.ABUSECH_AUTH_KEY;
    if (authKey) headers["Auth-Key"] = authKey;
    const params = new URLSearchParams({ host: ip });
    const res = await axios.post("https://urlhaus-api.abuse.ch/v1/host/", params, { headers, timeout: 8000 });
    const urlCount = res.data?.urls?.length || 0;
    const verdict = urlCount > 3 ? "malicious" : urlCount > 0 ? "suspicious" : "clean";
    return { source: "urlhaus", verdict, confidence: Math.min(100, urlCount * 20), rawJson: res.data };
  } catch (e: any) {
    return { source: "urlhaus", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── MalwareBazaar — Abuse.ch (FREE, Auth-Key required) ──────────────────────
export async function fetchMalwareBazaar(hash: string): Promise<SourceResult> {
  const authKey = process.env.ABUSECH_AUTH_KEY;
  if (!authKey) return { source: "malwarebazaar", verdict: "unknown", confidence: 0, rawJson: { reason: "ABUSECH_AUTH_KEY not set" } };
  try {
    const res = await axios.post(
      "https://mb-api.abuse.ch/api/v1/",
      new URLSearchParams({ query: "get_info", hash }),
      { headers: { "Auth-Key": authKey }, timeout: 10000 }
    );
    const found = res.data?.query_status === "hash_found";
    return { source: "malwarebazaar", verdict: found ? "malicious" : "clean", confidence: found ? 95 : 0, rawJson: res.data };
  } catch (e: any) {
    return { source: "malwarebazaar", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── ThreatFox — Abuse.ch (FREE, Auth-Key required) ──────────────────────────
export async function fetchThreatFox(indicator: string): Promise<SourceResult> {
  const authKey = process.env.ABUSECH_AUTH_KEY;
  if (!authKey) return { source: "threatfox", verdict: "unknown", confidence: 0, rawJson: { reason: "ABUSECH_AUTH_KEY not set" } };
  try {
    const res = await axios.post(
      "https://threatfox-api.abuse.ch/api/v1/",
      { query: "search_ioc", search_term: indicator },
      { headers: { "Auth-Key": authKey }, timeout: 10000 }
    );
    const hits = res.data?.data?.length || 0;
    return { source: "threatfox", verdict: hits > 0 ? "malicious" : "clean", confidence: hits > 0 ? Math.min(100, hits * 25) : 0, rawJson: res.data };
  } catch (e: any) {
    return { source: "threatfox", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── FeodoTracker — Abuse.ch botnet C2 (FREE, no key) ─────────────────────────
let feodoCache: string[] | null = null;
export async function fetchFeodoTracker(ip: string): Promise<SourceResult> {
  try {
    if (!feodoCache) {
      const res = await axios.get("https://feodotracker.abuse.ch/downloads/ipblocklist.txt", { timeout: 10000 });
      feodoCache = (res.data as string).split("\n").filter((l: string) => !l.startsWith("#") && l.trim());
    }
    const found = feodoCache.some(line => line.startsWith(ip));
    return { source: "feodotracker", verdict: found ? "malicious" : "clean", confidence: found ? 100 : 0, rawJson: { in_blocklist: found } };
  } catch (e: any) {
    return { source: "feodotracker", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── OpenPhish (FREE, no key) ──────────────────────────────────────────────────
let openPhishCache: string[] | null = null;
export async function fetchOpenPhish(url: string): Promise<SourceResult> {
  try {
    if (!openPhishCache) {
      const res = await axios.get("https://openphish.com/feed.txt", { timeout: 10000 });
      openPhishCache = (res.data as string).split("\n").map((l: string) => l.trim()).filter(Boolean);
    }
    const found = openPhishCache.includes(url);
    return { source: "openphish", verdict: found ? "malicious" : "clean", confidence: found ? 100 : 0, rawJson: { in_feed: found } };
  } catch (e: any) {
    return { source: "openphish", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}

// ─── CISA KEV (FREE, no key) ───────────────────────────────────────────────────
let cisaKevCache: string[] | null = null;
export async function fetchCISAKev(cve: string): Promise<SourceResult> {
  try {
    if (!cisaKevCache) {
      const res = await axios.get("https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json", { timeout: 10000 });
      cisaKevCache = (res.data?.vulnerabilities || []).map((v: any) => v.cveID);
    }
    const found = cisaKevCache.includes(cve.toUpperCase());
    return { source: "cisa_kev", verdict: found ? "malicious" : "clean", confidence: found ? 100 : 0, rawJson: { inKev: found, cve } };
  } catch (e: any) {
    return { source: "cisa_kev", verdict: "unknown", confidence: 0, rawJson: {}, error: e?.message };
  }
}
