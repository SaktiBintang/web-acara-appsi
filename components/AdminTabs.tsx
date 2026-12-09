import Link from "next/link";

const TABS = [
  { href: "/admin/peserta", label: "Peserta Acara" },
  { href: "/admin/anggota", label: "Pendaftaran Anggota" },
];

export default function AdminTabs({ active }: { active: "peserta" | "anggota" }) {
  return (
    <div className="mb-6 flex gap-2 border-b border-slate-200">
      {TABS.map((t) => {
        const on = t.href.endsWith(active);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`-mb-px whitespace-nowrap border-b-[3px] px-4 py-2 text-sm font-semibold transition ${on ? "border-appsi-red text-appsi-blue" : "border-transparent text-slate-600 hover:text-appsi-blue"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
