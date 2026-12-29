import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';

import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import DashboardPage from './pages/DashboardPage';
import ApplyLeavePage from './pages/ApplyLeavePage';
import MyRequestsPage from './pages/MyRequestsPage';
import MyBalancesPage from './pages/MyBalancesPage';
import LeaveRequestDetailPage from './pages/LeaveRequestDetailPage';
import LeaveRequestsListPage from './pages/LeaveRequestsListPage';
import EmployeesPage from './pages/EmployeesPage';
import EmployeeFormPage from './pages/EmployeeFormPage';
import EmployeeDetailPage from './pages/EmployeeDetailPage';
import DepartmentsPage from './pages/DepartmentsPage';
import LeaveCategoriesPage from './pages/LeaveCategoriesPage';
import LeaveBalancesPage from './pages/LeaveBalancesPage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Authenticated */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/apply-leave" element={<ApplyLeavePage />} />
                <Route path="/my-requests" element={<MyRequestsPage />} />
                <Route path="/my-balances" element={<MyBalancesPage />} />
                <Route path="/requests/:id" element={<LeaveRequestDetailPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/profile" element={<ProfilePage />} />

                {/* Manager & HR Admin */}
                <Route element={<ProtectedRoute allowedRoles={['MANAGER', 'HR_ADMIN']} />}>
                  <Route path="/approvals" element={<LeaveRequestsListPage />} />
                  <Route path="/department-employees" element={<EmployeesPage />} />
                  <Route path="/employees/:id" element={<EmployeeDetailPage />} />
                </Route>

                {/* HR Admin only */}
                <Route element={<ProtectedRoute allowedRoles={['HR_ADMIN']} />}>
                  <Route path="/all-requests" element={<LeaveRequestsListPage />} />
                  <Route path="/employees" element={<EmployeesPage />} />
                  <Route path="/employees/new" element={<EmployeeFormPage />} />
                  <Route path="/employees/:id/edit" element={<EmployeeFormPage />} />
                  <Route path="/departments" element={<DepartmentsPage />} />
                  <Route path="/leave-categories" element={<LeaveCategoriesPage />} />
                  <Route path="/leave-balances" element={<LeaveBalancesPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
