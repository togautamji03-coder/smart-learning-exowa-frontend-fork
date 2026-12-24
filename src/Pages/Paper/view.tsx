import UILayout from "@/UI/Elements/Layout";
import ViewHeader from "@/UI/Container/ViewHeader";
import {
  useGetSinglePaperQuery,
  useAssignPaperMutation,
  useGenerateNewOTPMutation,
} from "@/service/paper";
import { useGetChildrenListQuery, useGetChildDashboardQuery } from "@/service/children";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { CheckCircleIcon, ClipboardPaste, XCircleIcon, BookOpen } from "lucide-react";
import { useEffect, useState } from "react";
import UIButton from "@/UI/Elements/Button";
import UISelect from "@/UI/Elements/Select";
import { ErrorToaster, SuccessToaster } from "@/UI/Elements/Toast";
import { BaseURL } from "../../config";
import api from "@/service/api";

const PaperView = () => {
  const param = useParams();
  const location = useLocation().pathname.split("/").filter(Boolean)[0];
  const { id } = param;
  const [generateNewOTP] = useGenerateNewOTPMutation();
  const navigate = useNavigate();
  const [assignPaper] = useAssignPaperMutation();
  const [urlDate, setUrlUpdate] = useState(false);
  const {
    currentData: singlePaper,
    refetch: DetailRefetch,
    isLoading: paperLoading,
    isFetching: paperFetching,
    isSuccess: paperLoadSucceeded,
    isError: paperLoadFailed,
  } = useGetSinglePaperQuery(id, {
    skip: !id,
    // Always revalidate on entry. A cached Paper can briefly contain the
    // pre-submission snapshot; do not render action buttons from that snapshot.
    refetchOnMountOrArgChange: true,
  });

  const storedUser = (() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); }
    catch { return null; }
  })();
  // Child credentials are issued against a dedicated User(role=child) account.
  // Resolve the role from every persisted auth source because older sessions may
  // not have the full user object in localStorage.
  const tokenRole = (() => {
    try {
      const token = localStorage.getItem("token") || "";
      const payload = token.split(".")[1];
      if (!payload) return "";
      const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(normalized)).role || "";
    } catch { return ""; }
  })();
  const loggedInRole = (localStorage.getItem("role") || storedUser?.role || tokenRole || "").toLowerCase();
  const isChildLogin = loggedInRole === "child" || loggedInRole === "student";
  const loggedInChild = storedUser?.childProfile;
  const localChildId = typeof loggedInChild === "string" ? loggedInChild : loggedInChild?._id;
  const localChildName = typeof loggedInChild === "object" ? loggedInChild?.name : storedUser?.name;
  // This endpoint derives the child ID from the authenticated token on the server.
  // It is the source of truth; the learner never has to choose their own profile.
  const { data: ownChildDashboard } = useGetChildDashboardQuery(undefined, { skip: !isChildLogin });
  const loggedInChildId = localChildId || ownChildDashboard?.data?.child?._id || "";
  const loggedInChildName = localChildName || ownChildDashboard?.data?.child?.name || storedUser?.name;
  const { data: children, refetch } = useGetChildrenListQuery({}, { skip: isChildLogin });
  useEffect(() => {
    if (!isChildLogin) refetch();
  }, [refetch, isChildLogin]);

  useEffect(() => {
    DetailRefetch();
  }, [urlDate]);

  // API responses may be wrapped once or twice by the shared response helper.
  // Normalize the payload so Learning Cycle questions are not silently hidden.
  const paperData = singlePaper?.data?.data || singlePaper?.data || singlePaper || {};
  const questions = Array.isArray(paperData?.questions) ? paperData.questions : [];
  const paperAnswers = Array.isArray(paperData?.answers) ? paperData.answers : [];
  const completionId = paperData?.learningCycleCompletionId?._id
    || paperData?.learningCycleCompletionId
    || paperData?.completion?._id
    || paperData?.completionId;
  const isLearningCyclePaper = paperData?.generationSource === "learning_cycle"
    || paperData?.paperType === "LearningCycle"
    || Boolean(completionId);
  const [learningCycleAssessment, setLearningCycleAssessment] = useState<any>(null);
  // Keep the detail page in a neutral loading state until the paper type and,
  // for child logins, the student's Learning Cycle attempt have both resolved.
  // This prevents the non-submitted controls from flashing before the attempt
  // status arrives.
  const [learningCycleAssessmentLoading, setLearningCycleAssessmentLoading] = useState(true);
  const [learningCycleAssessmentError, setLearningCycleAssessmentError] = useState("");

  // A Learning Cycle paper is a shared question source. Its submitted answers
  // belong to the authenticated student's LearningCycleAttempt, not Paper.answers.
  // Load that attempt using the logged-in student's token; never ask the student
  // to select their own profile or read another student's answers.
  useEffect(() => {
    let active = true;
    const loadOwnAttempt = async () => {
      if (!isLearningCyclePaper || !completionId || !isChildLogin) {
        setLearningCycleAssessment(null);
        setLearningCycleAssessmentError("");
        return;
      }
      setLearningCycleAssessmentLoading(true);
      setLearningCycleAssessmentError("");
      try {
        const response = await api.get(`/learning-cycle/${completionId}/assessment`);
        if (active) setLearningCycleAssessment(response?.data?.data || response?.data || null);
      } catch (error: any) {
        if (active) {
          setLearningCycleAssessment(null);
          setLearningCycleAssessmentError(error?.response?.data?.message || "Unable to load your submitted attempt.");
        }
      } finally {
        if (active) setLearningCycleAssessmentLoading(false);
      }
    };
    loadOwnAttempt();
    return () => { active = false; };
  }, [isLearningCyclePaper, completionId, isChildLogin]);

  const attemptStatus = String(learningCycleAssessment?.attempt?.status || "");
  const learningCycleSubmitted = ["Submitted", "Evaluated"].includes(attemptStatus);
  const answers = isLearningCyclePaper
    ? (learningCycleSubmitted ? (learningCycleAssessment?.attempt?.answers || []) : [])
    : paperAnswers;
  const OTP = paperData?.otp;
  const QuestionURL = paperData?.url;
  const childName = paperData?.children?.name || learningCycleAssessment?.child?.name || loggedInChildName || "";
  const childGrade = paperData?.children?.grade || "";
  const [copied, setCopied] = useState(false);
  const [showMessage, setShowMessage] = useState(false);

  console.log('childName >>> ', singlePaper?.data);
  

  const totalMarks = questions.length;
  const obtainedMarks = answers.reduce((score, answer) => {
    const question = questions.find(
      (q) => q.questionNumber === answer.questionNumber
    );

    if (answer.option === "E") {
      return score;
    }

    if (question?.correctAnswer === answer.option) {
      return score + 1;
    }

    return score - 2;
  }, 0);

  const percentage = Math.max(0, (obtainedMarks / totalMarks) * 100).toFixed(2);

  // Hooks must remain at the top level of PaperView. Previously these hooks
  // lived inside renderQuestions(), which is conditionally invoked while the
  // Learning Cycle assessment loads and caused React error #300.
  const [selectedChild, setSelectedChild] = useState(isChildLogin ? (loggedInChildId || "") : "");
  const [generatedLink, setGeneratedLink] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [childOptions, setChildOptions] = useState<any[]>([]);
  const [showPopup, setShowPopup] = useState(false);
  const [showGeneratedLink, setShowGeneratedLink] = useState(false);

  useEffect(() => {
    if (isChildLogin) { setSelectedChild(loggedInChildId || ""); return; }
    const options = children?.data?.map((child) => ({
      label: child.name,
      value: child._id,
    })) || [];
    setChildOptions(options);
  }, [children?.data, isChildLogin, loggedInChildId]);

  const renderQuestions = () => {

    const handleCopyOtp = () => {
      if (OTP) {
        navigator.clipboard.writeText(OTP);
        setShowMessage(true);
        setTimeout(() => setShowMessage(false), 1000);
      }
    };

    const handleSelectChange = (value) => {
      setSelectedOption(value);
      setSelectedChild(value);
    };

    const handleGenerateLink = async () => {
      if (!selectedChild) {
        setShowPopup(true);
        return;
      }
      
      const newUrl = `${BaseURL}/#/auth/answer/${id}`;
      await assignPaper({
        childId: selectedChild,
        paperId: id,
        url: newUrl,
        isPractice: false,
      }).unwrap();
      DetailRefetch();
      setGeneratedLink(newUrl);
      setUrlUpdate(true);
      setShowGeneratedLink(true);
    };

    const handleCopy = () => {
      navigator.clipboard.writeText(QuestionURL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    };

    const handleAddChild = () => {
      navigate("/children");
    };

    const handleGenerateOTP = async () => {
      try {
        await generateNewOTP(id).unwrap();
        DetailRefetch();
        SuccessToaster("OTP Generated Successfully");
      } catch (error) {
        ErrorToaster("OTP Generation Failed");
      }
    };

    const handlePractice = () => {
      // Learning Cycle papers are shared question sources. Route the logged-in
      // child directly to the child-scoped assessment flow before checking any
      // locally cached profile ID; the backend resolves the profile from auth.
      if (isLearningCyclePaper) {
        if (!completionId) {
          ErrorToaster("This Learning Cycle paper is missing its assessment link. Please ask the teacher to reopen or regenerate the Learning Cycle.");
          return;
        }
        navigate(`/learning-cycle/${completionId}/select-student`);
        setShowGeneratedLink(false);
        return;
      }

      if (!selectedChild) {
        if (isChildLogin) {
          ErrorToaster("Your student profile is still loading or is not linked to this login. Please refresh once or contact your parent.");
          return;
        }
        setShowPopup(true);
        return;
      }

      const newURL = `/student-answer/${id}`;
      navigate(newURL);
      assignPaper({
        childId: selectedChild,
        paperId: id,
        url: newURL,
        isPractice: true,
      }).unwrap().then(() => {
        DetailRefetch();
      }).catch((error: any) => {
        ErrorToaster(error?.data?.message || "Unable to assign this paper for practice.");
      });

      setShowGeneratedLink(false);
    };

    const selectedChildName = childOptions?.find(
      (option) => option.value === selectedChild
    )?.label;

    return (
      <div className="space-y-4">
        {/* Generate Link and OTP Section */}
        <div className="mb-6">
          {!isChildLogin && children?.data?.length === 0 ? (
            <div className="p-4">
              <UIButton size="lg" onClick={handleAddChild} className="w-full">
                Don't Have a Child? Add One.
              </UIButton>
            </div>
          ) : (
            answers.length === 0 && (
              <div className="p-4 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  <div className="flex-1">
                    {isChildLogin ? (
                      <p className="text-sm text-gray-600 mt-2">
                        Logged in as: <span className="font-bold text-blue-600">{loggedInChildName || "Child Account"}</span>
                      </p>
                    ) : (
                      <>
                        <UISelect
                          label="Select A Child"
                          options={childOptions}
                          placeholder="Choose an option"
                          value={selectedOption}
                          onChange={handleSelectChange}
                        />
                        {selectedChildName && (
                          <p className="text-sm text-gray-600 mt-2">
                            Selected Child:{" "}
                            <span className="font-bold text-blue-600">{selectedChildName}</span>
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <div className="">
                    <UIButton
                      variant="sky"
                      size="md"
                      onClick={handleGenerateLink}
                      className="w-full md:w-auto block my-2"
                    >
                      Assign Question to Child
                    </UIButton>
                    <UIButton
                      variant="sky"
                      size="md"
                      onClick={handlePractice}
                      className="w-full md:w-auto block my-2"
                    >
                      Do Practice
                    </UIButton>
                  </div>
                </div>

                {OTP ? (
                  <div className="flex items-center gap-4">
                    <UIButton
                      variant="sky"
                      size="lg"
                      className="w-full md:w-auto flex items-center justify-center gap-2"
                      onClick={handleCopyOtp}
                    >
                      Copy OTP: <span className="text-center">({OTP})</span>
                      <ClipboardPaste width={20} />
                    </UIButton>

                    {showMessage && (
                      <span className="text-green-500">Copied !!!</span>
                    )}
                  </div>
                ) : (
                  <UIButton
                    variant="destructive"
                    size="lg"
                    className="w-full md:w-auto flex items-center justify-center gap-2"
                    onClick={handleGenerateOTP}
                  >
                    Generate OTP
                  </UIButton>
                )}

                {showGeneratedLink && QuestionURL && (
                  <div className="p-4 border rounded-md bg-gray-50 relative">
                    <p className="font-semibold text-gray-700 text-sm md:text-base">
                      Generated Link:{" "}
                      <span className="text-green-600 text-xs md:text-sm">
                        (only valid for selected child) (Name:{" "}
                        {selectedChildName || childName})
                      </span>
                    </p>
                    <div className="flex flex-col md:flex-row md:justify-between items-start md:items-center mt-2">
                      <p className="text-blue-600 text-sm break-all">
                        {QuestionURL}
                      </p>
                      <ClipboardPaste
                        onClick={handleCopy}
                        className="cursor-pointer mt-2 md:mt-0"
                        width={20}
                      />

                      {copied && (
                        <span className="text-green-500 absolute top-[125px] sm:top-[20px] right-[8px]">
                          Copied !!!
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>

        {/* Questions */}
        {answers.length === 0
          ? questions.map((question) => (
              <div
                key={question.questionNumber}
                className="p-4 rounded-md bg-white"
              >
                <h2 className="text-base md:text-lg font-bold break-words">
                  Question {question.questionNumber}: {question.question}
                </h2>
                <div className="mt-2 md:mt-4 space-y-2">
                  {Object.entries(question.choices).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex items-center space-x-2 md:space-x-3"
                    >
                      <span className="font-medium">{key}:</span>
                      <span className="text-sm md:text-base break-words">
                        {String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          : questions.map((question) => {
              const userAnswer = answers.find(
                (answer) => answer.questionNumber === question.questionNumber
              );

              return (
                <div
                  key={question.questionNumber}
                  className="p-4 rounded-md bg-white"
                >
                  <h2 className="text-base md:text-lg font-bold break-words">
                    Question {question.questionNumber}: {question.question}
                  </h2>
                  <div className="mt-2 md:mt-4 space-y-2">
                    {Object.entries(question.choices).map(([key, value]) => {
                      const isCorrect = key === question.correctAnswer;
                      const isUserAnswer = userAnswer?.option === key;

                      return (
                        <div
                          key={key}
                          className={`flex items-center space-x-2 md:space-x-3 ${
                            isUserAnswer
                              ? isCorrect
                                ? "text-green-600"
                                : "text-red-600"
                              : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isUserAnswer}
                            readOnly
                            className="h-4 w-4 accent-blue-600"
                          />
                          <span className="font-medium">{key}:</span>
                          <span className="text-sm md:text-base break-words">
                            {String(value)}
                          </span>
                          {isUserAnswer &&
                            (isCorrect ? (
                              <CheckCircleIcon className="h-5 w-5 text-green-600" />
                            ) : (
                              <XCircleIcon className="h-5 w-5 text-red-600" />
                            ))}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2 md:mt-4 text-blue-600 font-semibold text-sm md:text-base">
                    Correct Answer: {question.correctAnswer}
                  </div>
                </div>
              );
            })}
        {/* The Popup/Modal component */}
        {showPopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900 bg-opacity-50 transition-opacity">
            <div className="bg-white p-6 rounded-lg shadow-xl max-w-sm w-full mx-4 relative">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-800">
                  Selection Required
                </h3>
                <button
                  onClick={() => setShowPopup(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Close popup"
                >
                  <XCircleIcon size={24} />
                </button>
              </div>
              <p className="text-gray-600 mb-6">
                {isChildLogin ? "Your child login is not linked to a Child Profile. Please contact your parent." : "Please select a child from the dropdown menu first."}
              </p>
              <div className="flex justify-end">
                <UIButton onClick={() => setShowPopup(false)}>
                  Got it
                </UIButton>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const AnswerURL = `${BaseURL}/#/auth/result/${id}`;
  const handleCopyAnswer = () => {
    navigator.clipboard.writeText(AnswerURL);
    setCopied(true);
    setTimeout(() => setCopied(false), 1000);
  };

  return (
    <UILayout>
      <div className="p-4 md:p-6">
        <ViewHeader heading="Question Detail" backUrl="/papers" />
      </div>
      <div className="flex flex-col md:flex-row px-4 md:px-12 py-4 space-y-6 md:space-y-0 md:space-x-8">
        <div className="w-full md:w-3/5">
          {answers?.length > 0 && location === "papers" && (
            <div className="border border-dark p-4 md:p-6 rounded-lg shadow mb-3 relative">
              <div className="flex flex-col md:flex-row md:justify-between items-start md:items-center">
                <p className="text-blue-600 py-2 text-sm md:text-base break-all">
                  {AnswerURL}
                </p>
                <ClipboardPaste
                  onClick={handleCopyAnswer}
                  className="cursor-pointer mt-2 md:mt-0"
                  width={20}
                />
              </div>
              {copied && (
                <span className="absolute top-[-28px] right-0 bg-green-500 text-white text-xs px-2 py-1 rounded shadow">
                  Copied!
                </span>
              )}
            </div>
          )}
          <div className="border border-dark p-4 md:p-6 rounded-lg shadow">
            {paperLoading || paperFetching || !paperLoadSucceeded || !singlePaper || (isLearningCyclePaper && isChildLogin && (learningCycleAssessmentLoading || (!learningCycleAssessment && !learningCycleAssessmentError))) ? (
              <p className="py-8 text-center text-sm text-gray-500">Loading paper and checking submission status…</p>
            ) : paperLoadFailed ? (
              <p className="py-8 text-center text-sm text-red-600">Unable to load this paper. Please refresh and try again.</p>
            ) : isLearningCyclePaper && isChildLogin && learningCycleAssessmentError ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {learningCycleAssessmentError}
              </div>
            ) : renderQuestions()}
          </div>
        </div>

        {/* Result Summary */}
        {answers?.length > 0 && (!isLearningCyclePaper || learningCycleSubmitted) && (
          <div className="w-full md:w-1/3">
            <div className="border border-dark shadow rounded-lg p-4 md:p-6">
              <h3 className="text-lg md:text-xl font-bold text-center text-gray-800 border-b pb-3 mb-4">
                Result Summary
              </h3>
              <div className="space-y-3 md:space-y-4 text-sm md:text-base">
                <div className="flex justify-between">
                  <span className="text-gray-600">Children Name:</span>
                  <span className="font-semibold text-gray-800 break-words">
                    {childName || "Solved By User"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Questions:</span>
                  <span className="font-semibold text-gray-800">
                    {totalMarks}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Marks Obtained:</span>
                  <span
                    className={`font-semibold ${
                      obtainedMarks >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {obtainedMarks}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Percentage:</span>
                  <span
                    className={`font-semibold ${
                      obtainedMarks >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {percentage}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Grade:</span>
                  <span className="font-semibold text-purple-600">
                    {childGrade || "Nill"}
                  </span>
                </div>
              </div>
              
              {/* Learning is available only after the learner has submitted the paper. */}
              {(!isLearningCyclePaper || learningCycleSubmitted) && <div className="mt-6 pt-4 border-t border-gray-200">
                <UIButton
                  variant="outline"
                  size="lg"
                  onClick={() => navigate(`/papers/learning/${id}`)}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <BookOpen size={20} />
                  View Learning Content
                </UIButton>
              </div>}
            </div>
          </div>
        )}
      </div>
    </UILayout>
  );
};

export default PaperView;
