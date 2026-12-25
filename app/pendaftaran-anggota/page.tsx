"use client";
import { useState } from "react";

// ====== Mudah diedit: informasi rekening & kontak ======
const INFO = {
  bank: "BSI (Bank Syariah Indonesia)",
  noRekening: "7400208306",
  atasNama: "APPIK",
  email: "admin@appik-infokom.or.id",
};
const BIAYA = [
  { prodi: "1 - 3 Prodi", biaya: "Rp 200.000,- / tahun" },
  { prodi: "4 - 6 Prodi", biaya: "Rp 350.000,- / tahun" },
  { prodi: "> 6 Prodi", biaya: "Rp 500.000,- / tahun" },
];
const MAX_MB = 4;
const MAX_TOTAL_MB = 4.4; // batas body request serverless (4,5 MB)
const ACCEPT = ".jpg,.jpeg,.png,.bmp,.pdf";
const EXT = ["jpg", "jpeg", "png", "bmp", "pdf"];

type Errors = Record<string, string>;
const INIT = { email: "", whatsapp: "", namaLengkap: "" };

export default function PendaftaranAnggota() {
  const [f, setF] = useState(INIT);
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [formProdi, setFormProdi] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [serverErr, setServerErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [success, setSuccess] = useState<{ nama: string; email: string; whatsapp: string; file: string; formProdi: string } | null>(null);

  const set = (k: keyof typeof INIT, v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: "" }));
  };

  function fileError(x: File | null, nama = "Bukti pembayaran"): string {
    if (!x) return `${nama} wajib diunggah`;
    const ext = (x.name.split(".").pop() || "").toLowerCase();
    if (!EXT.includes(ext)) return "Format file harus .jpg, .jpeg, .png, .bmp, atau .pdf";
    if (x.size > MAX_MB * 1024 * 1024) return `Ukuran file maksimal ${MAX_MB} MB`;
    return "";
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Format email tidak valid";
    if (!/^\d{10,13}$/.test(f.whatsapp.replace(/[\s-]/g, ""))) e.whatsapp = "Nomor harus berupa angka 10–13 digit (contoh: 081234567890)";
    if (!f.namaLengkap.trim()) e.namaLengkap = "Nama lengkap wajib diisi";
    const fe = fileError(file);
    if (fe) e.buktiPembayaran = fe;
    const fp = fileError(formProdi, "Form jumlah prodi");
    if (fp) e.formJumlahProdi = fp;
    if (!fe && !fp && file && formProdi && file.size + formProdi.size > MAX_TOTAL_MB * 1024 * 1024) {
      e.formJumlahProdi = `Total ukuran kedua file maksimal ${MAX_TOTAL_MB} MB (batas pengiriman server)`;
    }
    return e;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setServerErr("");
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.querySelector("[data-error='1']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("email", f.email.trim());
      fd.append("whatsapp", f.whatsapp.trim());
      fd.append("namaLengkap", f.namaLengkap.trim());
      fd.append("formJumlahProdi", formProdi as File);
      fd.append("buktiPembayaran", file as File);
      const res = await fetch("/api/anggota", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        else setServerErr(res.status === 413 ? `Ukuran file maksimal ${MAX_MB} MB` : data.error || "Terjadi kesalahan");
      } else {
        setSuccess({ nama: data.anggota.namaLengkap, email: data.anggota.email, whatsapp: data.anggota.whatsapp, file: (file as File).name, formProdi: (formProdi as File).name });
        setF(INIT);
        setFile(null);
        setFormProdi(null);
        setFileKey((k) => k + 1);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setServerErr("Tidak dapat terhubung ke server");
    } finally {
      setLoading(false);
    }
  }

  async function copyRek() {
    try {
      await navigator.clipboard.writeText(INFO.noRekening);
    } catch {
      const t = document.createElement("textarea");
      t.value = INFO.noRekening;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      document.body.removeChild(t);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const Err = ({ k }: { k: string }) => (errors[k] ? <p data-error="1" className="mt-1 text-xs text-appsi-red">{errors[k]}</p> : null);
  const Req = () => <span className="text-appsi-red"> *</span>;
  const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
    <li className="flex gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-appsi-blue text-sm font-bold text-white">{n}</span>
      <span className="pt-0.5">{children}</span>
    </li>
  );

  return (
    <section className="bg-appsi-soft">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-appsi-red">Keanggotaan</span>
        <h1 className="mt-4 break-words text-3xl font-extrabold leading-tight sm:text-4xl">Pendaftaran Anggota APPIK</h1>
        <div className="mt-3 flex h-1 w-20"><span className="w-1/2 bg-appsi-blue" /><span className="w-1/2 bg-appsi-red" /></div>

        {/* Bagian 1: Informasi */}
        <div className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-appsi-blue text-sm font-bold text-white">1</span>
            <h2 className="text-lg font-extrabold">Informasi &amp; Prosedur Pendaftaran</h2>
          </div>
          <ol className="space-y-3 text-sm text-slate-700">
            <Step n={1}>Lakukan transfer biaya keanggotaan tahunan APPIK ke rekening tujuan di bawah ini.</Step>
            <Step n={2}>Simpan bukti transfer (foto/screenshot atau PDF).</Step>
            <Step n={3}>Isi formulir pada bagian 2 di halaman ini dan unggah bukti transfer.</Step>
            <Step n={4}>Sekretariat APPIK akan memverifikasi pembayaran Anda. Setelah disetujui, Anda akan terdaftar sebagai anggota APPIK.</Step>
          </ol>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border-2 border-appsi-blue bg-blue-50 p-4 text-sm">
              <p className="font-bold text-appsi-blue">Biaya Keanggotaan (per tahun)</p>
              <p className="mt-1 text-xs text-slate-600">Sesuai jumlah Program Studi bidang Informatika dan Komputer.</p>
              <ul className="mt-3 divide-y divide-blue-100 overflow-hidden rounded-md bg-white">
                {BIAYA.map((b) => (
                  <li key={b.prodi} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-slate-600">{b.prodi}</span>
                    <span className="whitespace-nowrap font-bold text-appsi-red">{b.biaya}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border-2 border-appsi-blue bg-blue-50 p-4 text-sm">
              <p className="font-bold text-appsi-blue">Rekening Pembayaran</p>
              <dl className="mt-3 space-y-2">
                <div><dt className="text-xs text-slate-600">Bank</dt><dd className="font-semibold">{INFO.bank}</dd></div>
                <div><dt className="text-xs text-slate-600">Atas Nama</dt><dd className="font-semibold">{INFO.atasNama}</dd></div>
                <div>
                  <dt className="text-xs text-slate-600">No. Rekening</dt>
                  <dd className="break-all text-xl font-extrabold tracking-wide text-appsi-blue">{INFO.noRekening}</dd>
                </div>
              </dl>
              <button type="button" onClick={copyRek} aria-live="polite" className={`mt-3 w-full rounded-lg px-4 py-2 text-sm font-bold text-white transition ${copied ? "bg-green-600" : "bg-appsi-blue hover:opacity-90"}`}>
                {copied ? "Tersalin!" : "Salin No. Rekening"}
              </button>
            </div>
          </div>

          <p className="rounded-lg bg-red-50 p-3 text-sm text-slate-700">
            <b className="text-appsi-red">Bantuan Sekretariat:</b> hubungi{" "}
            <a href={`mailto:${INFO.email}`} className="font-semibold text-appsi-blue underline">{INFO.email}</a>
          </p>
        </div>

        {/* Bagian 2: Form */}
        <form onSubmit={submit} noValidate className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-appsi-blue text-sm font-bold text-white">2</span>
            <h2 className="text-lg font-extrabold">Form Pendaftaran Anggota</h2>
          </div>

          <div>
            <label className="label" htmlFor="email">Email Aktif<Req /></label>
            <input id="email" type="email" className="input" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="nama@kampus.ac.id" />
            <Err k="email" />
          </div>
          <div>
            <label className="label" htmlFor="wa">Nomor Handphone / WhatsApp<Req /></label>
            <input id="wa" type="tel" inputMode="numeric" maxLength={13} className="input" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value.replace(/\D/g, ""))} placeholder="Contoh: 081234567890" />
            <Err k="whatsapp" />
          </div>
          <div>
            <label className="label" htmlFor="nama">Nama Lengkap (Tanpa Gelar)<Req /></label>
            <input id="nama" type="text" className="input" value={f.namaLengkap} onChange={(e) => set("namaLengkap", e.target.value)} placeholder="Contoh: Budi Santoso" />
            <Err k="namaLengkap" />
          </div>
          <div>
            <label className="label" htmlFor="formprodi">Upload Form Jumlah Prodi (Tanda Tangan Pimpinan)<Req /></label>
            <p className="mb-2 text-xs text-slate-500">Format: .jpg, .jpeg, .png, .bmp, .pdf. Maksimal {MAX_MB} MB.</p>
            {/* TODO: Setelah file template tersedia di public/templates/ (mis. public/templates/surat-keterangan-jumlah-prodi.docx),
                ganti tombol disabled di bawah ini menjadi:
                <a href="/templates/surat-keterangan-jumlah-prodi.docx" download className="inline-flex items-center gap-2 rounded-lg border border-appsi-blue/40 bg-blue-50/60 px-3 py-1.5 text-xs font-semibold text-appsi-blue transition hover:bg-blue-50">...</a> */}
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500 opacity-80"
              >
                <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M10 2.5a.75.75 0 0 1 .75.75v7.69l2.22-2.22a.75.75 0 1 1 1.06 1.06l-3.5 3.5a.75.75 0 0 1-1.06 0l-3.5-3.5a.75.75 0 1 1 1.06-1.06l2.22 2.22V3.25A.75.75 0 0 1 10 2.5ZM3.75 14a.75.75 0 0 1 .75.75v1a.75.75 0 0 0 .75.75h9.5a.75.75 0 0 0 .75-.75v-1a.75.75 0 0 1 1.5 0v1A2.25 2.25 0 0 1 14.75 18h-9.5A2.25 2.25 0 0 1 3 15.75v-1a.75.75 0 0 1 .75-.75Z" />
                </svg>
                <span>Download Template &ldquo;Surat Keterangan Jumlah Prodi&rdquo;</span>
              </button>
              <span className="text-xs italic text-slate-500">Template segera tersedia</span>
            </div>
            <input
              key={`fp-${fileKey}`}
              id="formprodi"
              type="file"
              accept={ACCEPT}
              className="input file:mr-3 file:rounded-md file:border-0 file:bg-appsi-blue file:px-3 file:py-1 file:text-sm file:font-semibold file:text-white"
              onChange={(e) => {
                const x = e.target.files?.[0] ?? null;
                setFormProdi(x);
                setErrors((p) => ({ ...p, formJumlahProdi: x ? fileError(x, "Form jumlah prodi") : "" }));
              }}
            />
            {formProdi && <p className="mt-1 break-all text-xs text-slate-600">File dipilih: {formProdi.name} ({(formProdi.size / 1024 / 1024).toFixed(2)} MB)</p>}
            <Err k="formJumlahProdi" />
          </div>
          <div>
            <label className="label" htmlFor="bukti">Upload Bukti Pembayaran<Req /></label>
            <p className="mb-1.5 text-xs text-slate-500">Format: .jpg, .jpeg, .png, .bmp, .pdf. Maksimal {MAX_MB} MB.</p>
            <input
              key={fileKey}
              id="bukti"
              type="file"
              accept={ACCEPT}
              className="input file:mr-3 file:rounded-md file:border-0 file:bg-appsi-blue file:px-3 file:py-1 file:text-sm file:font-semibold file:text-white"
              onChange={(e) => {
                const x = e.target.files?.[0] ?? null;
                setFile(x);
                setErrors((p) => ({ ...p, buktiPembayaran: x ? fileError(x) : "" }));
              }}
            />
            {file && <p className="mt-1 break-all text-xs text-slate-600">File dipilih: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</p>}
            <Err k="buktiPembayaran" />
          </div>

          {serverErr && <p className="rounded-lg bg-red-50 p-3 text-sm text-appsi-red">{serverErr}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? "Mengirim..." : "Kirim Pendaftaran"}</button>
        </form>
      </div>

      {success && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">&#10003;</div>
            <h2 className="mt-4 text-2xl font-extrabold">Pendaftaran Terkirim!</h2>
            <p className="mt-2 text-slate-600">Terima kasih, {success.nama}. Pendaftaran Anda sedang menunggu verifikasi sekretariat.</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg bg-blue-50 p-4 text-left text-sm">
              <dt className="text-slate-600">Nama</dt><dd className="break-words font-semibold">{success.nama}</dd>
              <dt className="text-slate-600">Email</dt><dd className="break-all font-semibold">{success.email}</dd>
              <dt className="text-slate-600">WhatsApp</dt><dd className="font-semibold">{success.whatsapp}</dd>
              <dt className="text-slate-600">Form Prodi</dt><dd className="break-all font-semibold">{success.formProdi}</dd>
              <dt className="text-slate-600">Bukti</dt><dd className="break-all font-semibold">{success.file}</dd>
              <dt className="text-slate-600">Status</dt><dd className="font-bold text-appsi-red">Menunggu Verifikasi</dd>
            </dl>
            <p className="mt-4 text-sm text-slate-600">Bantuan: {INFO.email}</p>
            <button onClick={() => setSuccess(null)} className="btn-primary mt-6 w-full">Tutup</button>
          </div>
        </div>
      )}
    </section>
  );
}
