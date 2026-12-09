import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  if (req.headers.get("x-admin-pin") !== (process.env.ADMIN_PIN || "APPSI2026")) {
    return NextResponse.json({ error: "PIN salah" }, { status: 401 });
  }
  const id = Number(params.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  let b: { status?: string; catatan?: string };
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  if (b.status !== "APPROVED" && b.status !== "REJECTED") {
    return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
  }
  const catatan = typeof b.catatan === "string" && b.catatan.trim() ? b.catatan.trim().slice(0, 1000) : null;

  const cur = await prisma.anggota.findUnique({ where: { id } });
  if (!cur) return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });

  try {
    const noAnggota =
      b.status === "APPROVED" ? cur.noAnggota ?? `APPSI-M-${String(cur.id).padStart(4, "0")}` : cur.noAnggota;
    const anggota = await prisma.anggota.update({
      where: { id },
      data: { status: b.status, catatan, noAnggota },
    });
    return NextResponse.json({ anggota });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 });
  }
}
