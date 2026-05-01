import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function GET() {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [total, malicious, suspicious, todayCount, byType, byVerdict, recentRaw, feedSources, recentIndicators, dailyFeeds] =
      await Promise.all([
        prisma.indicator.count(),
        prisma.indicator.count({ where: { verdict: "malicious" } }),
        prisma.indicator.count({ where: { verdict: "suspicious" } }),
        prisma.indicator.count({ where: { cachedAt: { gte: todayStart } } }),
        prisma.indicator.groupBy({ by: ["type"], _count: { id: true } }),
        prisma.indicator.groupBy({ by: ["verdict"], _count: { id: true } }),
        prisma.indicator.findMany({
          where: { cachedAt: { gte: sevenDaysAgo } },
          select: { cachedAt: true },
        }),
        prisma.sourceReport.findMany({ distinct: ["source"], select: { source: true } }),
        prisma.indicator.findMany({
          orderBy: { cachedAt: "desc" },
          take: 5,
          select: { value: true, type: true, verdict: true, riskScore: true, cachedAt: true },
        }),
        prisma.indicator.findMany({
          orderBy: { cachedAt: "desc" },
          take: 50,
          select: { value: true, type: true, verdict: true, riskScore: true, cachedAt: true },
        }),
      ]);

    const dailyMap: Record<string, number> = {};
    recentRaw.forEach(r => {
      const label = DAY_LABELS[new Date(r.cachedAt).getDay()];
      dailyMap[label] = (dailyMap[label] || 0) + 1;
    });
    const daily = DAY_LABELS.map(d => ({ day: d, count: dailyMap[d] || 0 }));

    return NextResponse.json({
      total,
      malicious,
      suspicious,
      todayCount,
      feedCount: feedSources.length,
      byType: byType.map(r => ({ name: r.type.toUpperCase(), value: r._count.id })),
      byVerdict: byVerdict.map(r => ({ verdict: r.verdict, count: r._count.id })),
      daily,
      recentIndicators,
      dailyFeeds,
    });
  } catch {
    return NextResponse.json({
      total: 0, malicious: 0, suspicious: 0, todayCount: 0, feedCount: 0,
      byType: [], byVerdict: [], daily: [], recentIndicators: [],
    });
  }
}
