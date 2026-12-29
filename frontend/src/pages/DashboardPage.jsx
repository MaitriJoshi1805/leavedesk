import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarPlus,
  CalendarClock,
  CheckCircle2,
  XCircle,
  Wallet,
  Users,
  Building2,
  UserCheck,
  ArrowRight,
  Clock,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import { formatDate, getRelativeTime } from '../utils/formatters';

const CHART_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#64748B'];

function EmployeeDashboard({ data, user }) {
  const navigate = useNavigate();
  const { stats, balances, recentRequests } = data;

  return (
    <div className="space-y-6">
      <div className="card p-6 bg-gradient-to-r from-navy-900 to-indigo-950 text-white border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-300">
            Welcome back
          </p>
          <h2 className="text-2xl font-bold tracking-tight mt-1">{user.fullName}</h2>
          <p className="text-sm text-slate-300 mt-1">
            {user.designation} · {user.department?.name}
          </p>
        </div>
        <Link
          to="/apply-leave"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors shrink-0"
        >
          <CalendarPlus className="w-4 h-4" />
          Apply Leave
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Total Allowance" value={stats.totalAllowance} subtitle="Days this year" icon={Wallet} tone="indigo" />
        <StatCard title="Used Leave" value={stats.usedDays} subtitle="Approved days" icon={Clock} tone="sky" />
        <StatCard title="Remaining" value={stats.remainingDays} subtitle="Available now" icon={CheckCircle2} tone="emerald" />
        <StatCard
          title="Pending"
          value={stats.pendingRequests}
          subtitle="Awaiting review"
          icon={CalendarClock}
          tone="amber"
          onClick={() => navigate('/my-requests?status=PENDING')}
        />
        <StatCard
          title="Approved"
          value={stats.approvedRequests}
          subtitle="All time"
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => navigate('/my-requests?status=APPROVED')}
        />
        <StatCard
          title="Rejected"
          value={stats.rejectedRequests}
          subtitle="All time"
          icon={XCircle}
          tone="rose"
          onClick={() => navigate('/my-requests?status=REJECTED')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Leave Balance Breakdown</h3>
            <Link to="/my-balances" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
              View all
            </Link>
          </div>
          {balances.length === 0 ? (
            <EmptyState title="No balances found" description="Leave balances have not been allocated yet." />
          ) : (
            <div className="space-y-4">
              {balances.map((b) => {
                const pct =
                  b.totalAllocatedDays > 0
                    ? Math.min(100, Math.round((b.usedDays / b.totalAllocatedDays) * 100))
                    : 0;
                return (
                  <div key={b.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between mb-1.5">
                      <div>
                        <span className="text-sm font-semibold text-slate-900">{b.categoryName}</span>
                        <span className="ml-2 text-[11px] font-medium px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-500">
                          {b.categoryCode}
                        </span>
                      </div>
                      <span className="text-sm font-bold text-indigo-600">
                        {b.remainingDays} left
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
                      <span>Used: {b.usedDays} days</span>
                      <span>Allocated: {b.totalAllocatedDays} days</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Recent Leave History</h3>
            <Link
              to="/my-requests"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              See all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentRequests.length === 0 ? (
            <EmptyState
              title="No leave requests yet"
              description="Submit your first leave request to start tracking it here."
              action={
                <Link to="/apply-leave" className="btn-primary">
                  <CalendarPlus className="w-4 h-4" /> Apply Leave
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <th className="px-6 py-3">Request</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3">Days</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentRequests.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => navigate(`/requests/${r.id}`)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-indigo-600">
                        {r.requestCode}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 font-medium">{r.leaveCategory.name}</td>
                      <td className="px-4 py-3.5 text-slate-500 text-xs whitespace-nowrap">
                        {formatDate(r.startDate)} – {formatDate(r.endDate)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{r.numberOfDays}</td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ManagerDashboard({ data }) {
  const navigate = useNavigate();
  const { stats, department, pendingApprovals, employeesOnLeaveToday, recentActivities } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{department?.name} Department Overview</h2>
          <p className="text-sm text-slate-500">Review pending leave requests and monitor team availability.</p>
        </div>
        <Link to="/approvals" className="btn-primary shrink-0">
          Review Approvals <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Dept. Employees"
          value={stats.totalEmployees}
          subtitle="Active team members"
          icon={Users}
          tone="indigo"
          onClick={() => navigate('/department-employees')}
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pendingRequests}
          subtitle="Needs action"
          icon={CalendarClock}
          tone="amber"
          onClick={() => navigate('/approvals?status=PENDING')}
        />
        <StatCard title="Approved" value={stats.approvedRequests} subtitle="Total approved" icon={CheckCircle2} tone="emerald" />
        <StatCard title="Rejected" value={stats.rejectedRequests} subtitle="Total rejected" icon={XCircle} tone="rose" />
        <StatCard title="On Leave Today" value={stats.onLeaveToday} subtitle="Currently out" icon={UserCheck} tone="sky" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Pending Approval Queue</h3>
            <Link to="/approvals" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
              View all
            </Link>
          </div>
          {pendingApprovals.length === 0 ? (
            <EmptyState
              title="All caught up!"
              description="There are no pending leave requests waiting for your approval."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingApprovals.map((req) => (
                <div
                  key={req.id}
                  onClick={() => navigate(`/requests/${req.id}`)}
                  className="px-6 py-4 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">{req.employee.fullName}</p>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                        {req.leaveCategory.code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDate(req.startDate)} – {formatDate(req.endDate)} ·{' '}
                      <span className="font-semibold text-slate-700">{req.numberOfDays} day(s)</span>
                    </p>
                  </div>
                  <StatusBadge status="PENDING" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">On Leave Today</h3>
            {employeesOnLeaveToday.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Everyone in your department is available today.</p>
            ) : (
              <div className="space-y-2.5">
                {employeesOnLeaveToday.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-sky-50/70 border border-sky-100"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.employee.fullName}</p>
                      <p className="text-xs text-slate-500">{item.employee.designation}</p>
                    </div>
                    <span className="text-xs font-medium text-sky-700 bg-white px-2 py-1 rounded border border-sky-200">
                      {item.leaveCategory.code}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Activity</h3>
            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No recent activity logged yet.</p>
            ) : (
              <div className="space-y-3">
                {recentActivities.slice(0, 5).map((log) => (
                  <div key={log.id} className="flex items-start gap-2.5 text-xs">
                    <Activity className="w-3.5 h-3.5 text-indigo-500 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-700 leading-snug">{log.description}</p>
                      <p className="text-slate-400 mt-0.5">{getRelativeTime(log.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function HRAdminDashboard({ data }) {
  const navigate = useNavigate();
  const {
    stats,
    categoryDistribution,
    departmentStats,
    monthlyTrend,
    employeesOnLeaveToday,
    pendingRequests,
    recentActivities,
  } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Organization Leave Overview</h2>
          <p className="text-sm text-slate-500">Live workforce leave metrics powered by PostgreSQL.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/employees/new" className="btn-secondary">
            Add Employee
          </Link>
          <Link to="/all-requests" className="btn-primary">
            Manage Requests
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Employees"
          value={stats.totalEmployees}
          subtitle={`${stats.activeEmployees} active`}
          icon={Users}
          tone="indigo"
          onClick={() => navigate('/employees')}
        />
        <StatCard
          title="Departments"
          value={stats.totalDepartments}
          subtitle="Active units"
          icon={Building2}
          tone="sky"
          onClick={() => navigate('/departments')}
        />
        <StatCard
          title="Pending Requests"
          value={stats.pendingRequests}
          subtitle="Awaiting review"
          icon={CalendarClock}
          tone="amber"
          onClick={() => navigate('/all-requests?status=PENDING')}
        />
        <StatCard title="On Leave Today" value={stats.onLeaveToday} subtitle="Approved active" icon={UserCheck} tone="indigo" />
        <StatCard title="Approved" value={stats.approvedRequests} subtitle="All time" icon={CheckCircle2} tone="emerald" />
        <StatCard title="Rejected" value={stats.rejectedRequests} subtitle="All time" icon={XCircle} tone="rose" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Department Leave Statistics</h3>
              <p className="text-xs text-slate-500">Approved days and request volume by department</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="approved" name="Approved Requests" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pending" name="Pending Requests" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="rejected" name="Rejected Requests" fill="#F43F5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 card p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Leave Category Distribution</h3>
            <p className="text-xs text-slate-500">Share of requested days across policies</p>
          </div>
          <div className="h-72">
            {categoryDistribution.every((c) => c.days === 0) ? (
              <EmptyState title="No leave data yet" description="Submit leave requests to see category distribution." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution.filter((c) => c.days > 0)}
                    dataKey="days"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {categoryDistribution
                      .filter((c) => c.days > 0)
                      .map((entry, idx) => (
                        <Cell key={entry.id} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val} days`, 'Total Days']}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Trend + Side Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 card p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Monthly Leave Trend</h3>
            <p className="text-xs text-slate-500">Approved leave days across the current year</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="approvedDays"
                  name="Approved Days"
                  stroke="#4F46E5"
                  strokeWidth={2}
                  fill="url(#indigoGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 card p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">On Leave Today</h3>
          {employeesOnLeaveToday.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No employees are on approved leave today.</p>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {employeesOnLeaveToday.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.employee.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">{item.employee.department?.name}</p>
                  </div>
                  <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                    {item.leaveCategory.code}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Pending Requests + Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Pending Requests</h3>
            <Link to="/all-requests?status=PENDING" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
              View all
            </Link>
          </div>
          {pendingRequests.length === 0 ? (
            <EmptyState title="No pending requests" description="Every request has been reviewed." />
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingRequests.map((req) => (
                <div
                  key={req.id}
                  onClick={() => navigate(`/requests/${req.id}`)}
                  className="px-6 py-3.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {req.employee.fullName}{' '}
                      <span className="text-xs font-normal text-slate-500">· {req.employee.department?.name}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {req.leaveCategory.name} · {formatDate(req.startDate)} – {formatDate(req.endDate)} ({req.numberOfDays}d)
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 card p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Activity</h3>
          {recentActivities.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No activity logged yet.</p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {recentActivities.map((log) => (
                <div key={log.id} className="flex items-start gap-2.5 text-xs">
                  <Activity className="w-3.5 h-3.5 text-indigo-500 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-slate-700 leading-snug">{log.description}</p>
                    <p className="text-slate-400 mt-0.5">{getRelativeTime(log.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/dashboard')
      .then((res) => {
        if (active) setDashboard(res.data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard analytics..." />;
  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm font-medium text-rose-600">{error}</p>
      </div>
    );
  }

  if (dashboard?.role === 'HR_ADMIN') return <HRAdminDashboard data={dashboard.data} />;
  if (dashboard?.role === 'MANAGER') return <ManagerDashboard data={dashboard.data} />;
  return <EmployeeDashboard data={dashboard.data} user={user} />;
}
