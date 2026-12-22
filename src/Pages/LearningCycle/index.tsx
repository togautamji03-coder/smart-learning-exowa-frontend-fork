import { useEffect, useMemo, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useGetChildrenListQuery } from "@/service/children";
import { useGetChildrenListClassQuery } from "@/service/paper";
import { useGetSubjectOptionsMutation } from "@/service/subject";
import { useGetSyllabusOptionsMutation } from "@/service/syllabus";
import { apiUrl } from "@/config";
import UILayout from "@/UI/Elements/Layout";
import DynamicForm from "@/UI/Form/DynamicForm";
import { fields as paperFields, schema as paperSchema } from "@/Pages/Paper/config";
import { BookOpenCheck, Bell, RefreshCw, ExternalLink, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ErrorToaster, SuccessToaster } from "@/UI/Elements/Toast";

type Child = { _id: string; name: string; grade: string; topics?: string[] };
type TeachingCombination = { className: string; syllabus: string; subject: string; book: string; active?: boolean };
type CycleRecord = { _id: string; child?: Child; subject: string; book?: string; syllabus: string; chapter: string; status: string; generationError?: string; insights?: { totalQuestions: number; attempted: number; correct: number; wrong: number; accuracy: number; nextAction: string }; paper?: { _id: string; questions?: unknown[] }; createdAt: string };
type LearningCycleForm = { class: string; syllabus: string; topics: string; subject: string; chapter_from: string; language: string; no_of_question: string; confidence: string; remarks: string };
const token = () => localStorage.getItem("token") || "";

