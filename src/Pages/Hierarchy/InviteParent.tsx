import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import UILayout from "@/UI/Elements/Layout";
import { useInviteParentMutation } from "@/service/hierarchy";

export default function InviteParent() {
  const navigate = useNavigate();
  const [invite, state] = useInviteParentMutation();
  const [form, setForm] = useState({ name: "", email: "", mobile: "", password: "" });
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setMessage(""); setSuccess(false);
    try { const result: any = await invite(form).unwrap(); setMessage(result?.message || "Parent invitation created."); setSuccess(true); setForm({ name: "", email: "", mobile: "", password: "" }); }
    catch (err: any) { setMessage(err?.data?.message || "Unable to create invitation."); }
  };
  return <UILayout><main className="mx-auto max-w-2xl p-4 md:p-7"><p className="text-sm text-slate-500"><Link to="/" className="text-blue-600">Dashboard</Link> / <Link to="/hierarchy" className="text-blue-600">Hierarchy</Link> / Invite Parent</p><h1 className="mt-3 text-2xl font-bold">Invite a Parent</h1><p className="mt-1 text-sm text-slate-600">The parent account remains pending until you approve the connection request.</p><form onSubmit={submit} className="mt-6 space-y-4 rounded-xl border bg-white p-5 shadow-sm"><label className="block text-sm font-medium">Parent name<input required className="mt-1 w-full rounded-md border px-3 py-2" value={form.name} onChange={e => setForm(v => ({ ...v, name: e.target.value }))}/></label><label className="block text-sm font-medium">Email<input required type="email" className="mt-1 w-full rounded-md border px-3 py-2" value={form.email} onChange={e => setForm(v => ({ ...v, email: e.target.value }))}/></label><label className="block text-sm font-medium">Mobile (optional)<input className="mt-1 w-full rounded-md border px-3 py-2" value={form.mobile} onChange={e => setForm(v => ({ ...v, mobile: e.target.value }))}/></label><label className="block text-sm font-medium">Temporary password<input required minLength={8} type="password" autoComplete="new-password" className="mt-1 w-full rounded-md border px-3 py-2" value={form.password} onChange={e => setForm(v => ({ ...v, password: e.target.value }))}/><span className="mt-1 block text-xs text-slate-500">At least 8 characters. Share it securely; never send it in an open group.</span></label>{message && <p role="status" className={`rounded-md p-3 text-sm ${success ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{message}</p>}<div className="flex gap-2"><button type="submit" disabled={state.isLoading} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{state.isLoading ? "Creating…" : "Create invitation"}</button><button type="button" onClick={() => navigate("/hierarchy")} className="rounded-md border px-4 py-2 text-sm">Cancel</button></div></form></main></UILayout>;
}
