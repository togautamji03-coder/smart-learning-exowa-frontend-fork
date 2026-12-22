import "./App.css";
import "./index.css";

import { RouterProvider, createHashRouter } from "react-router-dom";

import Layout from "./Pages/Layout";
import Login from "./Pages/Auth/Login";
import ProtectedRoute from "./routes/protected";
import Register from "./Pages/Auth/Register";
import Paper from "./Pages/Paper/index";
import PaperView from "./Pages/Paper/view";
import Children from "./Pages/Children";
import Subject from "./Pages/Subject";
import Syllabus from "./Pages/Syllabus";
import Answer from "./Pages/Answer";
import Users from "./Pages/User";
import Dashboard from "./Pages/Dashboard";

import ResultView from "./Pages/Paper/AnswerView";
import OtpExpire from "./Pages/Answer/expireOTP";
import ThankYouPage from "./Pages/Answer/thankyou";
import LogOut from "./Pages/Auth/LogOut";
import AnswerByStudent from "./Pages/Answer/answerByStudent";
import LearningView from "./Pages/Paper/LearningView";
import LearningCycle from "./Pages/LearningCycle";
import SelectStudent from "./Pages/LearningCycle/SelectStudent";
import LearningCycleAttempt from "./Pages/LearningCycle/Attempt";
import HierarchyCenter from "./Pages/Hierarchy/Center";
import InviteParent from "./Pages/Hierarchy/InviteParent";
import TeacherManagement from "./Pages/Hierarchy/TeacherManagement";
import ParentManagement from "./Pages/Hierarchy/ParentManagement";
import RoleRegistration from "./Pages/Auth/RoleRegistration";

const router = createHashRouter([
  { path: "/teacher/register", element: <RoleRegistration role="teacher" /> },
  { path: "/parent/register", element: <RoleRegistration role="parent" /> },
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: "/",
            element: <Dashboard />,
          },
          {
            path: "hierarchy",
            element: <HierarchyCenter />,
          },
          {
            path: "admin/teachers",
            element: <TeacherManagement />,
          },
          {
            path: "admin/parents",
            element: <ParentManagement />,
          },
          {
            path: "hierarchy/invite-parent",
            element: <InviteParent />,
          },
          {
            path: "papers",
            element: <Paper />,
          },
          {
            path: "users",
            element: <Users />,
          },
          {
            path: "student-answer/:id",
            element: <AnswerByStudent />,
          },
          {
            path: "papers/:id",
            element: <PaperView />,
          },
          {
            path: "papers/learning/:id",
            element: <LearningView />,
          },
          {
            path: "learning-cycle",
            element: <LearningCycle />,
          },
          {
            path: "learning-cycle/:id/select-student",
            element: <SelectStudent />,
          },
          {
            path: "learning-cycle/:id/attempt/:childId",
            element: <LearningCycleAttempt />,
          },
          {
            path: "children",
            element: <Children />,
          },
          {
            path: "subject",
            element: <Subject />,
          },
          {
            path: "syllabus",
            element: <Syllabus />,
          },
          {
            path: "*",
            element: <Dashboard />,
          },
          {
            path: "logout",
            element: <LogOut />,
          },
        ],
      },
    ],
  },
  {
    path: "/auth",
    children: [
      {
        index: true,
        element: <Login />,
      },
      {
        path: "login",
        element: <Login />,
      },
      {
        path: "register",
        element: <Register />,
      },
      {
        path: "answer/:id",
        element: <Answer />,
      },
      {
        path: "result/:id",
        element: <ResultView />,
      },
      {
        path: "otp-expire",
        element: <OtpExpire />,
      },
      {
        path: "thankyou",
        element: <ThankYouPage />,
      },
    ],
  },
  {
    path: "/thankyou",
    element: <ThankYouPage />,
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}

// Smart Learning Cycle page is available at src/Pages/LearningCycle/index.tsx; add it to the protected route table if not already mounted.
