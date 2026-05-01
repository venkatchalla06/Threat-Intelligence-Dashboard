import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/watchlists
export async function GET() {
  try {
    const items = await prisma.watchlist.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(items);
  } catch {
    return NextResponse.json([]);
  }
}

// POST /api/watchlists
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const item = await prisma.watchlist.create({
      data: {
        name: body.name,
        query: body.query || "",
        type: body.type || "search",
        channel: body.channel || "email",
        frequency: body.frequency || "real-time",
        userId: body.userId || "00000000-0000-0000-0000-000000000001",
      },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// PATCH /api/watchlists — toggle status
export async function PATCH(req: NextRequest) {
  try {
    const { id, status } = await req.json();
    const updated = await prisma.watchlist.update({ where: { id }, data: { status } });
    return NextResponse.json(updated);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// DELETE /api/watchlists
export async function DELETE(req: NextRequest) {
  try {
    const { id } = await req.json();
    await prisma.watchlist.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
