//src/Pages/Paper/index.tsx
import ActionCell from "@/UI/Elements/Table/ActionCell";
import CustomTableWrapper from "@/UI/Container/CustomTableWrapper";
import UILayout from "@/UI/Elements/Layout";
import { setFormOpen } from "@/slice/layoutSlice";
import { useDispatch } from "react-redux";
import { useGetPaperListQuery } from "@/service/paper";
import { Plus, PlusIcon, ScanEye } from "lucide-react";
import UIButton from "@/UI/Elements/Button";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useLazyGetLearningVerificationQuery } from "@/service/learningVerification";
import api from "@/service/api";



/**
 * Shows R3 learning-verification progress for the questions the student
 * answered incorrectly. Correct and skipped questions are excluded.
 */
const PaperR3ProgressStatus = ({ paper }: { paper: any }) => {
  const [getVerificationStatus] = useLazyGetLearningVerificationQuery();
  const isLearningCycle = paper?.generationSource === "learning_cycle";
  const completionId =
    paper?.learningCycleCompletionId?._id ||
    paper?.learningCycleCompletionId ||
    paper?.completionId;
  const childId = paper?.children?._id || paper?.children;
  const role = (
    localStorage.getItem("role") ||
    JSON.parse(localStorage.getItem("user") || "{}")?.role ||
    ""
  ).toLowerCase();

  // Manual papers already carry answers on the Paper document. Learning Cycle
  // papers deliberately keep the shared Paper answer-free, so load the learner's
  // submitted attempt and normalize it into the same {questions, answers} shape.
  const [attemptData, setAttemptData] = useState<any>(null);
  const [attemptLoading, setAttemptLoading] = useState(isLearningCycle);

  useEffect(() => {
    let active = true;
    const loadAttempt = async () => {
      if (!isLearningCycle) {
        setAttemptData(null);
        setAttemptLoading(false);
        return;
      }
      if (!completionId) {
        setAttemptData(null);
        setAttemptLoading(false);
        return;
      }
      setAttemptLoading(true);
      try {
        const response = await api.get(`/learning-cycle/${completionId}/assessment`, {
          params: childId && !["child", "student"].includes(role) ? { childId } : undefined,
        });
        if (active) setAttemptData(response?.data?.data || null);
      } catch (error) {
        if (active) setAttemptData(null);
      } finally {
        if (active) setAttemptLoading(false);
      }
    };
    loadAttempt();
    return () => { active = false; };
  }, [isLearningCycle, completionId, childId, role]);

  const questions = isLearningCycle
    ? (attemptData?.paper?.questions || paper?.questions || [])
    : (Array.isArray(paper?.questions) ? paper.questions : []);
  const attemptStatus = String(attemptData?.attempt?.status || "");
  const attemptSubmitted = ["Submitted", "Evaluated"].includes(attemptStatus);
  const answers = isLearningCycle
    ? (attemptSubmitted && Array.isArray(attemptData?.attempt?.answers)
        ? attemptData.attempt.answers
        : [])
    : (Array.isArray(paper?.answers) ? paper.answers : []);

  // SAME manual-paper calculation: compare saved answer option with the
  // correct answer on the question, excluding skipped ("E") answers.
  const wrongQuestionNumbers = useMemo(() => {
    const wrong = answers.filter((answer: any) => {
      if (!answer || answer.option === "E" || answer.option === "") return false;
      const question = questions.find(
        (item: any) => Number(item.questionNumber) === Number(answer.questionNumber)
      );
      return Boolean(question) && String(question.correctAnswer).trim() !== String(answer.option).trim();
    });
    return [...new Set(wrong.map((answer: any) => Number(answer.questionNumber)))];
  }, [questions, answers]);

  const cacheKey = `exowa:r3-progress:${paper?._id || "unknown"}${isLearningCycle ? `:${childId || "learner"}` : ""}`;
  const readCachedProgress = () => {
    try {
      const saved = localStorage.getItem(cacheKey);
      if (!saved) return 0;
      const parsed = JSON.parse(saved);
      const cachedNumbers = Array.isArray(parsed?.verifiedQuestionNumbers)
        ? parsed.verifiedQuestionNumbers.map(Number)
        : [];
      return cachedNumbers.filter((number: number) => wrongQuestionNumbers.includes(number)).length;
    } catch {
      return 0;
    }
  };

  const [verifiedQuestions, setVerifiedQuestions] = useState(readCachedProgress);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadProgress = async () => {
      if (isLearningCycle && (attemptLoading || !attemptSubmitted)) {
        setVerifiedQuestions(0);
        setChecking(false);
        return;
      }
      if (!paper?._id || wrongQuestionNumbers.length === 0) {
        setVerifiedQuestions(0);
        setChecking(false);
        return;
      }

      // Keep the same cached-progress-first behaviour as Manual papers.
      try {
        const saved = localStorage.getItem(cacheKey);
        const cachedNumbers = saved
          ? JSON.parse(saved)?.verifiedQuestionNumbers
          : [];
        const cachedCount = Array.isArray(cachedNumbers)
          ? cachedNumbers.map(Number).filter((number: number) => wrongQuestionNumbers.includes(number)).length
          : 0;
        setVerifiedQuestions(cachedCount);
      } catch {
        setVerifiedQuestions(0);
      }

      setChecking(true);
      const results = await Promise.allSettled(
        wrongQuestionNumbers.map((questionNumber) =>
          getVerificationStatus({ paperId: paper._id, questionNumber }).unwrap()
        )
      );
      if (cancelled) return;

      const verifiedNumbers = results.flatMap((result, index) => {
        if (result.status !== "fulfilled") return [];
        const response: any = result.value;
        return response?.data?.status === "Completed" || response?.status === "Completed"
          ? [wrongQuestionNumbers[index]]
          : [];
      });

      // Do not overwrite cached progress if any status request failed.
      if (results.every((result) => result.status === "fulfilled")) {
        setVerifiedQuestions(verifiedNumbers.length);
        try {
          localStorage.setItem(
            cacheKey,
            JSON.stringify({ verifiedQuestionNumbers: verifiedNumbers, updatedAt: Date.now() })
          );
        } catch {
          // Continue rendering the live result if browser storage is unavailable.
        }
      }
      setChecking(false);
    };
    loadProgress();
    return () => { cancelled = true; };
  }, [
    paper?._id,
    wrongQuestionNumbers,
    getVerificationStatus,
    isLearningCycle,
    attemptLoading,
    attemptSubmitted,
    cacheKey,
  ]);

  if (isLearningCycle && attemptLoading) {
    return <span className="inline-flex min-w-[92px] justify-center rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">Loading...</span>;
  }
  if (isLearningCycle && !attemptSubmitted) {
    return <span className="inline-flex min-w-[92px] justify-center rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">Assessment Ready</span>;
  }

  const total = wrongQuestionNumbers.length;
  const verified = Math.min(verifiedQuestions, total);
  const percentage = total === 0 ? 100 : Math.round((verified / total) * 100);
  const statusText = total === 0 ? "No errors" : `${verified}/${total} Verified`;

  return (
    <span
      title={`${verified} of ${total} incorrectly answered questions verified${checking ? " · Refreshing" : ""}`}
      aria-label={`${percentage}% R3 verification progress: ${statusText}`}
      className="inline-flex min-w-[92px] justify-center rounded px-2 py-1 text-xs font-semibold text-white shadow-sm transition-colors"
      style={{
        background: `linear-gradient(to right, #16a34a 0%, #16a34a ${percentage}%, #ef4444 ${percentage}%, #ef4444 100%)`,
      }}
    >
      {statusText}
    </span>
  );
};

