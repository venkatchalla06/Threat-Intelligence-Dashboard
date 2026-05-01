import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/cases
export async function GET() {
  try {
    const cases = await prisma.case.findMany({
      orderBy: { createdAt: "desc" },
      include: { indicators: { include: { indicator: true } } },
    });
    return NextResponse.json(cases);
  } catch {
    return NextResponse.json([]);
  }
}

// POST /api/cases
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const item = await prisma.case.create({
      data: {
        title: body.title,
        summary: body.summary || "",
        severity: body.severity || "medium",
        tags: body.tags || [],
        userId: body.userId || "00000000-0000-0000-0000-000000000001",
      },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
