"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import AdminTabs from "@/components/AdminTabs";

type Status = "PENDING" | "APPROVED" | "REJECTED";
type Anggota = {
  id: number; noAnggota: string | null; email: string; whatsapp: string; namaLengkap: string;
  buktiPembayaran: string; formJumlahProdi: string | null; status: Status; catatan: string | null; createdAt: string;
};

const BADGE: Record<Status, string> = {
  PENDING: "bg-yellow-50 text-yellow-700",
  APPROVED: "bg-green-50 text-green-700",
  REJECTED: "bg-red-50 text-appsi-red",
};
const isPdf = (u: string) => u.split("?")[0].toLowerCase().endsWith(".pdf");

export default function AdminAnggota() {
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [err, setErr] = useState("");
  const [data, setData] = useState<Anggota[]>([]);
  const [q, setQ] = useState("");
  const [bukti, setBukti] = useState<{ judul: string; nama: string; url: string } | null>(null);
  const [tolak, setTolak] = useState<Anggota | null>(null);
  const [catatan, setCatatan] = useState("");
  const [busy, setBusy] = useState(false);
  const [actErr, setActErr] = useState("");

  const load = useCallback(async (p: string) => {
    const res = await fetch("/api/anggota", { headers: { "x-admin-pin": p }, cache: "no-store" });
    if (!res.ok) { setAuthed(false); setErr("PIN salah"); sessionStorage.removeItem("appsi-pin"); return false; }
    const j = await res.json();
    setData(j.anggota); setAuthed(true); setErr(""); sessionStorage.setItem("appsi-pin", p);
    return true;
  }, []);

  useEffect(() => {
    const p = sessionStorage.getItem("appsi-pin");
    if (p) { setPin(p); load(p); }
  }, [load]);

  useEffect(() => {
    if (!authed) return;
    const t = setInterval(() => load(pin), 5000);
    return () => clearInterval(t);
  }, [authed, pin, load]);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return data.filter((d) => [d.noAnggota ?? "", d.email, d.namaLengkap, d.whatsapp, d.status].some((v) => v.toLowerCase().includes(s)));
  }, [data, q]);

  async function act(a: Anggota, status: "APPROVED" | "REJECTED", note: string) {
    setBusy(true); setActErr("");
    try {
      const res = await fetch(`/api/anggota/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-pin": pin },
        body: JSON.stringify({ status, catatan: note }),
      });
      if (!res.ok) { setActErr((await res.json().catch(() => ({}))).error || "Gagal memperbarui"); return false; }
      await load(pin);
      return true;
    } catch { setActErr("Tidak dapat terhubung ke server"); return false; }
    finally { setBusy(false); }
  }

  if (!authed) {
    return (
      <section className="bg-appsi-soft">
        <div className="mx-auto max-w-sm px-4 py-20">
          <form onSubmit={(e) => { e.preventDefault(); load(pin); }} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h1 className="text-xl font-extrabold">Admin Pendaftaran Anggota</h1>
            <p className="mt-1 text-sm text-slate-600">Masukkan PIN untuk melanjutkan.</p>
            <input type="password" className="input mt-4" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN" />
            {err && <p className="mt-2 text-sm text-appsi-red">{err}</p>}
            <button className="btn-primary mt-4 w-full">Masuk</button>
          </form>
        </div>
      </section>
    );
  }

  const cols = ["No Anggota", "Nama Lengkap", "Email", "WhatsApp", "Waktu Daftar", "Status", "Dokumen", "Aksi"];

  return (
    <section className="bg-appsi-soft">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <AdminTabs active="anggota" />
        <h1 className="text-2xl font-extrabold sm:text-3xl">Data Pendaftaran Anggota APPIK</h1>
        <p className="mt-1 text-sm text-slate-600">
          Total pendaftar: <b className="text-appsi-blue">{data.length}</b>
          {" "}&bull; Menunggu: <b>{data.filter((d) => d.status === "PENDING").length}</b>
          {q && <> &bull; Hasil pencarian: <b>{filtered.length}</b></>}
        </p>
        {actErr && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-appsi-red">{actErr}</p>}
        <input className="input mt-5 max-w-md" placeholder="Cari nama, email, no anggota, status..." value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-navy text-xs uppercase tracking-wide text-white">
              <tr>{cols.map((h) => <th key={h} className="whitespace-nowrap px-4 py-3">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {filtered.length === 0 && <tr><td colSpan={cols.length} className="px-4 py-8 text-center text-slate-500">Belum ada data.</td></tr>}
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-appsi-blue">{d.noAnggota ?? <span className="text-slate-400">-</span>}</td>
                  <td className="min-w-[180px] px-4 py-3 font-medium">{d.namaLengkap}</td>
                  <td className="px-4 py-3">{d.email}</td>
                  <td className="whitespace-nowrap px-4 py-3">{d.whatsapp}</td>
                  <td className="whitespace-nowrap px-4 py-3">{new Date(d.createdAt).toLocaleString("id-ID")}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${BADGE[d.status]}`}>{d.status}</span>
                    {d.catatan && <p className="mt-1 max-w-[180px] text-xs text-slate-500">{d.catatan}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start gap-1">
                      <button onClick={() => setBukti({ judul: "Bukti Transfer", nama: d.namaLengkap, url: d.buktiPembayaran })} className="whitespace-nowrap text-appsi-blue underline">Lihat Bukti</button>
                      {d.formJumlahProdi
                        ? <button onClick={() => setBukti({ judul: "Form Jumlah Prodi", nama: d.namaLengkap, url: d.formJumlahProdi as string })} className="whitespace-nowrap text-appsi-blue underline">Lihat Form Prodi</button>
                        : <span className="whitespace-nowrap text-xs text-slate-400">Form Prodi: -</span>}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex gap-2">
                      {d.status !== "APPROVED" && (
                        <button disabled={busy} onClick={() => act(d, "APPROVED", "")} className="rounded-md bg-appsi-blue px-3 py-1 text-xs font-bold text-white disabled:opacity-50">Setujui</button>
                      )}
                      {d.status !== "REJECTED" && (
                        <button disabled={busy} onClick={() => { setTolak(d); setCatatan(""); }} className="rounded-md bg-appsi-red px-3 py-1 text-xs font-bold text-white disabled:opacity-50">Tolak</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {bukti && (
        <div role="dialog" aria-modal="true" onClick={() => setBukti(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div onClick={(e) => e.stopPropagation()} className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-6 shadow-xl">
            <p className="text-xs font-bold text-appsi-red">{bukti.judul}</p>
            <h2 className="mt-1 text-lg font-extrabold">{bukti.nama}</h2>
            <div className="mt-3 min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200">
              {isPdf(bukti.url)
                ? <iframe src={bukti.url} title={bukti.judul} className="h-[60vh] w-full" />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={bukti.url} alt={bukti.judul} className="mx-auto max-h-[60vh] w-auto" />}
            </div>
            <div className="mt-4 flex gap-3">
              <a href={bukti.url} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 text-center">Buka di Tab Baru</a>
              <button onClick={() => setBukti(null)} className="flex-1 rounded-lg border border-slate-300 px-4 py-2 font-semibold">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {tolak && (
        <div role="dialog" aria-modal="true" onClick={() => setTolak(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <p className="text-xs font-bold text-appsi-red">Tolak Pendaftaran</p>
            <h2 className="mt-1 text-lg font-extrabold">{tolak.namaLengkap}</h2>
            <label className="label mt-4" htmlFor="catatan">Catatan <span className="font-normal text-slate-500">(opsional)</span></label>
            <textarea id="catatan" rows={3} maxLength={1000} className="input" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Contoh: Bukti transfer tidak terbaca" />
            <div className="mt-4 flex gap-3">
              <button disabled={busy} onClick={async () => { if (await act(tolak, "REJECTED", catatan)) setTolak(null); }} className="flex-1 rounded-lg bg-appsi-red px-4 py-2 font-bold text-white disabled:opacity-50">{busy ? "Menyimpan..." : "Tolak"}</button>
              <button onClick={() => setTolak(null)} className="flex-1 rounded-lg border border-slate-300 px-4 py-2 font-semibold">Batal</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
