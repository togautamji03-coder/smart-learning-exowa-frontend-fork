import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useGetAdminTeachersQuery, useUpdateAdminTeacherMutation } from "@/service/hierarchy";
import { useGetSyllabusOptionsMutation } from "@/service/syllabus";
import { dynamicSubjectOptions } from "@/Pages/Paper/config";

type Combo = { className: string; syllabus: string; subject: string; book: string; active?: boolean };
type Teacher = any;
const classOptions = ["6", "7", "8", "9", "10", "11", "12"];
const subjectsByClass: Record<string, string[]> = {
  "6": ["Mathematics", "Science", "Social Science"],
  "7": ["Mathematics", "Science", "Social Science"],
  "8": ["Mathematics", "Science", "Political Science", "History", "Geography"],
  "9": ["Mathematics", "Science", "Political Science", "History", "Geography", "Economics", "Information and Communication Technology"],
  "10": ["Mathematics", "Science", "Political Science", "History", "Geography", "Economics", "English", "Hindi"],
  "11": ["Physics", "Chemistry", "Mathematics", "Biology", "English", "Accountancy", "History", "Geography", "Economics", "Business Studies", "Computer Science"],
  "12": ["Physics", "Chemistry", "Mathematics", "Biology", "English", "Accountancy", "History", "Geography", "Economics", "Business Studies", "Computer Science"],
};
const err = (e: any) => e?.data?.message || e?.error || "Unable to complete this action.";
export default function TeacherManagement() {
  const [search, setSearch] = useState(""); const [status, setStatus] = useState("all");
  const query = useGetAdminTeachersQuery({ search, status });
  const [update, updateState] = useUpdateAdminTeacherMutation();
  const [getSyllabusOptions] = useGetSyllabusOptionsMutation();
  const [syllabusOptions, setSyllabusOptions] = useState<string[]>([]);
  useEffect(() => {
    getSyllabusOptions().unwrap().then((r: any) => {
      const rows = Array.isArray(r?.data) ? r.data : Array.isArray(r?.data?.data) ? r.data.data : [];
      setSyllabusOptions(rows.map((x: any) => String(x?.name?.en || x?.name || x?.title || x?.syllabus || "")).filter(Boolean));
    }).catch(() => setSyllabusOptions(["CBSE", "NCERT", "State Board", "ICSE"]));
  }, [getSyllabusOptions]);
  const [selected, setSelected] = useState<Teacher | null>(null);
  const [name, setName] = useState(""); const [mobile, setMobile] = useState(""); const [bio, setBio] = useState(""); const [active, setActive] = useState(true);
  const [combos, setCombos] = useState<Combo[]>([]); const [message, setMessage] = useState("");
  const teachers: Teacher[] = query.data?.data || [];
  const open = (t: Teacher) => { setSelected(t); setName(t.name || ""); setMobile(t.mobile || ""); setBio(t.profile?.bio || ""); setActive(!!t.isActive); setCombos((t.profile?.teachingCombinations || []).map((x: Combo) => ({...x}))); setMessage(""); };
  const save = async () => { if (!selected) return; setMessage(""); try { await update({ teacherId: selected._id, name, mobile, bio, isActive: active, teachingCombinations: combos }).unwrap(); setMessage("Teacher details saved successfully."); setSelected(null); } catch(e) { setMessage(err(e)); } };
  const addCombo = () => setCombos(v => [...v, { className: "", syllabus: "", subject: "", book: "", active: true }]);
  const changeCombo = (i: number, key: keyof Combo, value: any) => setCombos(v => v.map((x,j) => j === i ? {...x,[key]:value} : x));
  return <main className="mx-auto max-w-7xl space-y-5 p-4 md:p-7">
    <div><p className="text-sm text-slate-500"><Link to="/" className="text-blue-600">Dashboard</Link> / Admin / Teacher Management</p><h1 className="mt-2 text-2xl font-bold">Teacher Management</h1><p className="mt-1 text-sm text-slate-600">View and edit registered teacher profiles and academic combinations.</p></div>
    {message && <p role="status" className="rounded-lg border bg-blue-50 p-3 text-sm text-blue-800">{message}</p>}
    <section className="rounded-xl border bg-white p-4 shadow-sm"><div className="flex flex-col gap-3 md:flex-row"><input className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm" placeholder="Search teacher name, email or mobile" value={search} onChange={e=>setSearch(e.target.value)}/><select className="rounded-lg border px-3 py-2 text-sm" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All teachers</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="pending">Pending approval</option></select></div>
    {query.isLoading ? <p className="py-8 text-sm text-slate-500">Loading teachers…</p> : query.isError ? <p className="py-8 text-sm text-red-600">{err(query.error)}</p> : teachers.length === 0 ? <p className="py-8 text-sm text-slate-500">No teachers found.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Teacher</th><th className="p-3">Mobile</th><th className="p-3">Academic combinations</th><th className="p-3">Approval / Account</th><th className="p-3">Action</th></tr></thead><tbody>{teachers.map(t=><tr key={t._id} className="border-t"><td className="p-3"><p className="font-semibold">{t.name}</p><p className="text-xs text-slate-500">{t.email}</p></td><td className="p-3">{t.mobile || "—"}</td><td className="p-3">{t.profile?.teachingCombinations?.length || 0} combinations</td><td className="p-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{t.approvalStatus || "—"}</span><span className={`ml-2 rounded-full px-2 py-1 text-xs ${t.isActive ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{t.isActive ? "Active" : "Inactive"}</span></td><td className="p-3"><button onClick={()=>open(t)} className="rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white">View / Edit</button></td></tr>)}</tbody></table></div>}</section>
    {selected && <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-3 md:p-8"><section className="my-4 w-full max-w-3xl rounded-xl bg-white p-5 shadow-xl"><div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-bold">Edit Teacher Profile</h2><p className="text-sm text-slate-500">{selected.email}</p></div><button onClick={()=>setSelected(null)} className="rounded-md border px-3 py-1">Close</button></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2"><label className="text-sm">Teacher name<input className="mt-1 w-full rounded-md border p-2" value={name} onChange={e=>setName(e.target.value)}/></label><label className="text-sm">Mobile<input className="mt-1 w-full rounded-md border p-2" value={mobile} onChange={e=>setMobile(e.target.value)}/></label></div><label className="mt-3 block text-sm">Bio<textarea className="mt-1 w-full rounded-md border p-2" rows={3} value={bio} onChange={e=>setBio(e.target.value)}/></label><label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/> Account active (uncheck to suspend login)</label>
      <div className="mt-5"><div className="flex items-center justify-between"><h3 className="font-semibold">Teaching combinations</h3><button onClick={addCombo} className="rounded-md border px-3 py-2 text-sm">+ Add combination</button></div><p className="mt-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">Automatic Child–Teacher connection is based on Class + Subject. Syllabus and Book are retained for academic/paper workflows but are not used for connection matching.</p>{combos.length===0 && <p className="mt-2 text-sm text-slate-500">No academic combinations saved.</p>}<div className="mt-3 space-y-3">{combos.map((c,i)=><div key={i} className="rounded-lg border p-3"><div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-slate-600">Class
          <select aria-label="Class" className="mt-1 w-full rounded-md border p-2 text-sm" value={c.className} onChange={e=>setCombos(v=>v.map((x,j)=>j===i?{...x,className:e.target.value,subject:"",book:""}:x))}>
            <option value="">Select class</option>{classOptions.map(x=><option key={x} value={x}>Class {x}</option>)}
            {c.className && !classOptions.includes(c.className) && <option value={c.className}>{c.className}</option>}
          </select>
        </label>
        <label className="text-xs text-slate-600">Syllabus
          <select aria-label="Syllabus" className="mt-1 w-full rounded-md border p-2 text-sm" value={c.syllabus} onChange={e=>changeCombo(i,"syllabus",e.target.value)}>
            <option value="">Select syllabus</option>{syllabusOptions.map(x=><option key={x} value={x}>{x}</option>)}
            {c.syllabus && !syllabusOptions.includes(c.syllabus) && <option value={c.syllabus}>{c.syllabus}</option>}
          </select>
        </label>
        <label className="text-xs text-slate-600">Subject
          <select aria-label="Subject" className="mt-1 w-full rounded-md border p-2 text-sm" value={c.subject} disabled={!c.className} onChange={e=>setCombos(v=>v.map((x,j)=>j===i?{...x,subject:e.target.value,book:""}:x))}>
            <option value="">Select subject</option>{(subjectsByClass[c.className] || []).map(x=><option key={x} value={x}>{x}</option>)}
            {c.subject && !(subjectsByClass[c.className] || []).includes(c.subject) && <option value={c.subject}>{c.subject}</option>}
          </select>
        </label>
        <label className="text-xs text-slate-600">Book
          <select aria-label="Book" className="mt-1 w-full rounded-md border p-2 text-sm" value={c.book} disabled={!c.subject} onChange={e=>changeCombo(i,"book",e.target.value)}>
            <option value="">Select book</option>
            {(((dynamicSubjectOptions as any)[c.className] || []).map((x:any)=>String(x.value)).filter((v:string)=>v===c.subject || v.startsWith(`${c.subject} `))).map((x:string)=><option key={x} value={x}>{x}</option>)}
            {c.book && !(((dynamicSubjectOptions as any)[c.className] || []).map((x:any)=>String(x.value)).filter((v:string)=>v===c.subject || v.startsWith(`${c.subject} `))).includes(c.book) && <option value={c.book}>{c.book}</option>}
          </select>
        </label>
      </div><div className="mt-2 flex justify-between"><label className="text-xs"><input type="checkbox" checked={c.active !== false} onChange={e=>changeCombo(i,"active",e.target.checked)}/> Active combination</label><button onClick={()=>setCombos(v=>v.filter((_,j)=>j!==i))} className="text-xs text-red-600">Remove</button></div></div>)}</div></div>
      <div className="mt-5 flex justify-end gap-2"><button onClick={()=>setSelected(null)} className="rounded-md border px-4 py-2 text-sm">Cancel</button><button disabled={updateState.isLoading} onClick={save} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{updateState.isLoading ? "Saving…" : "Save changes"}</button></div>
    </section></div>}
  </main>;
}
