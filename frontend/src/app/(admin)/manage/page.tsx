"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, Button, Input } from "@/components/ui";

type Tab = "branches" | "services" | "employees";
interface Row { _id: string; name: string }

const ENDPOINT: Record<Tab, string> = { branches: "/branches", services: "/services", employees: "/employees" };

export default function ManagePage() {
  const [tab, setTab] = useState<Tab>("branches");
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["manage", tab], queryFn: () => api.get<{ data: Row[] }>(`${ENDPOINT[tab]}?pageSize=100`) });
  const [name, setName] = useState("");
  const [err, setErr] = useState("");

  async function create() {
    setErr("");
    try {
      const body: Record<string, unknown> = { name };
      if (tab === "services") Object.assign(body, { basePrice: 500, durationMin: 60 });
      if (tab === "employees") Object.assign(body, { branchIds: data ? [] : [] });
      await api.post(ENDPOINT[tab], body);
      setName("");
      qc.invalidateQueries({ queryKey: ["manage", tab] });
    } catch (e) { setErr((e as Error).message); }
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Manage</h1>
      <div className="mb-4 flex gap-2">
        {(["branches", "services", "employees"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`pill border capitalize ${tab === t ? "border-acc bg-acc/15 text-acc" : "border-line text-mute"}`}>{t}</button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-3 text-lg font-medium capitalize">{tab}</h2>
          <div className="divide-y divide-line">
            {data?.data.map((r) => <div key={r._id} className="py-2 text-sm">{r.name}</div>)}
            {!data?.data.length && <p className="text-sm text-mute">None yet.</p>}
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-medium">Add {tab.slice(0, -1)}</h2>
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          {tab === "employees" && <p className="mt-2 text-xs text-mute">Assign branches/services after creation (API supports full config).</p>}
          {err && <p className="mt-2 text-sm text-rose-400">{err}</p>}
          <Button className="mt-4 w-full" disabled={!name} onClick={create}>Create</Button>
        </Card>
      </div>
    </div>
  );
}