const LearningCycleLearningAction = ({ paper, onOpen }: { paper: any; onOpen: () => void }) => {
  const [submitted, setSubmitted] = useState(false);
  const [checking, setChecking] = useState(true);
  const completionId = paper?.learningCycleCompletionId?._id || paper?.learningCycleCompletionId || paper?.completionId;
  const childId = paper?.children?._id || paper?.children;
  const role = (localStorage.getItem("role") || JSON.parse(localStorage.getItem("user") || "{}")?.role || "").toLowerCase();

  useEffect(() => {
    let active = true;
    const checkAttempt = async () => {
      if (!completionId) { if (active) { setSubmitted(false); setChecking(false); } return; }
      try {
        const response = await api.get(`/learning-cycle/${completionId}/assessment`, {
          params: childId && !["child", "student"].includes(role) ? { childId } : undefined,
        });
        const status = response?.data?.data?.attempt?.status;
        if (active) setSubmitted(["Submitted", "Evaluated"].includes(String(status)));
      } catch {
        if (active) setSubmitted(false);
      } finally {
        if (active) setChecking(false);
      }
    };
    checkAttempt();
    return () => { active = false; };
  }, [completionId, childId, role]);

  return (
    <UIButton
      variant={submitted ? "sky" : "white"}
      size="xs"
      className="ml-3 rounded-full"
      onClick={onOpen}
      tooltipContent={submitted ? "Learning" : "Submit the assessment to unlock Learning"}
      disabled={checking || !submitted}
    >
      Learning
    </UIButton>
  );
};

