export type Severity = "critical" | "medium" | "low";

export interface Endpoint {
  country: string;
  countryCode: string;
  lat: number;
  lng: number;
  ip: string;
}

export interface ThreatEvent {
  id: string;
  timestamp: string;
  attackType: string;
  severity: Severity;
  feedSource: string;
  source: Endpoint;
  target: Endpoint;
  ioc: string;
  mitre: string;
  confidence: number;
  campaign: string;
}

export const threatEvents: ThreatEvent[] = [
  {
    id: "evt-001",
    timestamp: "2026-05-01T08:12:00Z",
    attackType: "SSH Brute Force",
    severity: "critical",
    feedSource: "abuseipdb",
    source: { country: "Russia", countryCode: "RU", lat: 55.7558, lng: 37.6173, ip: "185.220.101.45" },
    target: { country: "United States", countryCode: "US", lat: 38.9072, lng: -77.0369, ip: "104.18.22.90" },
    ioc: "185.220.101.45",
    mitre: "T1110",
    confidence: 94,
    campaign: "Midnight Barrage",
  },
  {
    id: "evt-002",
    timestamp: "2026-05-01T08:21:00Z",
    attackType: "Malware C2",
    severity: "critical",
    feedSource: "virustotal",
    source: { country: "China", countryCode: "CN", lat: 39.9042, lng: 116.4074, ip: "123.58.199.17" },
    target: { country: "Germany", countryCode: "DE", lat: 52.52, lng: 13.405, ip: "52.29.143.12" },
    ioc: "hash:9f4a2bb9fa7b5ef0",
    mitre: "T1071.001",
    confidence: 91,
    campaign: "Jade Hydra",
  },
  {
    id: "evt-003",
    timestamp: "2026-05-01T08:33:00Z",
    attackType: "SQL Injection",
    severity: "medium",
    feedSource: "otx",
    source: { country: "Brazil", countryCode: "BR", lat: -15.7939, lng: -47.8828, ip: "200.160.2.3" },
    target: { country: "India", countryCode: "IN", lat: 28.6139, lng: 77.209, ip: "13.232.12.43" },
    ioc: "hxxp://api-shadow-db.net",
    mitre: "T1190",
    confidence: 82,
    campaign: "Silent Query",
  },
  {
    id: "evt-004",
    timestamp: "2026-05-01T08:42:00Z",
    attackType: "DDoS Payload",
    severity: "medium",
    feedSource: "threatfox",
    source: { country: "Iran", countryCode: "IR", lat: 35.6892, lng: 51.389, ip: "5.160.141.33" },
    target: { country: "United Kingdom", countryCode: "GB", lat: 51.5072, lng: -0.1276, ip: "18.130.12.78" },
    ioc: "domain:storm-cdn.live",
    mitre: "T1498",
    confidence: 79,
    campaign: "Storm Front",
  },
  {
    id: "evt-005",
    timestamp: "2026-05-01T08:51:00Z",
    attackType: "XSS Attempt",
    severity: "low",
    feedSource: "openphish",
    source: { country: "Vietnam", countryCode: "VN", lat: 21.0278, lng: 105.8342, ip: "103.145.61.2" },
    target: { country: "Singapore", countryCode: "SG", lat: 1.3521, lng: 103.8198, ip: "13.250.55.44" },
    ioc: "domain:script-edge.xyz",
    mitre: "T1059.007",
    confidence: 68,
    campaign: "Web Needle",
  },
  {
    id: "evt-006",
    timestamp: "2026-05-01T09:04:00Z",
    attackType: "Phishing Infra",
    severity: "low",
    feedSource: "urlhaus",
    source: { country: "Nigeria", countryCode: "NG", lat: 9.082, lng: 8.6753, ip: "102.89.3.11" },
    target: { country: "France", countryCode: "FR", lat: 48.8566, lng: 2.3522, ip: "15.188.97.120" },
    ioc: "domain:mail-secure-check.com",
    mitre: "T1566",
    confidence: 64,
    campaign: "Blue Lure",
  },
];

export interface MapApiResponse {
  threats: ThreatEvent[];
  stats: {
    total24h: number;
    activeSensors: number;
    criticalAlerts: number;
    countries: { name: string; count: number }[];
    types: { name: string; count: number }[];
    feeds?: { name: string; count: number }[];
  };
  hunt?: {
    indicators: {
      value: string;
      type: string;
      verdict: string;
      riskScore: number;
      cachedAt?: string;
      createdAt?: string;
    }[];
    totalIndicators: number;
  };
  integrations?: {
    abuseipdbSitemapUrl: string;
  };
}

export const sourceSummary = [
  { country: "Russia", flag: "RU", count: 491, trend: "up", delta: 13 },
  { country: "Brazil", flag: "BR", count: 412, trend: "up", delta: 9 },
  { country: "China", flag: "CN", count: 388, trend: "down", delta: -4 },
  { country: "Iran", flag: "IR", count: 371, trend: "up", delta: 6 },
  { country: "United States", flag: "US", count: 351, trend: "up", delta: 3 },
] as const;

export const categorySummary = [
  { name: "SSH Brute Force", count: 320, color: "#EF4444" },
  { name: "Malware C2", count: 267, color: "#F97316" },
  { name: "SQL Injection", count: 195, color: "#F59E0B" },
  { name: "DDoS Payload", count: 163, color: "#06B6D4" },
] as const;

export const alertSummary = [
  { id: "al-01", analyst: "A. Menon", sla: "08m", status: "Critical C2 callback detected" },
  { id: "al-02", analyst: "J. Keller", sla: "14m", status: "Privilege escalation pattern observed" },
  { id: "al-03", analyst: "R. Gomez", sla: "26m", status: "High-risk IOC reappearance" },
];

export function isoToFlagEmoji(isoCode: string) {
  return isoCode
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}
