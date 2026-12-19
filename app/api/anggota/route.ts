import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const MAX_SIZE = 4 * 1024 * 1024; // 4 MB
const ALLOWED_EXT = ["jpg", "jpeg", "png", "bmp", "pdf"];
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/bmp", "image/x-ms-bmp", "image/x-bmp", "application/pdf"];

export async function POST(req: NextRequest) {
  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const s = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const email = s("email").toLowerCase();
  const namaLengkap = s("namaLengkap");
  const whatsapp = s("whatsapp").replace(/[\s-]/g, "");
  const file = fd.get("buktiPembayaran");
  const formFile = fd.get("formJumlahProdi");

  const errors: Record<string, string> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Format email tidak valid";
  if (!/^\d{10,13}$/.test(whatsapp)) errors.whatsapp = "Nomor harus berupa angka 10–13 digit (contoh: 081234567890)";
  if (!namaLengkap) errors.namaLengkap = "Nama lengkap wajib diisi";
  else if (namaLengkap.length > 150) errors.namaLengkap = "Maksimal 150 karakter";

  const checkFile = (x: FormDataEntryValue | null, key: string, nama: string) => {
    if (!(x instanceof File) || x.size === 0) {
      errors[key] = `${nama} wajib diunggah`;
      return "";
    }
    const e = (x.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXT.includes(e) || (x.type && !ALLOWED_MIME.includes(x.type))) {
      errors[key] = "Format file harus .jpg, .jpeg, .png, .bmp, atau .pdf";
    } else if (x.size > MAX_SIZE) {
      errors[key] = "Ukuran file maksimal 4 MB";
    }
    return e;
  };
  const ext = checkFile(file, "buktiPembayaran", "Bukti pembayaran");
  const extForm = checkFile(formFile, "formJumlahProdi", "Form jumlah prodi");
  if (Object.keys(errors).length) return NextResponse.json({ error: "Validasi gagal", errors }, { status: 400 });

  const existing = await prisma.anggota.findUnique({ where: { email } });
  if (existing && existing.status !== "REJECTED") {
    return NextResponse.json(
      { error: "Email sudah terdaftar", errors: { email: "Email ini sudah terdaftar sebagai anggota (status: " + existing.status + ")" } },
      { status: 409 },
    );
  }

  try {
    const f = file as File;
    const ff = formFile as File;
    const [blob, blobForm] = await Promise.all([
      put(`bukti-anggota/${Date.now()}.${ext}`, f, {
        access: "public",
        addRandomSuffix: true,
        contentType: f.type || undefined,
      }),
      put(`form-prodi-anggota/${Date.now()}.${extForm}`, ff, {
        access: "public",
        addRandomSuffix: true,
        contentType: ff.type || undefined,
      }),
    ]);
    const anggota = existing
      ? await prisma.anggota.update({
        where: { id: existing.id },
        data: { namaLengkap, whatsapp, buktiPembayaran: blob.url, formJumlahProdi: blobForm.url, status: "PENDING", catatan: null },
      })
      : await prisma.anggota.create({ data: { email, namaLengkap, whatsapp, buktiPembayaran: blob.url, formJumlahProdi: blobForm.url } });
    return NextResponse.json({ anggota }, { status: existing ? 200 : 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan data atau mengunggah file" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const pin = req.headers.get("x-admin-pin");
  if (pin !== (process.env.ADMIN_PIN || "APPIK2026")) {
    return NextResponse.json({ error: "PIN salah" }, { status: 401 });
  }
  const anggota = await prisma.anggota.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ anggota, total: anggota.length });
}
