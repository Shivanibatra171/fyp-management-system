import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layout & Protected Route Wrapper
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Lazy-loaded Route Pages (splits bundle so Login/Register/Dashboards load ultra-fast)
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Student Pages
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const ProposalSubmission = lazy(() => import('./pages/student/ProposalSubmission'));
const ProjectStatusPage = lazy(() => import('./pages/student/ProjectStatusPage'));
const PreviousFypsSearch = lazy(() => import('./pages/student/PreviousFypsSearch'));
const DocumentUpload = lazy(() => import('./pages/student/DocumentUpload'));

// Supervisor Pages
const SupervisorDashboard = lazy(() => import('./pages/supervisor/SupervisorDashboard'));
const AssignedStudents = lazy(() => import('./pages/supervisor/AssignedStudents'));
const ProposalReviews = lazy(() => import('./pages/supervisor/ProposalReviews'));
const SupervisorAiSimilarityDashboard = lazy(() => import('./pages/supervisor/SupervisorAiSimilarityDashboard'));
const ProgressTracking = lazy(() => import('./pages/supervisor/ProgressTracking'));
const MilestoneGrading = lazy(() => import('./pages/supervisor/MilestoneGrading'));

// Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageStudents = lazy(() => import('./pages/admin/ManageStudents'));
const ManageSupervisors = lazy(() => import('./pages/admin/ManageSupervisors'));
const SupervisorAllocation = lazy(() => import('./pages/admin/SupervisorAllocation'));
const ManageProjects = lazy(() => import('./pages/admin/ManageProjects'));
const PreviousFypManagement = lazy(() => import('./pages/admin/PreviousFypManagement'));

const PageFallback = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center p-6">
    <div className="w-10 h-10 rounded-xl bg-[#0B3F32] text-white flex items-center justify-center font-extrabold text-sm shadow-md mb-3 animate-pulse">
      FYP
    </div>
    <p className="text-xs font-bold text-[#0B3F32]">Loading workspace...</p>
  </div>
);

// Root Redirector based on user role
const RootRedirect = () => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4">
        <div className="w-14 h-14 rounded-2xl bg-[#0B3F32] text-white flex items-center justify-center font-extrabold text-xl shadow-lg mb-4 animate-bounce">
          FYP
        </div>
        <p className="text-sm font-bold text-[#0B3F32]">Loading University FYP Portal...</p>
      </div>
    );
  }
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;

  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'supervisor') return <Navigate to="/supervisor" replace />;
  return <Navigate to="/student" replace />;
};

function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Root entry point */}
        <Route path="/" element={<RootRedirect />} />

        {/* Public Authentication routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Student Portal */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="proposal" element={<ProposalSubmission />} />
          <Route path="project-status" element={<ProjectStatusPage />} />
          <Route path="previous-fyps" element={<PreviousFypsSearch />} />
          <Route path="documents" element={<DocumentUpload />} />
        </Route>

        {/* Supervisor Portal */}
        <Route
          path="/supervisor"
          element={
            <ProtectedRoute allowedRoles={['supervisor']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<SupervisorDashboard />} />
          <Route path="students" element={<AssignedStudents />} />
          <Route path="proposals" element={<ProposalReviews />} />
          <Route path="ai-similarity" element={<SupervisorAiSimilarityDashboard />} />
          <Route path="progress" element={<ProgressTracking />} />
          <Route path="grading" element={<MilestoneGrading />} />
        </Route>

        {/* Administrator Portal */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="students" element={<ManageStudents />} />
          <Route path="supervisors" element={<ManageSupervisors />} />
          <Route path="users" element={<Navigate to="/admin/students" replace />} />
          <Route path="allocation" element={<SupervisorAllocation />} />
          <Route path="projects" element={<ManageProjects />} />
          <Route path="previous-fyps" element={<PreviousFypManagement />} />
        </Route>

        {/* Catch-all 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default App;
