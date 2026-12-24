import UIBreadcrumb from "@/UI/Elements/Breadcrumb";
import UILayout from "@/UI/Elements/Layout";
import UIButton from "@/UI/Elements/Button";
import { useGetParentDashboardQuery, useGetChildDashboardQuery } from "@/service/children";
import { useGetTeacherDashboardQuery, useGetChildRelationshipsQuery } from "@/service/hierarchy";
import { useGetAdminApprovalsQuery } from "@/service/hierarchy";
import { useState } from "react";
import { Link } from "react-router-dom";
import ChildLearningDashboard from "./ChildLearningDashboard";

const Card = ({ label, value, helper }: any) => <div className="rounded-xl border bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><h2 className="mt-1 text-3xl font-bold text-slate-900">{value ?? 0}</h2>{helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}</div>;
const RoleDashboard = () => {
  const role = localStorage.getItem("role") || "";
  const [activeChild, setActiveChild] = useState<any>(null);
  const parentQuery = useGetParentDashboardQuery(undefined, { skip: role !== "parent" || !!activeChild });
  const childQuery = useGetChildDashboardQuery(activeChild?._id || undefined, { skip: !(role === "child" || role === "student" || (role === "parent" && !!activeChild)) });
  const teacherQuery = useGetTeacherDashboardQuery(undefined, { skip: role !== "teacher" });
  const childRelations = useGetChildRelationshipsQuery(undefined, { skip: role !== "child" && role !== "student" });
  const adminApprovals = useGetAdminApprovalsQuery(undefined, { skip: role !== "admin" });
  const parentData = parentQuery.data?.data;
  const childData = childQuery.data?.data;
  const teacherData = teacherQuery.data?.data;
  const childMode = role === "child" || role === "student" || !!activeChild;
  const breadcrumb = [{ name: "home", path: "/", color: true }, { name: activeChild ? activeChild.name : "dashboard", url: "#", color: false }];
  const openChild = (child: any) => { setActiveChild(child); localStorage.setItem("activeChildId", child._id); };
  const backToParent = () => { setActiveChild(null); localStorage.removeItem("activeChildId"); };
  if (role === "teacher" && activeChild) {
    return <ChildLearningDashboard
      childId={activeChild._id}
      childName={activeChild.name}
      readOnly
      onBack={() => setActiveChild(null)}
    />;
  }
  return <UILayout><div className="mx-auto max-w-7xl p-4 md:p-6"><UIBreadcrumb breadcrumbs={breadcrumb} />
    {role === "admin" && <><div className="mt-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold">Admin Dashboard</h1><p className="mt-1 text-sm text-slate-500">Platform overview and account approvals.</p></div><Link to="/hierarchy" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Review approvals</Link></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><Card label="Pending teacher / school approvals" value={adminApprovals.data?.data?.length ?? "—"} helper="Requires admin review"/><Card label="Approval workspace" value="Open" helper="Review applications and record decisions"/></div><div className="mt-6 rounded-xl border bg-white p-5"><h2 className="font-semibold">Recent pending applications</h2>{adminApprovals.isLoading ? <p className="mt-3 text-sm text-slate-500">Loading…</p> : (adminApprovals.data?.data || []).slice(0,5).map((x: any) => <div key={x._id} className="flex justify-between border-b py-3 text-sm"><span>{x.requester?.name || "Applicant"} · {x.requestType?.replaceAll("_", " ")}</span><span className="text-amber-700">Pending</span></div>)}{!adminApprovals.isLoading && !(adminApprovals.data?.data || []).length && <p className="mt-3 text-sm text-slate-500">No pending approvals.</p>}</div></>}

    {role === "teacher" && <><div className="mt-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold">Teacher Dashboard</h1><p className="mt-1 text-sm text-slate-500">Your approved parent and student relationships.</p></div><div className="flex gap-2"><Link to="/hierarchy/invite-parent" className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold">Invite Parent</Link><Link to="/hierarchy" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">View Requests</Link></div></div>{teacherQuery.isLoading ? <p className="mt-6">Loading teacher dashboard…</p> : teacherQuery.isError ? <p className="mt-6 text-red-600">Unable to load teacher dashboard.</p> : <><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Card label="Approved Parents" value={teacherData?.summary?.parentCount}/><Card label="Approved Students" value={teacherData?.summary?.studentCount}/><Card label="Your Papers" value={teacherData?.summary?.paperCount}/><Card label="Learning Cycle Papers" value={teacherData?.summary?.learningCycleCount}/></div><div className="mt-7 grid gap-5 lg:grid-cols-2"><section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Your students</h2>{(teacherData?.students || []).map((s: any) => <button type="button" key={s._id} onClick={() => setActiveChild(s)} className="block w-full border-b py-3 text-left transition hover:bg-blue-50/60 focus:outline-none focus:ring-2 focus:ring-blue-500"><div className="flex items-center justify-between gap-3"><div><p className="font-medium text-slate-900">{s.name}</p><p className="text-sm text-slate-500">Class {s.grade || "—"} · Age {s.age || "—"}</p></div><span className="text-sm font-semibold text-blue-700">View Dashboard →</span></div></button>)}{!teacherData?.students?.length && <p className="mt-3 text-sm text-slate-500">No approved students yet.</p>}</section><section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Recent papers</h2>{(teacherData?.recentPapers || []).map((p: any, i: number) => <div key={p._id || i} className="border-b py-3"><p className="font-medium">{p.subject || "Subject"} · {p.chapter_from || "Chapter"}</p><p className="text-sm text-slate-500">Class {p.className || "—"} · {p.generationSource || "Paper"}</p></div>)}{!teacherData?.recentPapers?.length && <p className="mt-3 text-sm text-slate-500">No papers created yet.</p>}</section></div></>}</>}

    {role === "parent" && !activeChild && <><div className="mt-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold">Parent Dashboard</h1><p className="mt-1 text-sm text-slate-500">Manage your children and follow their learning activity.</p></div><Link to="/hierarchy" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Teacher connections</Link></div>{parentQuery.isLoading ? <p className="mt-6">Loading dashboard…</p> : <><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Card label="Total Children" value={parentData?.summary?.childCount}/><Card label="Manual Papers" value={parentData?.summary?.manualCount}/><Card label="Learning Cycle Papers" value={parentData?.summary?.learningCycleCount}/></div><h2 className="mb-3 mt-8 text-xl font-semibold">Your Children</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(parentData?.children || []).map((child: any) => <div key={child._id} className="rounded-xl border bg-white p-5 shadow-sm"><h3 className="text-xl font-semibold">{child.name}</h3><p className="mt-1 text-sm text-slate-500">Class {child.grade} · Age {child.age}</p><div className="mt-4"><UIButton onClick={() => openChild(child)}>Open Child Dashboard</UIButton></div></div>)}</div>{!parentData?.children?.length && <p className="text-sm text-slate-500">No child profiles found. Add a child from Children Management.</p>}</>}</>}

    {childMode && <><div className="mt-5 flex items-center justify-between"><div><h1 className="text-3xl font-bold">{childData?.child?.name || activeChild?.name || "Student Dashboard"}</h1><p className="mt-1 text-sm text-slate-500">Your papers and connected teachers.</p></div>{role === "parent" && <UIButton onClick={backToParent}>Back to Parent Dashboard</UIButton>}</div>{childQuery.isLoading ? <p className="mt-6">Loading child dashboard…</p> : <><div className="mt-6 grid gap-4 sm:grid-cols-2"><Card label="Class" value={childData?.child?.grade || activeChild?.grade || "—"}/><Card label="Total Papers" value={childData?.summary?.paperCount ?? 0}/></div><div className="mt-7 grid gap-5 lg:grid-cols-2"><section className="rounded-xl border bg-white p-5"><h2 className="mb-3 font-semibold">Connected teachers</h2>{(childRelations.data?.data || []).map((r: any) => <div key={r._id} className="flex items-center justify-between border-b py-3"><div><p className="font-medium">{r.teacher?.name || "Teacher"}{r.isPrimaryTeacher ? " · Primary" : ""}</p><p className="text-xs text-slate-500">{r.subject?.name || r.subject?.subjectName || "General"}</p></div><span className={`rounded-full px-2 py-1 text-xs ${r.status === "approved" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{r.status}</span></div>)}{!childRelations.isLoading && !(childRelations.data?.data || []).length && <p className="text-sm text-slate-500">No teacher associations found.</p>}</section><section className="rounded-xl border bg-white p-5"><h2 className="mb-3 font-semibold">Recent papers</h2>{(childData?.papers || []).map((paper: any) => <div key={paper._id} className="border-b py-3"><p className="font-medium">{paper.subject} · {paper.chapter_from}</p><p className="text-sm text-slate-500">Class {paper.className} · {paper.generationSource === "learning_cycle" ? "Learning Cycle" : "Manual"} · {paper.paperStatus}</p></div>)}{!childData?.papers?.length && <p className="text-sm text-slate-500">No papers available yet.</p>}</section></div></>}</>}
    </div></UILayout>;
};

const Dashboard = () => {
  const role = localStorage.getItem("role") || "";
  // Restore the full learning dashboard from the reference backup for student accounts.
  // Parent, teacher and admin dashboards continue using the current role-specific view.
  if (role === "child" || role === "student") {
    return <ChildLearningDashboard />;
  }
  return <RoleDashboard />;
};

export default Dashboard;
