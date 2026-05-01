import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 2) return NextResponse.json([]);
  try {
    const items = await prisma.indicator.findMany({
      where: { value: { contains: q, mode: "insensitive" } },
      select: { value: true, type: true, verdict: true },
      take: 6,
      orderBy: { cachedAt: "desc" },
    });
    return NextResponse.json(items);
  } catch {
    return NextResponse.json([]);
  }
}
