"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CustomerNav } from "@/components/customer/CustomerNav";
import { Spinner } from "@/components/ui";

interface Profile { name?: string; email?: string; role?: string; phone?: string }

export default function ProfilePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  const q = useQuery({ queryKey: ["me-profile"], queryFn: () => api.get<Profile>("/me/profile"), enabled: !!user });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { if (q.data) { setName(q.data.name ?? ""); setPhone(q.data.phone ?? ""); } }, [q.data]);

  async function save() {
    setSaving(true); setSaved(false);
    try { await api.patch("/me/profile", { name, phone }); setSaved(true); setEditing(false); q.refetch(); }
    finally { setSaving(false); }
  }

  if (loading || !user) return <div className="flex min-h-screen items-center justify-center bg-white"><Spinner /></div>;
  const initials = (name || user.email || "U").slice(0, 2).toUpperCase();
  const field = "w-full rounded-xl border border-hair px-3.5 py-2.5 text-[14.5px] text-coal outline-none focus:border-brand disabled:bg-mist disabled:text-ash";

  return (
    <div className="min-h-screen bg-white">
      <CustomerNav />
      <main className="mx-auto max-w-[640px] px-5 py-8 lg:px-8">
        <h1 className="font-serif text-[30px] tracking-tight text-coal">My profile</h1>

        <div className="mt-6 flex items-center gap-4">
          {user.avatarUrl
            ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={user.avatarUrl} alt={name} referrerPolicy="no-referrer" className="h-16 w-16 rounded-full object-cover" />
            : <span className="grid h-16 w-16 place-items-center rounded-full bg-brand/10 text-[20px] font-semibold text-brand">{initials}</span>}
          <div>
            <div className="text-[18px] font-semibold text-coal">{name || "Guest"}</div>
            <div className="text-[13px] capitalize text-ash">{(q.data?.role ?? user.role ?? "customer").toLowerCase().replace("_", " ")}</div>
          </div>
        </div>

        <div className="mt-8 space-y-4 rounded-2xl border border-hair p-5">
          <Field label="Full name"><input className={field} value={name} disabled={!editing} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Email"><input className={field} value={q.data?.email ?? user.email} disabled /></Field>
          <Field label="Phone"><input className={field} value={phone} disabled={!editing} placeholder={editing ? "Add a phone number" : "—"} onChange={(e) => setPhone(e.target.value)} /></Field>

          <div className="flex items-center gap-3 pt-1">
            {editing ? (
              <>
                <button onClick={save} disabled={saving} className="rounded-xl bg-brand px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-brand-dark disabled:opacity-50">{saving ? "Saving…" : "Save changes"}</button>
                <button onClick={() => { setEditing(false); setName(q.data?.name ?? ""); setPhone(q.data?.phone ?? ""); }} className="text-[14px] text-ash hover:text-coal">Cancel</button>
              </>
            ) : (
              <button onClick={() => setEditing(true)} className="rounded-xl border border-hair px-5 py-2.5 text-[14px] font-semibold text-coal hover:bg-mist">Edit profile</button>
            )}
            {saved && <span className="text-[13px] text-emerald-600">Saved ✓</span>}
          </div>
        </div>
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-[13px] font-medium text-coal">{label}</span>{children}</label>;
}
