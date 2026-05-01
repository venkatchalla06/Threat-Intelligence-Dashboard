import { NextRequest, NextResponse } from "next/server";
import { enrichIndicator } from "@/lib/enrichment";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/ratelimit";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const { allowed, remaining } = rateLimit(ip, 30, 60_000);
  if (!allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Max 30 requests/minute." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) return NextResponse.json({ error: "Query parameter 'q' is required." }, { status: 400 });
  const refresh = req.nextUrl.searchParams.get("refresh") === "1";

  try {
    const result = await enrichIndicator(q, { refresh });
    persistToDB(q, result).catch(() => {});
    return NextResponse.json(result, {
      headers: {
        "X-Cache": result.fromCache ? "HIT" : "MISS",
        "X-RateLimit-Remaining": String(remaining),
      },
    });
  } catch (e: any) {
    console.error("[/api/search]", e);
    return NextResponse.json({ error: "Enrichment failed. Check server logs." }, { status: 500 });
  }
}

async function persistToDB(indicator: string, result: any) {
  try {
    const dbRecord = await prisma.indicator.upsert({
      where: { value: indicator },
      create: {
        value: indicator,
        type: result.type,
        verdict: result.verdict,
        riskScore: result.riskScore,
        confidence: result.confidence,
        cachedAt: new Date(),
      },
      update: {
        verdict: result.verdict,
        riskScore: result.riskScore,
        confidence: result.confidence,
        cachedAt: new Date(),
      },
    });

    for (const src of result.sources || []) {
      await prisma.sourceReport.upsert({
        where: { indicatorId_source: { indicatorId: dbRecord.id, source: src.source } },
        create: { source: src.source, verdict: src.verdict, confidence: src.confidence, rawJson: src.rawJson, indicatorId: dbRecord.id },
        update: { verdict: src.verdict, confidence: src.confidence, rawJson: src.rawJson, fetchedAt: new Date() },
      });
    }

    if (result.verdict === "malicious" && result.riskScore > 60) {
      const recentAlert = await prisma.alert.findFirst({
        where: {
          description: { contains: indicator },
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      });
      if (!recentAlert) {
        const detectedBy = result.detections?.malicious ?? 0;
        await prisma.alert.create({
          data: {
            title: `${result.riskScore > 80 ? "Critical" : "High"}-Risk ${result.type?.toUpperCase()} Detected`,
            description: `${indicator} flagged malicious (risk score ${result.riskScore}/100) by ${detectedBy} source${detectedBy !== 1 ? "s" : ""}.`,
            severity: result.riskScore > 80 ? "critical" : "high",
            status: "new",
          },
        });
      }
    }
  } catch {
    // DB unavailable — non-fatal, enrichment still works via Redis cache
  }
}
