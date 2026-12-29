import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarPlus,
  CalendarDays,
  Wallet,
  Bell,
  UserCircle,
  ClipboardCheck,
  Users,
  Building2,
  Tags,
  BarChart3,
  LogOut,
  Menu,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import Logo from '../components/ui/Logo';
import StatusBadge from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';

function getNavSections(role) {
  if (role === 'EMPLOYEE') {
    return [
      {
        label: 'Overview',
        items: [
          { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/apply-leave', label: 'Apply Leave', icon: CalendarPlus },
          { to: '/my-requests', label: 'My Requests', icon: CalendarDays },
          { to: '/my-balances', label: 'Leave Balances', icon: Wallet },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
          { to: '/profile', label: 'My Profile', icon: UserCircle },
        ],
      },
    ];
  }

  if (role === 'MANAGER') {
    return [
      {
        label: 'Management',
        items: [
          { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/approvals', label: 'Approval Requests', icon: ClipboardCheck },
          { to: '/department-employees', label: 'Department Team', icon: Users },
        ],
      },
      {
        label: 'My Leave',
        items: [
          { to: '/apply-leave', label: 'Apply Leave', icon: CalendarPlus },
          { to: '/my-requests', label: 'My Requests', icon: CalendarDays },
          { to: '/my-balances', label: 'My Balances', icon: Wallet },
        ],
      },
      {
        label: 'Account',
        items: [
          { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
          { to: '/profile', label: 'My Profile', icon: UserCircle },
        ],
      },
    ];
  }

  // HR_ADMIN
  return [
    {
      label: 'Overview',
      items: [
        { to: '/dashboard', label: 'HR Dashboard', icon: LayoutDashboard },
        { to: '/all-requests', label: 'All Leave Requests', icon: ClipboardCheck },
        { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
      ],
    },
    {
      label: 'Administration',
      items: [
        { to: '/employees', label: 'Employees', icon: Users },
        { to: '/departments', label: 'Departments', icon: Building2 },
        { to: '/leave-categories', label: 'Leave Categories', icon: Tags },
        { to: '/leave-balances', label: 'Leave Balances', icon: FileSpreadsheet },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/apply-leave', label: 'Apply Leave', icon: CalendarPlus },
        { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
        { to: '/profile', label: 'My Profile', icon: UserCircle },
      ],
    },
  ];
}

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/apply-leave': 'Apply for Leave',
  '/my-requests': 'My Leave Requests',
  '/my-balances': 'My Leave Balances',
  '/approvals': 'Approval Requests',
  '/all-requests': 'All Leave Requests',
  '/department-employees': 'Department Employees',
  '/employees': 'Employee Management',
  '/employees/new': 'Add New Employee',
  '/departments': 'Department Management',
  '/leave-categories': 'Leave Categories',
  '/leave-balances': 'Leave Balance Management',
  '/reports': 'Reports & Analytics',
  '/notifications': 'Notifications',
  '/profile': 'My Profile',
};

export default function AppLayout() {
  const { user, logout, unreadNotifications } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sections = getNavSections(user?.role);

  const currentTitle =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/requests/')
      ? 'Leave Request Details'
      : location.pathname.startsWith('/employees/') && location.pathname.endsWith('/edit')
      ? 'Edit Employee'
      : location.pathname.startsWith('/employees/')
      ? 'Employee Details'
      : 'LeaveDesk');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-navy-900 text-slate-300">
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/10 shrink-0">
        <Logo light />
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {section.label}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && unreadNotifications > 0 && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                        {unreadNotifications > 99 ? '99+' : unreadNotifications}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 shrink-0">
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-lg bg-white/5">
          <div className="w-9 h-9 rounded-full bg-indigo-500/25 border border-indigo-400/30 text-indigo-200 flex items-center justify-center text-xs font-bold shrink-0">
            {getInitials(user?.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.department?.name}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 truncate">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>

            <div className="hidden sm:block h-6 w-px bg-slate-200" />

            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                {getInitials(user?.fullName)}
              </div>
              <div className="hidden md:flex flex-col items-start leading-tight">
                <span className="text-xs font-semibold text-slate-900">{user?.fullName}</span>
                <span className="text-[11px] text-slate-500">{user?.employeeCode}</span>
              </div>
              <div className="hidden sm:block">
                <StatusBadge status={user?.role} showDot={false} />
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>

        <footer className="px-6 py-4 border-t border-slate-200/70 bg-white/60 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} LeaveDesk — TRANSFORM Solutions (P) Limited</span>
          <span>HRMS Leave Request Management System</span>
        </footer>
      </div>
    </div>
  );
}
