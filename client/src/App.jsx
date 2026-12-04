import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { AuthLayout } from './layouts/AuthLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { Login } from './pages/auth/Login';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { ResetPassword } from './pages/auth/ResetPassword';

import { DashboardPage } from './pages/shared/DashboardPage';
import { UsersPage } from './pages/admin/UsersPage';
import { DepartmentsPage } from './pages/admin/DepartmentsPage';
import { ClientsPage } from './pages/admin/ClientsPage';
import { ActivityLogsPage } from './pages/admin/ActivityLogsPage';
import { SettingsPage } from './pages/admin/SettingsPage';

import { ProjectsPage } from './pages/shared/ProjectsPage';
import { ProjectDetailPage } from './pages/shared/ProjectDetailPage';
import { RequirementsPage } from './pages/shared/RequirementsPage';
import { RequirementDetailPage } from './pages/shared/RequirementDetailPage';
import { TasksPage } from './pages/shared/TasksPage';
import { TeamsPage } from './pages/shared/TeamsPage';
import { MessagesPage } from './pages/shared/MessagesPage';
import { DocumentsPage } from './pages/shared/DocumentsPage';
import { ReportsPage } from './pages/shared/ReportsPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { MilestonesPage } from './pages/shared/MilestonesPage';
import { ProfilePage } from './pages/shared/ProfilePage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
            <Routes>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
              </Route>

              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:id" element={<ProjectDetailPage />} />
                  <Route path="/requirements" element={<RequirementsPage />} />
                  <Route path="/requirements/:id" element={<RequirementDetailPage />} />
                  <Route path="/tasks" element={<TasksPage />} />
                  <Route path="/milestones" element={<MilestonesPage />} />
                  <Route path="/messages" element={<MessagesPage />} />
                  <Route path="/documents" element={<DocumentsPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />

                  <Route element={<ProtectedRoute allowedRoles={['admin', 'manager']} />}>
                    <Route path="/clients" element={<ClientsPage />} />
                    <Route path="/teams" element={<TeamsPage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                  </Route>

                  <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                    <Route path="/employees" element={<UsersPage fixedRole="employee" title="Employees" />} />
                    <Route path="/managers" element={<UsersPage fixedRole="manager" title="Project Managers" />} />
                    <Route path="/departments" element={<DepartmentsPage />} />
                    <Route path="/activity-logs" element={<ActivityLogsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
