import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import UILayout from "@/UI/Elements/Layout";
import {
  useGetAdminApprovalsQuery, useDecideAdminApprovalMutation,
  useGetTeacherApprovalsQuery, useDecideTeacherApprovalMutation,
  useGetRelationshipsQuery, useRequestChildEnrollmentMutation, useGetParentChildTeacherRelationshipsQuery,
} from "@/service/hierarchy";
import { useGetParentDashboardQuery } from "@/service/children";

type Request = any;
const Panel = ({ title, children }: any) => <section className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold text-slate-900">{title}</h2>{children}</section>;
const Status = ({ value }: { value?: string }) => <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${value === "approved" ? "bg-green-100 text-green-700" : value === "rejected" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>{value || "pending"}</span>;
const errorText = (e: any) => e?.data?.message || e?.error || "Something went wrong. Please try again.";

export default function HierarchyCenter() {
  const role = localStorage.getItem("role") || "";
  const admin = useGetAdminApprovalsQuery(undefined, { skip: role !== "admin" });
  const teacher = useGetTeacherApprovalsQuery(undefined, { skip: role !== "teacher" });
  const relations = useGetRelationshipsQuery(undefined, { skip: role !== "parent" && role !== "teacher" });
  const childTeacherRelations = useGetParentChildTeacherRelationshipsQuery(undefined, { skip: role !== "parent" });
  const parent = useGetParentDashboardQuery(undefined, { skip: role !== "parent" });
  const [decideAdmin, adminState] = useDecideAdminApprovalMutation();
  const [decideTeacher, teacherState] = useDecideTeacherApprovalMutation();
  const [requestEnrollment, enrollmentState] = useRequestChildEnrollmentMutation();
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [childByTeacher, setChildByTeacher] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const adminItems: Request[] = admin.data?.data || [];
  const teacherItems: Request[] = teacher.data?.data || [];
  const relationItems: Request[] = relations.data?.data || [];
  const approvedTeachers = useMemo(() => relationItems.filter((x: any) => x.status === "approved" && x.teacher), [relationItems]);

  const decide = async (id: string, decision: "approved" | "rejected", isAdmin: boolean) => {
    setMessage("");
    try {
      if (isAdmin) await decideAdmin({ requestId: id, decision, note: noteById[id] || "" }).unwrap();
      else await decideTeacher({ requestId: id, decision, note: noteById[id] || "" }).unwrap();
      setMessage(`Request ${decision}.`);
    } catch (e) { setMessage(errorText(e)); }
  };

  const submitEnrollment = async (teacherId: string) => {
    const childId = childByTeacher[teacherId];
    if (!childId) { setMessage("Select a child first."); return; }
    setMessage("");
    try { await requestEnrollment({ childId, teacherId }).unwrap(); setMessage("Teacher association request submitted."); }
    catch (e) { setMessage(errorText(e)); }
  };

  return <UILayout><main className="mx-auto max-w-6xl space-y-6 p-4 md:p-7">
    <div><p className="text-sm text-slate-500"><Link to="/" className="text-blue-600">Dashboard</Link> / Hierarchy</p><h1 className="mt-2 text-2xl font-bold text-slate-900">{role === "admin" ? "Admin Approvals" : role === "teacher" ? "Teacher Workspace" : "Teacher Connections"}</h1><p className="mt-1 text-sm text-slate-600">Manage account approvals and teacher–parent–student relationships.</p></div>
    {message && <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">{message}</div>}

    {role === "admin" && <Panel title={`Pending teacher / school approvals (${adminItems.length})`}>
      {admin.isLoading ? <p>Loading approvals…</p> : admin.isError ? <p className="text-red-600">{errorText(admin.error)}</p> : adminItems.length === 0 ? <p className="text-sm text-slate-500">No pending approvals.</p> : <div className="space-y-3">{adminItems.map((r: any) => <div key={r._id} className="rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{r.requester?.name || "Applicant"}</p><p className="text-sm text-slate-600">{r.requester?.email} · {r.requestType?.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-slate-500">Submitted {r.createdAt ? new Date(r.createdAt).toLocaleString() : ""}</p></div><Status value={r.status}/></div><textarea className="mt-3 w-full rounded-md border p-2 text-sm" rows={2} placeholder="Review note (optional)" value={noteById[r._id] || ""} onChange={e => setNoteById(v => ({ ...v, [r._id]: e.target.value }))}/><div className="mt-3 flex gap-2"><button disabled={adminState.isLoading} onClick={() => decide(r._id, "approved", true)} className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Approve</button><button disabled={adminState.isLoading} onClick={() => decide(r._id, "rejected", true)} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Reject</button></div></div>)}</div>}
    </Panel>}

    {role === "teacher" && <>
      <Panel title="Teacher actions"><div className="flex flex-wrap gap-3"><Link to="/hierarchy/invite-parent" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Invite a Parent</Link><span className="self-center text-sm text-slate-500">Parent invitations create pending accounts that require teacher approval.</span></div></Panel>
      <Panel title={`Pending parent / student requests (${teacherItems.length})`}>
        {teacher.isLoading ? <p>Loading requests…</p> : teacher.isError ? <p className="text-red-600">{errorText(teacher.error)}</p> : teacherItems.length === 0 ? <p className="text-sm text-slate-500">No pending requests.</p> : <div className="space-y-3">{teacherItems.map((r: any) => <div key={r._id} className="rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{r.requestType === "child_teacher_enrollment" ? r.child?.name || "Student" : r.requester?.name || "Parent"}</p><p className="text-sm text-slate-600">{r.requestType?.replaceAll("_", " ")}</p><p className="text-xs text-slate-500">{r.requester?.email || ""} {r.child?.grade ? `· Class ${r.child.grade}` : ""}</p></div><Status value={r.status}/></div><textarea className="mt-3 w-full rounded-md border p-2 text-sm" rows={2} placeholder="Review note (optional)" value={noteById[r._id] || ""} onChange={e => setNoteById(v => ({ ...v, [r._id]: e.target.value }))}/><div className="mt-3 flex gap-2"><button disabled={teacherState.isLoading} onClick={() => decide(r._id, "approved", false)} className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Approve</button><button disabled={teacherState.isLoading} onClick={() => decide(r._id, "rejected", false)} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Reject</button></div></div>)}</div>}
      </Panel>
    </>}

    {role === "parent" && <>
      <Panel title="Connected teachers"><p className="mb-3 text-sm text-slate-600">Only approved teacher connections can receive a child enrollment request.</p>{relations.isLoading ? <p>Loading connections…</p> : relationItems.length === 0 ? <p className="text-sm text-slate-500">No teacher connections yet. A teacher must invite you before you can request a child association.</p> : <div className="space-y-2">{relationItems.map((r: any) => <div key={r._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{r.teacher?.name || "Teacher"}</p><p className="text-sm text-slate-500">{r.teacher?.email}</p></div><Status value={r.status}/></div>)}</div>}</Panel>
      <Panel title="Teachers connected to your children">
        {childTeacherRelations.isLoading ? <p>Loading child connections…</p> : childTeacherRelations.isError ? <p className="text-sm text-red-600">Unable to load child-teacher connections.</p> : !(childTeacherRelations.data?.data || []).length ? <p className="text-sm text-slate-500">No child-teacher connections found yet.</p> : <div className="space-y-2">{childTeacherRelations.data.data.map((r: any) => <div key={r._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{r.teacher?.name || "Teacher"} <span className="font-normal text-slate-500">→ {r.child?.name || "Child"}</span></p><p className="text-sm text-slate-500">Class {r.child?.grade || r.grade || "—"} · {(r.matchedSubjects || []).join(", ") || "General"} · {r.connectionSource === "automatic" ? "Automatic match" : "Manual connection"}</p></div><Status value={r.status}/></div>)}</div>}
      </Panel>
      <Panel title="Request a teacher for your child"><p className="mb-4 text-sm text-slate-600">Choose a child and an already-approved teacher connection. The teacher must approve the request.</p>{approvedTeachers.length === 0 ? <p className="text-sm text-slate-500">No approved teacher connection is available.</p> : <div className="space-y-3">{approvedTeachers.map((r: any) => <div key={r._id} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-medium">{r.teacher?.name}</p><p className="text-xs text-slate-500">{r.teacher?.email}</p></div><div className="flex flex-wrap gap-2"><select className="rounded-md border px-3 py-2 text-sm" value={childByTeacher[r.teacher?._id] || ""} onChange={e => setChildByTeacher(v => ({ ...v, [r.teacher._id]: e.target.value }))}><option value="">Select child</option>{(parent.data?.data?.children || []).map((c: any) => <option key={c._id} value={c._id}>{c.name} — Class {c.grade}</option>)}</select><button disabled={enrollmentState.isLoading} onClick={() => submitEnrollment(r.teacher._id)} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Request association</button></div></div>)}</div>}</Panel>
    </>}
  </main></UILayout>;
}