const Papers = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [generationFilter, setGenerationFilter] = useState("");
  const useFilteredPaperListQuery = (args: any) => useGetPaperListQuery({ ...args, filter: { ...(args?.filter || {}), generationSource: generationFilter || undefined } });
  const paperTableColumns = [
    { header: "Generated By", class: "", accessor: "generationSource", cell: (info) => <span>{info.getValue() === "learning_cycle" ? "Learning Cycle" : "Manual"}</span>, cellClass: "text-black", headerClass: "" },
    {
      header: "Subject",
      class: "",
      enableSorting: true,
      accessor: "subject",
      cell: (info) => <span>{info.getValue()}</span>,
      cellClass: "text-black",
      headerClass: "text-center justify-center",
    },
    {
      header: "Children",
      class: "",
      accessor: "children",
      cell: (info) => <span>{info.getValue()?.name || '-'}</span>,
      cellClass: "text-black ",
      headerClass: "",
    },
    {
      header: "Class",
      class: "",
      accessor: "className",
      cell: (info) => <span>{info.getValue()}</span>,
      cellClass: "text-black ",
      headerClass: "",
    },
    {
      header: "Language",
      class: "",
      accessor: "language",
      cell: (info) => <span>{info.getValue()}</span>,
      cellClass: "text-black ",
      headerClass: "",
    },
    {
      header: "Chapter From",
      class: "",
      accessor: "chapter_from",
      cell: (info) => <span>{info.getValue()}</span>,
      cellClass: " text-black ",
      headerClass: "",
    },
   // {
     // header: "Chapter To",
      //class: "",
      //accessor: "chapter_to",
      //cell: (info) => <span>{info.getValue()}</span>,
      //cellClass: " text-black ",
      //headerClass: "",
    //},
   {
  header: "Status",
  accessor: "paperStatus",
  cell: (info) => <PaperR3ProgressStatus paper={info.row.original} />,
},
    {
      header: "OTP",
      class: "",
      accessor: "otp",
      cell: (info) => (
        <span>
          {info.getValue() ? (
            info.getValue()
          ) : (
            <span className=""> - - - - - </span>
          )}
        </span>
      ),
      cellClass: " text-black ",
      headerClass: "",
    },
    {
      header: "CreatedAt",
      class: "",
      accessor: "createdAt",
      cell: (info) => {
        const rawDate = info.getValue();
        if (!rawDate) return <span>-</span>; // Handle cases where date might be null or undefined

        try {
          const date = new Date(rawDate);
          // Check if the date is valid before formatting
          if (isNaN(date.getTime())) {
            return <span>Invalid Date</span>;
          }

          // Format the date to Indian Standard Time (IST)
          // Options for full date and time, adjust as needed
          const options: Intl.DateTimeFormatOptions = {
            year: "numeric",
            month: "numeric",
            day: "numeric",
            hour: "numeric",
            minute: "numeric",
            second: "numeric",
            hour12: true, // Use 12-hour clock with AM/PM
            timeZone: "Asia/Kolkata",
          };

          const formattedDate = date.toLocaleString("en-IN", options); // 'en-IN' for Indian locale formatting

          return <span>{formattedDate}</span>;
        } catch (error) {
          console.error("Error formatting date:", error);
          return <span>Error</span>; // Display an error if date parsing fails
        }
      },
      cellClass: "text-black ",
      headerClass: "",
    },
    {
      header: "Total Questions",
      class: "",
      accessor: "totalQuestions",
      cell: (info) => {
        const totalQuestions = info.row.original.questions?.length || 0;
        return <span>{totalQuestions}</span>;
      },
      cellClass: "text-black ",
      headerClass: "",
    },
    {
      header: "Creator",
      class: "",
      accessor: "author",
      cell: (info) => {
        const author = info.getValue()?.name || ' - ';
        return author ? <span>{author}</span> : <span> - </span>;
      },
      cellClass: "text-black ",
      headerClass: "",
    },
    {
      header: "Marks Obtained",
      class: "",
      accessor: "marksObtained",
      cell: (info) => {
        const { questions = [], answers = [] } = info.row.original;
        const obtainedMarks = answers.reduce((score, answer) => {
          const question = questions.find(
            (q) => q.questionNumber === answer.questionNumber
          );

          // If answer is "E" (no answer/skip), don't add or subtract marks
          if (answer.option === "E") {
            return score;
          }

          // If answer is correct, add 1 mark
          if (question?.correctAnswer === answer.option) {
            return score + 1;
          }

          // If answer is wrong, subtract 1 mark (negative marking)
          return score - 2;
        }, 0);
        return (
          <span
            className={obtainedMarks >= 0 ? "text-green-600" : "text-red-600"}
          >
            {obtainedMarks}
          </span>
        );
      },
      cellClass: "text-black ",
      headerClass: "",
    },
    {
      header: "Percentage",
      class: "",
      accessor: "percentage",
      cell: (info) => {
        const { questions = [], answers = [] } = info.row.original;
        const totalMarks = questions.length;
        const obtainedMarks = answers.reduce((score, answer) => {
          const question = questions.find(
            (q) => q.questionNumber === answer.questionNumber
          );

          // If answer is "E" (no answer/skip), don't add or subtract marks
          if (answer.option === "E") {
            return score;
          }

          // If answer is correct, add 1 mark
          if (question?.correctAnswer === answer.option) {
            return score + 1;
          }

          // If answer is wrong, subtract 1 mark (negative marking)
          return score - 2;
        }, 0);
        // Calculate percentage, ensuring it doesn't go below 0
        const percentage =
          totalMarks > 0
            ? Math.max(0, (obtainedMarks / totalMarks) * 100).toFixed(2)
            : "0.00";
        return (
          <span
            className={obtainedMarks >= 0 ? "text-green-600" : "text-red-600"}
          >
            {percentage}%
          </span>
        );
      },
      cellClass: "text-black ",
      headerClass: "",
    },
    {
      header: "actions",
      accessor: "available_actions",
      class: "flex justify-center",
      headerClass: "flex justify-center",
      cellClass: "flex justify-center",
      cell: ({ row }) => {
        const userRole = localStorage.getItem("role");
        const updatedRow = {
          ...row,
          original: {
            ...row.original,
            available_actions: {
              view: true,
              update: false,
              delete: userRole === "admin",
            },
          },
        };

        return (
          <ActionCell
            row={updatedRow}
            viewUrl="papers"
            formComponent="addPaper"
            deleteComponent={userRole === "admin" ? "deletePaper" : undefined}
            actionsConfig={[
              {
                renderComponent: (onClick: any) => (
                  <>
                    {updatedRow.original?.generationSource === "learning_cycle" ? (
                      <LearningCycleLearningAction paper={updatedRow.original} onOpen={onClick} />
                    ) : (
                      <UIButton
                        variant={!updatedRow.original?.otp ? "sky" : "white"}
                        size="xs"
                        className="ml-3 rounded-full"
                        onClick={onClick}
                        tooltipContent={"Learning"}
                        disabled={Boolean(updatedRow.original?.otp)}
                      >
                        Learning
                      </UIButton>
                    )}
                  </>
                ),
                onClick: () => {
                  const childId = row.original?.children?._id || row.original?.children;
                  const role = (localStorage.getItem("role") || "").toLowerCase();
                  const childQuery = childId && !["child", "student"].includes(role)
                    ? `?childId=${encodeURIComponent(String(childId))}`
                    : "";
                  navigate(`/papers/learning/${row.original._id}${childQuery}`);
                },
              },
            ]}
          />
        );
      },
    },
  ];

  const buttons = [
    {
      label: "Generate Mock Test",
      icon: <Plus />,
      onClick: () => dispatch(setFormOpen({ sheetComponent: "addPaper" })),
    },
  ];

  return (
      <UILayout>
        <h1 className="text-3xl font-semibold m-2 mx-4">{"Paper"}</h1>
        <div className="flex items-center justify-end gap-3 px-4 py-2">
          <label htmlFor="paper-source-filter" className="text-sm font-medium">Generated By</label>
          <select id="paper-source-filter" value={generationFilter} onChange={(event) => setGenerationFilter(event.target.value)} className="border rounded-md px-3 py-2 text-sm bg-white">
            <option value="">All Papers</option>
            <option value="manual">Manual</option>
            <option value="learning_cycle">Learning Cycle</option>
          </select>
        </div>
        <CustomTableWrapper
          fetchData={useFilteredPaperListQuery}
          columns={paperTableColumns}
          buttons={buttons}
        />
      </UILayout>
  );
};

export default Papers;
