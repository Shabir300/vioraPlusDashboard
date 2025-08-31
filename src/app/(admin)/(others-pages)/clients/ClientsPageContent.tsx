"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Pagination from "@ours/components/tables/Pagination";
import { useTheme } from "@mui/material/styles";
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button } from "@mui/material";
import { useSession } from "next-auth/react";

type Client = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  valueUsd: number;
  stage: "Lead" | "Contacted" | "Negotiation" | "Closed";
  createdAt: string;
};

type Member = { id: string; role: string; user: { id: string; name: string | null; email: string | null; image: string | null } };

const defaultPageSize = 10;

export default function ClientsPageContent() {
  const theme = useTheme();
  const { data: session } = useSession();
  const organizationId = (session as any)?.organizationId;

  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(defaultPageSize);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<string>("");
  const [sortBy, setSortBy] = useState<"createdAt" | "name" | "valueUsd">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [members, setMembers] = useState<Member[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", company: "", valueUsd: "", stage: "Lead" });

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), sortBy, sortOrder });
      if (q) params.set("q", q);
      if (stage) params.set("stage", stage);
      if (organizationId) params.set("organizationId", organizationId);
      const res = await fetch(`/api/crm/clients?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch clients");
      const json = await res.json();
      if (Array.isArray(json)) {
        setClients(json);
        setTotal(json.length);
      } else {
        setClients(json.data);
        setTotal(json.total);
      }
      setSelectedIds([]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [page, pageSize, q, stage, sortBy, sortOrder, organizationId]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/crm/members`);
        if (res.ok) setMembers(await res.json());
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  const handleCreate = async () => {
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        company: formData.company.trim() || undefined,
        valueUsd: formData.valueUsd ? parseInt(formData.valueUsd) : 0,
        organizationId,
      };
      const res = await fetch(`/api/crm/clients`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (res.ok) {
        setCreateOpen(false);
        setFormData({ name: "", email: "", phone: "", company: "", valueUsd: "", stage: "Lead" });
        await fetchClients();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleEdit = async () => {
    if (!editingClient) return;
    try {
      const payload: any = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        company: formData.company.trim() || undefined,
        valueUsd: formData.valueUsd ? parseInt(formData.valueUsd) : undefined,
      };
      const res = await fetch(`/api/crm/clients`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editingClient.id, ...payload }) });
      if (res.ok) {
        setEditOpen(false);
        setEditingClient(null);
        await fetchClients();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this client?")) return;
    try {
      const res = await fetch(`/api/crm/clients?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) await fetchClients();
    } catch (e) {
      console.error(e);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Delete ${selectedIds.length} selected client(s)?`)) return;
    try {
      const res = await fetch(`/api/crm/clients/batch`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", ids: selectedIds }) });
      if (res.ok) await fetchClients();
    } catch (e) {
      console.error(e);
    }
  };

  const handleBulkStage = async (newStage: Client["stage"]) => {
    if (selectedIds.length === 0) return;
    try {
      const res = await fetch(`/api/crm/clients/batch`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "updateStage", ids: selectedIds, stage: newStage }) });
      if (res.ok) await fetchClients();
    } catch (e) { console.error(e); }
  };

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? clients.map(c => c.id) : []);
  };

  const toggleOne = (id: string, checked: boolean) => {
    setSelectedIds(prev => checked ? [...new Set([...prev, id])] : prev.filter(x => x !== id));
  };

  const stages = ["Lead", "Contacted", "Negotiation", "Closed"] as const;

  const openCreate = () => {
    setFormData({ name: "", email: "", phone: "", company: "", valueUsd: "", stage: "Lead" });
    setCreateOpen(true);
  };
  const openEdit = (c: Client) => {
    setEditingClient(c);
    setFormData({ name: c.name, email: c.email, phone: c.phone || "", company: c.company || "", valueUsd: String(c.valueUsd ?? 0), stage: c.stage });
    setEditOpen(true);
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Search</label>
            <input value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} placeholder="Search name, email, company" className="w-72 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Stage</label>
            <select value={stage} onChange={(e) => { setPage(1); setStage(e.target.value); }} className="w-44 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
              <option value="">All</option>
              {stages.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">Sort</label>
            <div className="flex gap-2">
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                <option value="createdAt">Created</option>
                <option value="name">Name</option>
                <option value="valueUsd">Value</option>
              </select>
              <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as any)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                <option value="desc">Desc</option>
                <option value="asc">Asc</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={openCreate} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">Add Client</button>
          <button disabled={selectedIds.length === 0} onClick={handleBulkDelete} className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:bg-gray-900 dark:hover:bg-white/[0.03]">Delete Selected</button>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500 dark:text-gray-400">Set Stage:</span>
            <select onChange={(e) => { if (e.target.value) { handleBulkStage(e.target.value as any); e.currentTarget.selectedIndex = 0; } }} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
              <option value="">Choose</option>
              {stages.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
        <div className="max-w-full overflow-x-auto">
          <table className="min-w-[900px] w-full">
            <thead className="border-b border-gray-100 dark:border-white/[0.05]">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">
                  <input type="checkbox" checked={selectedIds.length === clients.length && clients.length > 0} onChange={(e) => toggleAll(e.target.checked)} />
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Name</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Email</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Company</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Stage</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Value</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Created</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {loading && (
                <tr><td colSpan={8} className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">Loading...</td></tr>
              )}
              {!loading && clients.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-6 text-sm text-gray-500 dark:text-gray-400">No clients found</td></tr>
              )}
              {!loading && clients.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-4"><input type="checkbox" checked={selectedIds.includes(c.id)} onChange={(e) => toggleOne(c.id, e.target.checked)} /></td>
                  <td className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">
                    <Link className="text-brand-600 hover:underline" href={`/clients/${c.id}`}>{c.name}</Link>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{c.email}</td>
                  <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{c.company || '-'}</td>
                  <td className="px-5 py-4 text-sm"><span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium dark:bg-gray-800">{c.stage}</span></td>
                  <td className="px-5 py-4 text-sm text-gray-800 dark:text-white/90">${" "}{(c.valueUsd ?? 0).toLocaleString()}</td>
                  <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">{new Date(c.createdAt).toLocaleDateString()}</td>
                  <td className="px-5 py-4 text-sm">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(c)} className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800">Edit</button>
                      <button onClick={() => handleDelete(c.id)} className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs text-red-600 hover:bg-red-50 dark:border-red-800 dark:bg-gray-900">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div className="text-sm text-gray-500 dark:text-gray-400">{total} total</div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>New Client</DialogTitle>
        <DialogContent>
          <div className="mt-2 flex flex-col gap-3">
            <TextField label="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
            <TextField label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
            <TextField label="Phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
            <TextField label="Company" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} />
            <TextField label="Value (USD)" type="number" value={formData.valueUsd} onChange={(e) => setFormData({ ...formData, valueUsd: e.target.value })} />
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate} disabled={!formData.name.trim() || !formData.email.trim()}>Create</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Client</DialogTitle>
        <DialogContent>
          <div className="mt-2 flex flex-col gap-3">
            <TextField label="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
            <TextField label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
            <TextField label="Phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
            <TextField label="Company" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} />
            <TextField label="Value (USD)" type="number" value={formData.valueUsd} onChange={(e) => setFormData({ ...formData, valueUsd: e.target.value })} />
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleEdit} disabled={!formData.name.trim() || !formData.email.trim()}>Save</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}