const LearningCycle = () => {
  const navigate = useNavigate();
  const { data: childrenResponse, isLoading: childrenLoading } = useGetChildrenListQuery({ page: 1, pageSize: 1000, search: "", filter: {}, sorting: {} });
  const role = localStorage.getItem("role") || "";
  const [teacherStudents, setTeacherStudents] = useState<Child[]>([]);
  const [teachingCombinations, setTeachingCombinations] = useState<TeachingCombination[]>([]);
  const children: Child[] = role === "teacher" ? teacherStudents : (Array.isArray(childrenResponse?.data) ? childrenResponse.data : []);
  const { data: childrenListClass } = useGetChildrenListClassQuery({});
  const [records, setRecords] = useState<CycleRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [retrying, setRetrying] = useState("");
  const [currentClass, setCurrentClass] = useState<string | null>(null);
  const [currentSubject, setCurrentSubject] = useState<string | null>(null);
  const [currentSyllabus, setCurrentSyllabus] = useState<string | null>(null);
  const [currentTopics, setCurrentTopics] = useState<{ value: string; label: string }[]>([]);
  const methods = useForm<LearningCycleForm>({ resolver: yupResolver(paperSchema) as Resolver<LearningCycleForm>, defaultValues: { class: "", syllabus: "CBSE", topics: "", subject: "", chapter_from: "", language: "English", no_of_question: "10", confidence: "", remarks: "" } });
  const selectedTopic = methods.watch("topics");
  const [notice, setNotice] = useState("");
  const basePaperFields = paperFields(useGetSubjectOptionsMutation, useGetSyllabusOptionsMutation, currentClass, setCurrentClass, currentSubject, setCurrentSubject, currentSyllabus, setCurrentSyllabus, children, childrenListClass, selectedTopic, currentTopics, setCurrentTopics);
  const activeCombos = teachingCombinations.filter(x => x.active !== false);
  const formFields = [
    ...basePaperFields.map((field: any) => {
      if (role !== "teacher") return field;
      if (field.name === "class") return { ...field, options: [...new Set(activeCombos.map(x => x.className))].map(x => ({ value: x, label: `Class ${x}` })) };
      if (field.name === "syllabus") return { ...field, fetchData: undefined, options: [...new Set(activeCombos.filter(x => !currentClass || x.className === currentClass).map(x => x.syllabus))].map(x => ({ value: x, label: x })) };
      if (field.name === "topics") return { ...field, options: [...new Set(activeCombos.filter(x => (!currentClass || x.className === currentClass) && (!currentSyllabus || x.syllabus === currentSyllabus)).map(x => x.subject))].map(x => ({ value: x, label: x })) };
      if (field.name === "subject") return { ...field, options: [...new Set(activeCombos.filter(x => (!currentClass || x.className === currentClass) && (!currentSyllabus || x.syllabus === currentSyllabus) && (!selectedTopic || x.subject === selectedTopic)).map(x => x.book))].map(x => ({ value: x, label: x })) };
      return field;
    }),
    { name: "confidence", label: "Chapter Confidence (Optional)", placeholder: "Select confidence", type: "select", options: [{ value: "", label: "Not specified" }, { value: "Easy", label: "Easy" }, { value: "Average", label: "Average" }, { value: "Difficult", label: "Difficult" }], fieldWrapperClassName: "col-span-6" },
    { name: "remarks", label: "Remarks (Optional)", placeholder: "Optional note", type: "textarea", fieldWrapperClassName: "col-span-12" },
  ];

  const loadRecords = async () => {
    setLoadingRecords(true);
    try {
      const response = await fetch(`${apiUrl}/api/learning-cycle`, { headers: { Authorization: `Bearer ${token()}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.message || "Unable to load records");
      setRecords(Array.isArray(payload?.data) ? payload.data : []);
    } catch (error: any) { ErrorToaster(error.message || "Unable to load Learning Cycle"); }
    finally { setLoadingRecords(false); }
  };
  useEffect(() => { loadRecords(); }, []);
  useEffect(() => {
    if (role !== "teacher") return;
    (async () => {
      try {
        const response = await fetch(`${apiUrl}/api/hierarchy/teacher/profile`, { headers: { Authorization: `Bearer ${token()}` } });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.message || "Unable to load teaching combinations");
        setTeachingCombinations(Array.isArray(payload?.data?.teachingCombinations) ? payload.data.teachingCombinations.filter((x: TeachingCombination) => x.active !== false) : []);
      } catch (error: any) { ErrorToaster(error.message || "Unable to load teaching combinations"); }
    })();
  }, [role]);

  useEffect(() => {
    if (role !== "teacher") return;
    (async () => {
      try {
        const response = await fetch(`${apiUrl}/api/learning-cycle/students`, { headers: { Authorization: `Bearer ${token()}` } });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.message || "Unable to load assigned students");
        setTeacherStudents(Array.isArray(payload?.data) ? payload.data : []);
      } catch (error: any) { ErrorToaster(error.message || "Unable to load assigned students"); }
    })();
  }, [role]);

  const readyCount = useMemo(() => records.filter((r) => r.status === "Assessment Ready").length, [records]);
  const pendingCount = useMemo(() => records.filter((r) => r.status === "Generating" || r.status === "Generation Failed").length, [records]);

  const submit = async (formData: LearningCycleForm) => {
    if (role !== "teacher") { ErrorToaster("Only teachers can create Learning Cycle entries."); return; }
    if (!formData.class || !formData.topics || !formData.syllabus || !formData.subject || !formData.chapter_from || !formData.language || !formData.no_of_question) {
      ErrorToaster("Please complete all required fields.");
      return;
    }
    setSubmitting(true);
    try {
      const requestBody = {
        grade: formData.class,
        subject: formData.topics,
        book: formData.subject,
        syllabus: formData.syllabus,
        chapter: formData.chapter_from,
        language: formData.language,
        questionCount: formData.no_of_question,
        confidence: formData.confidence,
        remarks: formData.remarks,
      };
      const response = await fetch(`${apiUrl}/api/learning-cycle`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` }, body: JSON.stringify(requestBody) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.message || "Unable to generate assessment");
      SuccessToaster(payload?.message || "Chapter completed and assessment generated.");
      if (payload?.data?.status === "Assessment Ready") setNotice(`${payload.data.subject} – ${payload.data.chapter}: assessment is ready.`);
      await loadRecords();
      methods.reset({ class: "", syllabus: "CBSE", topics: "", subject: "", chapter_from: "", language: "English", no_of_question: "10", confidence: "", remarks: "" });
      setCurrentClass(null); setCurrentSubject(null); setCurrentSyllabus(null); setCurrentTopics([]);
    } catch (error: any) { ErrorToaster(error.message || "Something went wrong"); await loadRecords(); }
    finally { setSubmitting(false); }
  };


  const retry = async (id: string) => {
    setRetrying(id);
    try {
      const response = await fetch(`${apiUrl}/api/learning-cycle/${id}/retry`, { method: "POST", headers: { Authorization: `Bearer ${token()}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.message || "Retry failed");
      SuccessToaster("Assessment generated successfully."); await loadRecords();
    } catch (error: any) { ErrorToaster(error.message || "Retry failed"); }
    finally { setRetrying(""); }
  };

  return <UILayout>
    <div className="mx-auto max-w-6xl p-4 md:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl md:text-3xl font-bold text-slate-900">Smart Learning Cycle</h1><p className="mt-1 text-sm text-slate-600">{role === "teacher" ? "Create a teacher-owned Learning Cycle and assign its common assessment to your approved students." : "View Learning Cycle records and their assessment status."}</p></div>
        <button onClick={loadRecords} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><RefreshCw size={16}/> Refresh</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Chapter entries</p><p className="text-2xl font-bold">{records.length}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Assessments ready</p><p className="text-2xl font-bold text-emerald-700">{readyCount}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Generation pending / failed</p><p className="text-2xl font-bold text-amber-700">{pendingCount}</p></div>
      </div>

      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><Bell className="mr-2 inline" size={16}/>{notice}</div>}

      {role === "teacher" && <section className="rounded-xl border bg-white p-4 md:p-6 space-y-4">
        <div className="flex items-center gap-2"><BookOpenCheck className="text-blue-700"/><h2 className="text-lg font-semibold">Mark Chapter as Completed</h2></div>
        <p className="text-sm text-slate-500">Completion means the chapter has been studied. It does not mean mastery has already been achieved.</p>
        <DynamicForm
          fields={formFields}
          onSubmit={submit}
          useFormMethods={methods}
          showButton={false}
          beforeButtonComponent={<div className="col-span-12 flex flex-wrap items-center justify-between gap-3 border-t px-4 pt-4"><p className="max-w-xl text-xs text-slate-500">One common paper is generated per teacher, class, syllabus, subject, book and chapter. Each assigned student has an independent attempt.</p><button type="submit" disabled={submitting || childrenLoading || children.length === 0} className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{submitting ? <><Loader2 className="mr-2 inline animate-spin" size={16}/>Generating…</> : "Complete Chapter & Generate Paper"}</button></div>}
        />
        {children.length === 0 && !childrenLoading && <p className="text-sm text-amber-700">No approved student is assigned to your teacher account. Complete the teacher–student approval process first.</p>}
      </section>}

      <section className="rounded-xl border bg-white p-4 md:p-6">
        <h2 className="mb-4 text-lg font-semibold">Learning Cycle History & Notifications</h2>
        {loadingRecords ? <p className="text-sm text-slate-500">Loading records…</p> : records.length === 0 ? <p className="text-sm text-slate-500">No chapter completion entries yet.</p> : <div className="space-y-3">{records.map((record) => <div key={record._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div className="min-w-[220px] flex-1"><p className="font-semibold">{record.subject}{record.book ? ` · ${record.book}` : ""} · {record.chapter}</p><p className="text-sm text-slate-500">Grade {record.className || "-"} · {record.syllabus}</p><p className="mt-1 text-xs text-slate-500">{new Date(record.createdAt).toLocaleString()}</p>{record.status === "Generation Failed" && <p className="mt-1 text-xs text-red-600">{record.generationError || "Generation failed"}</p>}{record.insights && <div className="mt-2 rounded-md bg-slate-50 p-2 text-xs text-slate-700"><b>Learning Insight:</b> {record.insights.accuracy}% accuracy · {record.insights.correct}/{record.insights.attempted} correct attempted<p className="mt-1">{record.insights.nextAction}</p></div>}</div><div className="flex items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${record.status === "Assessment Ready" ? "bg-emerald-100 text-emerald-800" : record.status === "Generation Failed" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>{record.status}</span>{record.status === "Assessment Ready" && record.paper?._id && <button onClick={() => navigate(`/learning-cycle/${record._id}/select-student`)} className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">Open Paper <ExternalLink size={13}/></button>}{record.status === "Generation Failed" && <button disabled={retrying === record._id} onClick={() => retry(record._id)} className="rounded-lg border px-3 py-2 text-xs">{retrying === record._id ? "Retrying…" : "Retry generation"}</button>}</div></div>)}</div>}
      </section>
    </div>
  </UILayout>;
};
export default LearningCycle;
