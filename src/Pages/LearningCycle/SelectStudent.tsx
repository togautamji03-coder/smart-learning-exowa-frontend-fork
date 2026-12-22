import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import UILayout from "@/UI/Elements/Layout";
import { apiUrl } from "@/config";
import { ErrorToaster } from "@/UI/Elements/Toast";

type Student={_id:string;name:string;grade:string};
const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token") || ""}` });

export default function SelectStudent(){
 const {id=""}=useParams();
 const navigate=useNavigate();
 const [students,setStudents]=useState<Student[]>([]);
 const [selected,setSelected]=useState("");
 const [loading,setLoading]=useState(true);
 const [opening,setOpening]=useState(false);
 const autoOpened=useRef(false);
 const openingRef=useRef(false);
 const role=(localStorage.getItem("role") || JSON.parse(localStorage.getItem("user") || "{}")?.role || "").toLowerCase();
 const isChildLogin=role === "child" || role === "student";

 const openAssessment=useCallback(async(studentId:string)=>{
   if(!studentId || openingRef.current) return;
   openingRef.current=true;
   setOpening(true);
   try{
     const r=await fetch(`${apiUrl}/api/learning-cycle/${id}/assessment?childId=${encodeURIComponent(studentId)}`,{headers:authHeaders()});
     const p=await r.json();
     if(!r.ok) throw new Error(p.message||"Unable to open assessment");
     sessionStorage.setItem(`slc:${id}:${studentId}`,JSON.stringify(p.data));
     navigate(`/learning-cycle/${id}/attempt/${studentId}`,{replace:true});
   }catch(e:any){
     ErrorToaster(e.message||"Unable to open assessment");
     openingRef.current=false;
     setOpening(false);
   }
 },[id,navigate]);

 useEffect(()=>{
   let active=true;
   (async()=>{
     try{
       const r=await fetch(`${apiUrl}/api/learning-cycle/students`,{headers:authHeaders()});
       const p=await r.json();
       if(!r.ok) throw new Error(p.message||"Unable to load profiles");
       const available:Student[]=p.data||[];
       if(!active) return;
       setStudents(available);
       // A child/student login is already tied to exactly one child profile.
       // The backend scopes this endpoint to that authenticated child, so use
       // its returned profile directly without asking the learner to select it.
       if(isChildLogin){
         if(available.length===1){
           setSelected(available[0]._id);
           if(!autoOpened.current){ autoOpened.current=true; await openAssessment(available[0]._id); }
         } else if(available.length===0){
           ErrorToaster("This login is not linked to an active student profile.");
         } else {
           ErrorToaster("More than one student profile is linked to this login. Please contact support.");
         }
       }
     }catch(e:any){ if(active) ErrorToaster(e.message||"Unable to load profiles"); }
     finally{ if(active) setLoading(false); }
   })();
   return ()=>{active=false;};
 },[isChildLogin,openAssessment]);

 const openSelected=()=>openAssessment(selected);
 return <UILayout><main className="mx-auto max-w-xl space-y-4 p-5">
   {isChildLogin ? <><h1 className="text-2xl font-bold">Opening Your Assessment</h1><p className="text-sm text-slate-600">Your student profile is identified automatically from your login.</p>{loading||opening?<p>Loading your assessment…</p>:<p className="text-sm text-slate-500">If the assessment did not open, go back to Learning Cycle and try again.</p>}</> : <>
     <h1 className="text-2xl font-bold">Select Student Profile</h1>
     <p className="text-sm text-slate-600">Choose which child will attempt this common grade-level paper. Answers and results are kept separately for each child.</p>
     {loading?<p>Loading profiles…</p>:<>
       {students.length===0?<p className="text-sm text-amber-700">No eligible student profiles are available for this assessment.</p>:<>
         <select className="w-full rounded-lg border p-3" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select student</option>{students.map(s=><option key={s._id} value={s._id}>{s.name} — Class {s.grade}</option>)}</select>
         <button disabled={!selected||opening} onClick={openSelected} className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{opening?"Opening…":"Continue to Assessment"}</button>
       </>}
     </>}
   </>}
 </main></UILayout>;
}
