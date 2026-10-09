import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Route, BrowserRouter as Router, Routes } from "react-router";
import { ScrollToTop } from "./components/common/ScrollToTop";
import AppLayout from "./layout/AppLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";
const HomeRedirect = lazy(() => import("./pages/HomeRedirect"));

// Auth Pages
const SignIn = lazy(() => import("./pages/AuthPages/SignIn"));
const SignUp = lazy(() => import("./pages/AuthPages/SignUp"));

// Admin Pages
const AdminDashboard = lazy(() => import("./pages/Admin/AdminDashboard"));
const DepartmentList = lazy(() => import("./pages/Admin/DepartmentList"));
const StudentList = lazy(() => import("./pages/Admin/StudentList"));
const TeacherList = lazy(() => import("./pages/Admin/TeacherList"));
const CourseList = lazy(() => import("./pages/Admin/CourseList"));
const RoomsManagementPage = lazy(() => import("./pages/Admin/RoomsManagementPage"));

// Teacher Pages
const TeacherDashboard = lazy(() => import("./pages/Teacher/TeacherDashboard"));
const ExamList = lazy(() => import("./pages/Teacher/ExamList"));
const ExamCreate = lazy(() => import("./pages/Teacher/ExamCreate"));
const QuestionBank = lazy(() => import("./pages/Teacher/QuestionBank"));
const EvaluationPage = lazy(() => import("./pages/Teacher/EvaluationPage"));
const AllResultsPage = lazy(() => import("./pages/Teacher/AllResultsPage"));
const ExamResultsPage = lazy(() => import("./pages/Teacher/ExamResultsPage"));
const RoutineListPage = lazy(() => import("./pages/Teacher/RoutineListPage"));
const RoutineCreatePage = lazy(() => import("./pages/Teacher/RoutineCreatePage"));
const RoutineDetailPage = lazy(() => import("./pages/Teacher/RoutineDetailPage"));

// Student Pages
const StudentDashboard = lazy(() => import("./pages/Student/StudentDashboard"));
const AvailableExams = lazy(() => import("./pages/Student/AvailableExams"));
const ExamAttemptPage = lazy(() => import("./pages/Student/ExamAttemptPage"));
const MyResults = lazy(() => import("./pages/Student/MyResults"));
const ResultDetailPage = lazy(() => import("./pages/Student/ResultDetailPage"));
const MySeatPage = lazy(() => import("./pages/Student/MySeatPage"));

// General Pages
const UserProfiles = lazy(() => import("./pages/UserProfiles"));
const NotFound = lazy(() => import("./pages/OtherPage/NotFound"));

export default function App() {
  const { t } = useTranslation();
  return (
    <>
      <Router>
        <ScrollToTop />
        <Suspense fallback={<div role="status" className="p-8 text-center text-gray-600 dark:text-gray-300">{t("upgrade.loading")}</div>}>
        <Routes>
          {/* Main App Layout */}
          <Route element={<AppLayout />}>
            <Route index path="/" element={<HomeRedirect />} />

            {/* Admin Protected Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/departments"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DepartmentList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <StudentList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/teachers"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <TeacherList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/courses"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <CourseList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/rooms"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <RoomsManagementPage />
                </ProtectedRoute>
              }
            />

            {/* Teacher Protected Routes */}
            <Route
              path="/teacher/dashboard"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <TeacherDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/exams"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <ExamList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/exams/create"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <ExamCreate />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/exams/:id/questions"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <QuestionBank />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/exams/:id/evaluate"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <EvaluationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/results"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <AllResultsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/exams/:id/results"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <ExamResultsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/routines"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <RoutineListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/routines/create"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <RoutineCreatePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/routines/:id"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                  <RoutineDetailPage />
                </ProtectedRoute>
              }
            />

            {/* Student Protected Routes */}
            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/exams"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <AvailableExams />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/exams/:id/attempt"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ExamAttemptPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/results"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MyResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/results/:id"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ResultDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/my-seat"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MySeatPage />
                </ProtectedRoute>
              }
            />

            {/* Profile */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <UserProfiles />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Standalone Auth Routes */}
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Fallback 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </Router>
    </>
  );
}
