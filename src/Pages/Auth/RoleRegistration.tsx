import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthWrapper from "./Wrapper";
import { useRegisterParentMutation, useRegisterTeacherMutation } from "@/service/hierarchy";

type Props = { role: "teacher" | "parent" };

export default function RoleRegistration({ role }: Props) {
  const isTeacher = role === "teacher";
  const [registerTeacher, teacherState] = useRegisterTeacherMutation();
  const [registerParent, parentState] = useRegisterParentMutation();
  const isLoading = isTeacher ? teacherState.isLoading : parentState.isLoading;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bio, setBio] = useState("");
  const [grades, setGrades] = useState("6, 7, 8, 9, 10, 11, 12");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setSuccess("");
    if (password.length < 8) return setError("Password kam se kam 8 characters ka hona chahiye.");
    if (password !== confirmPassword) return setError("Password aur confirm password match nahi kar rahe.");
    try {
      const payload = { name: name.trim(), email: email.trim().toLowerCase(), mobile: mobile.trim(), password };
      const result = isTeacher
        ? await registerTeacher({ ...payload, bio: bio.trim(), grades: grades.split(",").map(x => x.trim()).filter(Boolean) }).unwrap()
        : await registerParent(payload).unwrap();
      setSuccess(result?.message || "Registration successful.");
      setTimeout(() => navigate("/auth/login"), 1800);
    } catch (e: any) {
      setError(e?.data?.message || "Registration nahi ho paya. Please dobara try karein.");
    }
  };

  const fieldClass = "w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
  const labelClass = "mb-1 block text-sm font-medium text-gray-700";

  return (
    <AuthWrapper title={isTeacher ? "Teacher Registration" : "Parent Registration"}>
      <div className="mb-5 text-sm text-gray-600">
        {isTeacher ? "Exowa par teacher account banayein. Admin approval ke baad aap sign in kar sakenge." : "Exowa par parent account banayein aur apne bachche ki learning journey manage karein."}
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div><label className={labelClass}>Full name *</label><input className={fieldClass} value={name} onChange={e => setName(e.target.value)} autoComplete="name" required maxLength={100} /></div>
        <div><label className={labelClass}>Email address *</label><input className={fieldClass} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></div>
        <div><label className={labelClass}>Mobile number</label><input className={fieldClass} type="tel" value={mobile} onChange={e => setMobile(e.target.value)} autoComplete="tel" /></div>
        {isTeacher && <><div><label className={labelClass}>Grades / Classes you teach</label><input className={fieldClass} value={grades} onChange={e => setGrades(e.target.value)} placeholder="6, 7, 8, 9, 10" /></div><div><label className={labelClass}>Short profile (optional)</label><textarea className={fieldClass} rows={3} value={bio} onChange={e => setBio(e.target.value)} /></div></>}
        <div><label className={labelClass}>Password * (minimum 8 characters)</label><input className={fieldClass} type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required /></div>
        <div><label className={labelClass}>Confirm password *</label><input className={fieldClass} type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} autoComplete="new-password" required /></div>
        {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {success && <div role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success} Redirecting to sign in…</div>}
        <button type="submit" disabled={isLoading} className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{isLoading ? "Submitting…" : isTeacher ? "Submit teacher registration" : "Create parent account"}</button>
      </form>
      <p className="mt-5 text-sm text-gray-600">Already have an account? <Link className="font-semibold text-blue-700" to="/auth/login">Sign in</Link></p>
      <p className="mt-2 text-sm text-gray-600">{isTeacher ? "Are you a parent? " : "Are you a teacher? "}<Link className="font-semibold text-blue-700" to={isTeacher ? "/parent/register" : "/teacher/register"}>{isTeacher ? "Parent registration" : "Teacher registration"}</Link></p>
    </AuthWrapper>
  );
}
