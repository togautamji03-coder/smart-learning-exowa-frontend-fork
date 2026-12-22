import DashboardSvg from "../assets/Dashboard.svg?react";
import { NotepadText, Baby, FileSymlink, Book, User } from "lucide-react";

export const sidebarItems = [
  {
    name: "Dashboard",
    icon: DashboardSvg,
    slug: "Dashboard",
    url: "/",
    divider: true,
    roles: ["admin", "teacher", "parent", "child", "student", "school"],
  },
  {
    name: "Hierarchy",
    icon: User,
    slug: "Approvals & Connections",
    url: "/hierarchy",
    divider: true,
    roles: ["admin", "teacher", "parent"],
  },
  {
    name: "Papers",
    icon: NotepadText,
    slug: "Papers",
    url: "/papers",
    divider: true,
    roles: ["admin", "teacher", "parent", "child", "student"],
  },
  {
    name: "Teacher Management",
    icon: User,
    slug: "Teacher Management",
    url: "/admin/teachers",
    divider: true,
    roles: ["admin"],
  },
  {
    name: "Parent Management",
    icon: User,
    slug: "Parent Management",
    url: "/admin/parents",
    divider: true,
    roles: ["admin"],
  },
  {
    name: "User",
    icon: User,
    slug: "user",
    url: "/users",
    divider: true,
     roles: ["admin"], // Only for admin
  },
  {
    name: "Learning Cycle",
    icon: Book,
    slug: "Learning Cycle",
    url: "/learning-cycle",
    divider: true,
    roles: ["admin", "teacher"],
  },
  {
    name: "Children",
    icon: Baby,
    slug: "Children",
    url: "/children",
    divider: true,
    roles: ["admin", "parent"],
  },
  {
    name: "Syllabus",
    icon: FileSymlink,
    slug: "Syllabus",
    url: "/syllabus",
    divider: true,
    roles: ["admin"], // Only for admin
  },
  {
    name: "Subject",
    icon: Book,
    slug: "Subject",
    url: "/subject",
    divider: true,
    roles: ["admin"], // Only for admin
  },
  {
    name: "Logout",
    icon: Book,
    slug: "Logout",
    url: "/logout",
    divider: true,
    roles: ["admin", "teacher", "parent", "child", "student", "school"],
  },
];
