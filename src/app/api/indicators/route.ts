import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/indicators — recent lookups from DB
export async function GET(req: NextRequest) {
  const limit = parseInt(req.nextUrl.searchParams.get("limit") || "50", 10);
  const type = req.nextUrl.searchParams.get("type");
  const verdict = req.nextUrl.searchParams.get("verdict");

  try {
    const items = await prisma.indicator.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(verdict ? { verdict } : {}),
      },
      orderBy: { cachedAt: "desc" },
      take: Math.min(limit, 500),
      include: { tags: { include: { tag: true } } },
    });
    return NextResponse.json({ items, total: items.length });
  } catch {
    return NextResponse.json({ items: [], total: 0, error: "Database unavailable." });
  }
}
