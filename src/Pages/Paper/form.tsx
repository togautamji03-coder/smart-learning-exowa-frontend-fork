import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useAddPaperMutation, useGetChildrenListClassQuery } from "@/service/paper";
import { ErrorToaster, SuccessToaster } from "@/UI/Elements/Toast";
import { useGetSubjectOptionsMutation } from "@/service/subject";
import { useGetSyllabusOptionsMutation } from "@/service/syllabus";
import DynamicForm from "@/UI/Form/DynamicForm";
import FixedButtons from "@/UI/Form/FixedButton";
import SheetHeader from "@/UI/Sheet/header";
import UIButton from "@/UI/Elements/Button";
import { setRefresh } from "@/slice/layoutSlice";
import { useDispatch } from "react-redux";
import { yupResolver } from "@hookform/resolvers/yup";
import { fields, schema } from "./config"; // Assuming the config file is in the same directory
import { Loader } from "lucide-react";
import { useGetChildrenListQuery } from "@/service/children";
import { useNavigate } from "react-router-dom";
import { useMobileKeyboardPrevention } from "@/Hooks/useMobileKeyboardPrevention";
import { apiUrl } from "@/config";

type PaperFormProps = {
  handleCancel: () => void;
  sheet: { id?: string };
};

const PapersForm: React.FC<PaperFormProps> = ({ handleCancel, sheet }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  useMobileKeyboardPrevention(); // Add the hook to prevent keyboard on mobile
  const [data, setData] = useState({});
  const role = localStorage.getItem("role") || "";
  const [assignedStudents, setAssignedStudents] = useState<any[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  useEffect(() => {
    if (role !== "teacher") return;
    fetch(`${apiUrl}/api/learning-cycle/students`, { headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` } })
      .then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload?.message || "Unable to load assigned students"); return payload; })
      .then(payload => setAssignedStudents(Array.isArray(payload?.data) ? payload.data : []))
      .catch(error => ErrorToaster(error.message || "Unable to load assigned students"));
  }, [role]);
  const [createPaper, { isLoading: isCreateLoading }] = useAddPaperMutation();
  const [currentClass, setCurrentClass] = useState(null);
  const [currentSubject, setCurrentSubject] = useState(null);
  const [currentSyllabus, setCurrentSyllabus] = useState(null); // Add state for syllabus
  const [currentTopics, setCurrentTopics] = useState([]); // Add state for topics
  const { data: childrenListClass } = useGetChildrenListClassQuery({});

  const methods = useForm({
    resolver: yupResolver(schema),
  });
  const selectedTopic = methods.watch("topics");

  const onSubmit = async (formData) => {
    try {

      if (role !== "teacher") throw new Error("Only teachers can generate manual papers.");
      if (!selectedStudentIds.length) throw new Error("Select at least one assigned student.");
      const result = await createPaper({ ...formData, childIds: selectedStudentIds }).unwrap();
      SuccessToaster("Records Created Successfully");
      dispatch(setRefresh());
      navigate(`/papers/${result?.data?._id}`);
      handleCancel();
    } catch (error) {
      ErrorToaster(error?.data?.message || error?.message || "Something Went Wrong");
    }
  };

  const Footer = () => (
    <div className="flex justify-end mt-3 layout-container">
      <UIButton
        variant="outline"
        className="mr-4 rtl:ml-4"
        onClick={handleCancel}
      >
        {"Cancel"}
      </UIButton>
      <UIButton
        type="submit"
        onClick={methods.handleSubmit(onSubmit)}
        disabled={isCreateLoading}
      >
        {isCreateLoading ? (
          <>
            <Loader className="h-5 w-5 animate-spin" />
            <span className="mx-3">Loading...</span>
          </>
        ) : sheet?.id ? (
          "Save Changes"
        ) : (
          "Generate Test"
        )}
      </UIButton>
    </div>
  );
  const { data: childrenListData } = useGetChildrenListQuery({
    refetchOnMountOrArgChange: true,
  });

  return (
    <div className="">
      <SheetHeader title={"Generate Mock Test"} />
      <div className="layout-container h-[75vh] overflow-auto">
        <div className="mt-6">
          <div className="layout-container mt-6">
            <div className="grid md:grid-cols-1 grid-cols-1 gap-6">
              <div>
                {role === "teacher" && <section className="mb-5 rounded-lg border p-4">
                  <h3 className="mb-2 font-semibold">Assign paper to students</h3>
                  <p className="mb-3 text-xs text-slate-500">Only students with an approved teacher association are listed.</p>
                  {assignedStudents.length === 0 ? <p className="text-sm text-amber-700">No approved students are assigned to your account.</p> : <div className="grid gap-2 sm:grid-cols-2">{assignedStudents.map(student => <label key={student._id} className="flex items-center gap-2 rounded border p-2 text-sm"><input type="checkbox" checked={selectedStudentIds.includes(student._id)} onChange={event => setSelectedStudentIds(current => event.target.checked ? [...current, student._id] : current.filter(id => id !== student._id))}/><span>{student.name} — Class {student.grade}</span></label>)}</div>}
                </section>}
                {(!sheet.id || (sheet.id && Object.keys(data)).length > 0) && (
                  <DynamicForm
                    fields={fields(
                      useGetSubjectOptionsMutation,
                      useGetSyllabusOptionsMutation,
                      currentClass,
                      setCurrentClass,
                      currentSubject,
                      setCurrentSubject,
                      currentSyllabus, // Pass currentSyllabus
                      setCurrentSyllabus, // <-- Missing comma added here
                      childrenListData?.data,
                      childrenListClass,
                      selectedTopic,
                      currentTopics,
                      setCurrentTopics,
                    )}
                    fetchData={useGetChildrenListQuery}
                    onSubmit={(val) => {
                      setData({ ...data, ...val });
                    }}
                    useFormMethods={methods}
                    showButton={false}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <FixedButtons CustomComponent={Footer} nextLabel={""} prevLabel={""} />
    </div>
  );
};

export default PapersForm;
