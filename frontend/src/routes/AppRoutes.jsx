import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import DashboardLayout from '../components/layout/DashboardLayout';
import Home from '../pages/Home';
import JobsExplore from '../pages/JobsExplore';
import JobDetails from '../pages/jobs/JobDetails';
import Login from '../pages/Login';
import Register from '../pages/Register';
import NotFound from '../pages/NotFound';
import CandidateDashboard from '../pages/candidate/CandidateDashboard';
import CandidateProfile from '../pages/candidate/CandidateProfile';
import ResumeAnalyzer from '../pages/candidate/ResumeAnalyzer';
import ResumeFeedback from '../pages/candidate/ResumeFeedback';
import RecommendedJobs from '../pages/candidate/RecommendedJobs';
import MyApplications from '../pages/candidate/MyApplications';
import RecruiterDashboard from '../pages/recruiter/RecruiterDashboard';
import CompanyProfile from '../pages/recruiter/CompanyProfile';
import PostJob from '../pages/recruiter/PostJob';
import ManageJobs from '../pages/recruiter/ManageJobs';
import ViewApplicants from '../pages/recruiter/ViewApplicants';
import CandidateSearch from '../pages/recruiter/CandidateSearch';
import RecruiterAnalytics from '../pages/recruiter/RecruiterAnalytics';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminSetup from '../pages/admin/AdminSetup';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminJobs from '../pages/admin/AdminJobs';
import AdminApplications from '../pages/admin/AdminApplications';
import AdminSkills from '../pages/admin/AdminSkills';
import AdminAnalytics from '../pages/admin/AdminAnalytics';
import SettingsPage from '../pages/common/SettingsPage';

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Home />} />
      <Route path="/jobs" element={<JobsExplore />} />
      <Route path="/jobs/:id" element={<JobDetails />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/admin-setup" element={<AdminSetup />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        {/* Candidate Portal */}
        <Route element={<RoleRoute allowedRoles={['candidate']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/candidate/dashboard" element={<CandidateDashboard />} />
            <Route path="/candidate/profile" element={<CandidateProfile />} />
            <Route path="/candidate/resume" element={<ResumeAnalyzer />} />
            <Route path="/candidate/resume-feedback" element={<ResumeFeedback />} />
            <Route path="/candidate/jobs" element={<JobsExplore insideDashboard />} />
            <Route path="/candidate/jobs/:id" element={<JobDetails insideDashboard />} />
            <Route path="/candidate/recommended" element={<RecommendedJobs />} />
            <Route path="/candidate/applications" element={<MyApplications />} />
            <Route path="/candidate/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Recruiter Portal */}
        <Route element={<RoleRoute allowedRoles={['recruiter']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
            <Route path="/recruiter/company" element={<CompanyProfile />} />
            <Route path="/recruiter/post-job" element={<PostJob />} />
            <Route path="/recruiter/jobs" element={<ManageJobs />} />
            <Route path="/recruiter/jobs/:id/edit" element={<PostJob />} />
            <Route path="/recruiter/applicants" element={<ViewApplicants />} />
            <Route path="/recruiter/candidates" element={<CandidateSearch />} />
            <Route path="/recruiter/analytics" element={<RecruiterAnalytics />} />
            <Route path="/recruiter/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Admin Portal */}
        <Route element={<RoleRoute allowedRoles={['admin']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/jobs" element={<AdminJobs />} />
            <Route path="/admin/applications" element={<AdminApplications />} />
            <Route path="/admin/skills" element={<AdminSkills />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
          </Route>
        </Route>
      </Route>

      {/* 404 fallback */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
