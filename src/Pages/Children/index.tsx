import ActionCell from "@/UI/Elements/Table/ActionCell";
import CustomTableWrapper from "@/UI/Container/CustomTableWrapper";
import UILayout from "@/UI/Elements/Layout";
import { setFormOpen, setRefresh } from "@/slice/layoutSlice";
import { useDispatch } from "react-redux";
import {
  useGetChildrenListQuery,
  useGetUserListQuery,
  useManageChildLoginMutation,
} from "@/service/children";
import { Plus } from "lucide-react";
import UIButton from "@/UI/Elements/Button";
import UIDialog from "@/UI/Elements/Dialog";
import DynamicForm from "@/UI/Form/DynamicForm";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useUpdateTopicLimitMutation } from "@/service/user";
import { SuccessToaster } from "@/UI/Elements/Toast";
import UIBadge from "@/UI/Elements/Badge";

const Departments = () => {
  const dispatch = useDispatch();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [childId, setChildId] = useState("");
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginChild, setLoginChild] = useState<any>(null);
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginActive, setLoginActive] = useState(true);
  const [loginSaving, setLoginSaving] = useState(false);
  const [manageChildLogin] = useManageChildLoginMutation();

  const [updateTopicLimit] =
    useUpdateTopicLimitMutation();

  const modalMethods = useForm({
    defaultValues: {
      topicLimit: "",
    },
  });

  const childrenTableColumns: ColumnDefinition<RowData>[] = [
    {
      header: "Name",
      class: "",
      accessor: "name",
      cell: (info) => <span>{info.getValue()}</span>,
      cellClass: "text-black",
      headerClass: "",
    },
    {
      header: "Parent",
      class: "",
      accessor: "owner",
      cell: (info) => <span>{info.getValue()?.name || "-"}</span>,
      cellClass: "",
      headerClass: "",
    },
    {
      header: "Age",
      class: "",
      accessor: "age",
      cell: (info) => <span>{info.getValue()}</span>,
      cellClass: "",
      headerClass: "",
    },
    {
      header: "Grade",
      class: "",
      accessor: "grade",
      cell: (info) => <span>{info.getValue()}</span>,
      cellClass: "",
      headerClass: "",
    },
    {
      header: "Topics",
      class: "",
      accessor: "topics",
      cell: (info) => {
        const topics = info.getValue();
        return (
          <div className="flex flex-wrap gap-2 justify-center">
            {Array.isArray(topics) && topics.length > 0 ? (
              topics.map((topic: string, index: number) => (
                <UIBadge key={index} colorStyle="blue" size="small">
                  {topic}
                </UIBadge>
              ))
            ) : (
              <span className="text-gray-400">No topics</span>
            )}
          </div>
        );
      },
      cellClass: "",
      headerClass: "w-1/4",
    },
    {
      header: "Topic Limit",
      class: "",
      accessor: "topicLimit",
      cell: (info) => <span>{info.getValue()}</span>,
      cellClass: "",
      headerClass: "",
    },
    {
      header: "Login Account",
      accessor: "loginAccount",
      cell: (info) => {
        const account = info.getValue();
        if (!account?.hasLogin) return <span className="text-amber-600 text-sm">Not created</span>;
        return (
          <div className="flex flex-col items-center gap-1">
            <span className="text-sm font-medium">{account.loginId}</span>
            <UIBadge colorStyle={account.isActive ? "green" : "red"} size="small">
              {account.isActive ? "Active" : "Disabled"}
            </UIBadge>
          </div>
        );
      },
      cellClass: "",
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
              view: false,
              update: true,
              delete: userRole === "admin",
            },
          },
        };

        return (
          <>
            <ActionCell
              row={updatedRow}
              viewUrl="children"
              formComponent="addChildren"
              deleteComponent={
                userRole === "admin" ? "deleteChildren" : undefined
              }
            />
            {userRole === "parent" && (
              <UIButton
                variant="sky"
                size="xs"
                className="ml-2 rounded-full"
                onClick={() => {
                  const child = row.original;
                  setLoginChild(child);
                  setChildId(child._id);
                  setLoginId(child.loginAccount?.loginId || "");
                  setLoginPassword("");
                  setLoginActive(child.loginAccount?.hasLogin ? child.loginAccount.isActive : true);
                  setIsLoginModalOpen(true);
                }}
              >
                {row.original.loginAccount?.hasLogin ? "Manage Login" : "Create Login"}
              </UIButton>
            )}
            {userRole === "admin" && (
              <UIButton
                variant="sky"
                size="xs"
                className="ml-3 rounded-full"
                tooltipContent={"View Details"}
                onClick={() => {
                  modalMethods.reset({ topicLimit: row.original.topicLimit });
                  setIsModalOpen(true);
                  setChildId(row.original._id);
                }}
              >
                Update Topics
              </UIButton>
            )}
          </>
        );
      },
    },
  ];

  const buttons = [
    {
      label: "Add New Children",
      icon: <Plus />,
      onClick: () => dispatch(setFormOpen({ sheetComponent: "addChildren" })),
    },
  ];

  const handleModalFormSubmit = async (modalValues) => {
    await updateTopicLimit({ id: childId, ...modalValues }).unwrap();
    SuccessToaster("Records Update Successfully");
    setIsModalOpen(false);
    dispatch(setRefresh());
  };

  const handleChildLoginSave = async () => {
    const normalizedLoginId = loginId.trim().toLowerCase();
    if (!/^[a-z0-9._-]{4,40}$/.test(normalizedLoginId)) {
      window.alert("Login ID 4-40 characters ka hona chahiye. Letters, numbers, dot, underscore aur hyphen allowed hain.");
      return;
    }
    if (!loginChild?.loginAccount?.hasLogin && loginPassword.length < 6) {
      window.alert("New Child Login ke liye minimum 6 characters ka password set karein.");
      return;
    }
    if (loginPassword && loginPassword.length < 6) {
      window.alert("Password minimum 6 characters ka hona chahiye.");
      return;
    }
    setLoginSaving(true);
    try {
      const payload: any = { id: childId, loginId: normalizedLoginId, isActive: loginActive };
      if (loginPassword) payload.password = loginPassword;
      await manageChildLogin(payload).unwrap();
      SuccessToaster(loginChild?.loginAccount?.hasLogin ? "Child login account updated successfully" : "Child login account created successfully");
      setIsLoginModalOpen(false);
      setLoginPassword("");
      dispatch(setRefresh());
    } catch (error: any) {
      window.alert(error?.data?.message || error?.data?.message || "Unable to save child login account");
    } finally {
      setLoginSaving(false);
    }
  };

  const modalFields = [
    {
      name: "topicLimit",
      label: "Topic Limit",
      placeholder: "Enter Limit ...",
      type: "number",
      wrapperClassName: "mb-6",
      fieldWrapperClassName: "col-span-6",
    },
  ];

  return (
    <div>
      <UILayout>
        <h1 className="text-3xl font-semibold m-2 mx-4">{"Children"}</h1>
        <CustomTableWrapper
          fetchData={useGetChildrenListQuery}
          columns={childrenTableColumns}
          buttons={buttons}
        />
      </UILayout>
      {isLoginModalOpen && loginChild && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                {loginChild.loginAccount?.hasLogin ? "Manage Child Login" : "Create Child Login"}
              </h2>
              <button type="button" className="text-2xl leading-none text-gray-500 hover:text-gray-900" onClick={() => setIsLoginModalOpen(false)} aria-label="Close">×</button>
            </div>
            <p className="mb-5 text-sm text-gray-600">
              Child: <strong>{loginChild.name}</strong> · Class {loginChild.grade}
            </p>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Child Login ID</label>
                <input
                  value={loginId}
                  onChange={(event) => setLoginId(event.target.value)}
                  placeholder="e.g. rahul2026"
                  autoComplete="off"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-xs text-gray-500">4–40 characters: letters, numbers, dot, underscore or hyphen. Must be unique.</p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {loginChild.loginAccount?.hasLogin ? "New Password (optional)" : "Initial Password"}
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                  placeholder={loginChild.loginAccount?.hasLogin ? "Leave blank to keep current password" : "Set at least 6 characters"}
                  autoComplete="new-password"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {loginChild.loginAccount?.hasLogin ? "Password is hidden. Enter a new one only when you want to reset it." : "Parent sets the initial password and shares it securely with the child."}
                </p>
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={loginActive} onChange={(event) => setLoginActive(event.target.checked)} className="h-4 w-4" />
                Allow this child to log in
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <UIButton variant="outline" onClick={() => setIsLoginModalOpen(false)}>Cancel</UIButton>
              <UIButton onClick={handleChildLoginSave} disabled={loginSaving}>
                {loginSaving ? "Saving..." : loginChild.loginAccount?.hasLogin ? "Save Login Settings" : "Create Child Login"}
              </UIButton>
            </div>
          </div>
        </div>
      )}
      <UIDialog
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={() => {}}
        showFooter={false}
        header={"Confirm Update"}
        description={"Are you sure you want to update this record?"}
      >
        <DynamicForm
          fields={modalFields}
          onSubmit={handleModalFormSubmit}
          useFormMethods={modalMethods}
          showButton={true}
        />
      </UIDialog>
    </div>
  );
};

export default Departments;
