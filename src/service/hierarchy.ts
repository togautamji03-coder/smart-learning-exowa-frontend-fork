import { createApi } from "@reduxjs/toolkit/query/react";
import baseQuery from "./baseQuery";

export const hierarchyApi = createApi({
  reducerPath: "hierarchyApi",
  baseQuery,
  tagTypes: ["Hierarchy"],
  endpoints: (builder) => ({
    registerTeacher: builder.mutation<any, { name: string; email: string; password: string; mobile?: string; bio?: string; grades?: string[]; teachingCombinations?: { className: string; syllabus: string; subject: string; book: string }[] }>({
      query: (body) => ({ url: '/api/hierarchy/teachers/register', method: 'POST', body }),
    }),
    registerParent: builder.mutation<any, { name: string; email: string; password: string; mobile?: string }>({
      query: (body) => ({ url: '/api/hierarchy/parents/register', method: 'POST', body }),
    }),
    getAdminApprovals: builder.query<any, void>({
      query: () => ({ url: "/api/hierarchy/admin/approvals", method: "GET" }),
      providesTags: ["Hierarchy"],
    }),
    decideAdminApproval: builder.mutation<any, { requestId: string; decision: "approved" | "rejected"; note?: string }>({
      query: ({ requestId, ...body }) => ({ url: `/api/hierarchy/admin/approvals/${requestId}`, method: "PATCH", body }),
      invalidatesTags: ["Hierarchy"],
    }),
    inviteParent: builder.mutation<any, { name: string; email: string; password: string; mobile?: string }>({
      query: (body) => ({ url: "/api/hierarchy/teacher/parents/invite", method: "POST", body }),
      invalidatesTags: ["Hierarchy"],
    }),
    getTeacherApprovals: builder.query<any, void>({
      query: () => ({ url: "/api/hierarchy/teacher/approvals", method: "GET" }),
      providesTags: ["Hierarchy"],
    }),
    decideTeacherApproval: builder.mutation<any, { requestId: string; decision: "approved" | "rejected"; note?: string }>({
      query: ({ requestId, ...body }) => ({ url: `/api/hierarchy/teacher/approvals/${requestId}`, method: "PATCH", body }),
      invalidatesTags: ["Hierarchy"],
    }),
    getRelationships: builder.query<any, void>({
      query: () => ({ url: "/api/hierarchy/relationships", method: "GET" }),
      providesTags: ["Hierarchy"],
    }),
    requestChildEnrollment: builder.mutation<any, { childId: string; teacherId: string; subjectId?: string }>({
      query: (body) => ({ url: "/api/hierarchy/parent/child-enrollments", method: "POST", body }),
      invalidatesTags: ["Hierarchy"],
    }),
    getChildRelationships: builder.query<any, void>({
      query: () => ({ url: "/api/hierarchy/child/relationships", method: "GET" }),
      providesTags: ["Hierarchy"],
    }),
    getTeacherProfile: builder.query<any, void>({ query: () => ({ url: "/api/hierarchy/teacher/profile", method: "GET" }), providesTags: ["Hierarchy"] }),
    getTeacherDashboard: builder.query<any, void>({
      query: () => ({ url: "/api/hierarchy/teacher/dashboard", method: "GET" }),
      providesTags: ["Hierarchy"],
    }),
  }),
});

export const {
  useRegisterTeacherMutation,
  useRegisterParentMutation,
  useGetAdminApprovalsQuery,
  useDecideAdminApprovalMutation,
  useInviteParentMutation,
  useGetTeacherApprovalsQuery,
  useDecideTeacherApprovalMutation,
  useGetRelationshipsQuery,
  useRequestChildEnrollmentMutation,
  useGetChildRelationshipsQuery,
  useGetTeacherDashboardQuery,
  useGetTeacherProfileQuery,
} = hierarchyApi;
