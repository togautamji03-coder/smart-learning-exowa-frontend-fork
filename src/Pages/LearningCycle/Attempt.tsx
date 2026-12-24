import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import UILayout from "@/UI/Elements/Layout";
import { apiUrl } from "@/config";
import { ErrorToaster } from "@/UI/Elements/Toast";

type Question = {
  questionNumber: number;
  question?: string;
  questionText?: string;
  text?: string;
  options?: any;
  choices?: Record<string, string>;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
};

const token = () => localStorage.getItem("token") || "";

export default function LearningCycleAttempt() {
  const { id = "", childId = "" } = useParams();
  const navigate = useNavigate();
  const cached = sessionStorage.getItem(`slc:${id}:${childId}`);
  const data = cached ? JSON.parse(cached) : null;
  const paper = data?.paper;
  const questions: Question[] = Array.isArray(paper?.questions) ? paper.questions : [];
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const options = (question: Question): string[] => {
    if (question.choices && typeof question.choices === "object") {
      return ["A", "B", "C", "D", "E"].map((key) => question.choices?.[key]).filter(Boolean) as string[];
    }
    if (Array.isArray(question.options)) {
      return question.options.map((item: any) => typeof item === "string" ? item : String(item?.option ?? item?.text ?? ""));
    }
    if (question.options && typeof question.options === "object") return Object.values(question.options).map(String);
    return [question.optionA, question.optionB, question.optionC, question.optionD].filter(Boolean) as string[];
  };

  const submit = async () => {
    if (Object.keys(answers).length !== questions.length) {
      ErrorToaster(`Please answer all ${questions.length} questions before submitting.`);
      return;
    }
    setBusy(true);
    try {
      // The backend derives the learner's Child profile from the authenticated
      // account. childId is retained in the route for parent-selected sessions,
      // but is never trusted for a child/student login.
      const payload = {
        childId,
        answers: Object.entries(answers).map(([questionNumber, option]) => ({
          questionNumber: Number(questionNumber),
          option,
        })),
        timeTaken: seconds,
      };
      const response = await fetch(`${apiUrl}/api/learning-cycle/${id}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Submission failed");
      setResult(body.data);
    } catch (error: any) {
      ErrorToaster(error?.message || "Unable to submit assessment");
    } finally {
      setBusy(false);
    }
  };

  if (!data || !paper) {
    return (
      <UILayout>
        <main className="mx-auto max-w-3xl p-6">
          <p>Assessment session not found. Please reopen it from your Papers page.</p>
          <button onClick={() => navigate("/papers")} className="mt-3 rounded bg-blue-700 px-4 py-2 text-white">Back to Papers</button>
        </main>
      </UILayout>
    );
  }

  return (
    <UILayout>
      <main className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
        <header>
          <h1 className="text-2xl font-bold">{paper.subject} — {paper.chapter_from}</h1>
          <p className="text-sm text-slate-600">Class {paper.className} · {paper.syllabus} · {questions.length} questions</p>
        </header>

        {result ? (
          <section className="rounded-xl border bg-white p-6">
            <h2 className="text-xl font-bold">Assessment Result</h2>
            <p className="mt-3 text-4xl font-bold text-blue-700">{result.attempt.accuracy}%</p>
            <p className="mt-2">Correct: {result.attempt.correct} · Incorrect: {result.attempt.wrong} · Attempted: {result.attempt.attempted}/{result.attempt.totalQuestions}</p>
            <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">{result.insights.nextAction}</p>
            <button onClick={() => navigate(`/papers/${paper._id}`)} className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-white">View Submitted Paper</button>
          </section>
        ) : (
          <>
            <div className="flex justify-between text-sm text-slate-500">
              <span>Answered {Object.keys(answers).length}/{questions.length}</span>
              <span>Time: {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>
            </div>
            {questions.map((question, index) => {
              const number = Number(question.questionNumber) || index + 1;
              return (
                <section key={number} className="rounded-xl border bg-white p-4">
                  <p className="font-semibold">Q{number}. {question.question || question.questionText || question.text || "Question text unavailable"}</p>
                  <div className="mt-3 grid gap-2">
                    {options(question).map((option, optionIndex) => {
                      const value = String.fromCharCode(65 + optionIndex);
                      const label = /^[A-E][).:]\s*/.test(option) ? option : `${value}. ${option}`;
                      return (
                        <label key={optionIndex} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 ${answers[number] === value || answers[number] === option ? "border-blue-500 bg-blue-50" : ""}`}>
                          <input type="radio" name={`question-${number}`} checked={answers[number] === value || answers[number] === option} onChange={() => setAnswers((previous) => ({ ...previous, [number]: value }))} />
                          <span>{label}</span>
                        </label>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            <button disabled={busy || questions.length === 0} onClick={submit} className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50">
              {busy ? "Submitting…" : "Submit Assessment"}
            </button>
          </>
        )}
      </main>
    </UILayout>
  );
}
