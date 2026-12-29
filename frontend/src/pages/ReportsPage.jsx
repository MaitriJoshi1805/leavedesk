import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { exportToCSV } from '../utils/formatters';

export default function ReportsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Generating live reports..." />;
  if (!data) return null;

  const { departmentStats, categoryDistribution, stats } = data;

  const handleExportDepartments = () => {
    exportToCSV(
      'leavedesk-department-report.csv',
      ['Department', 'Code', 'Employees', 'Pending', 'Approved', 'Rejected', 'Approved Days'],
      departmentStats.map((d) => [d.name, d.code, d.employees, d.pending, d.approved, d.rejected, d.totalDays])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Reports & Analytics</h2>
          <p className="text-sm text-slate-500">Real-time department and leave category summaries from PostgreSQL.</p>
        </div>
        <button onClick={handleExportDepartments} className="btn-secondary shrink-0">
          <Download className="w-4 h-4" /> Export Department CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Requests</p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5">
            {stats.pendingRequests + stats.approvedRequests + stats.rejectedRequests + stats.cancelledRequests}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Approval Rate</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1.5">
            {stats.approvedRequests + stats.rejectedRequests > 0
              ? `${Math.round(
                  (stats.approvedRequests / (stats.approvedRequests + stats.rejectedRequests)) * 100
                )}%`
              : '—'}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Workforce</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1.5">{stats.activeEmployees}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">On Leave Today</p>
          <p className="text-2xl font-bold text-sky-600 mt-1.5">{stats.onLeaveToday}</p>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Approved Leave Days by Category</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryDistribution} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="days" name="Total Leave Days" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              <Bar dataKey="requests" name="Total Requests" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Department-Wise Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <th className="px-6 py-3.5">Department</th>
                <th className="px-4 py-3.5 text-right">Employees</th>
                <th className="px-4 py-3.5 text-right">Pending</th>
                <th className="px-4 py-3.5 text-right">Approved</th>
                <th className="px-4 py-3.5 text-right">Rejected</th>
                <th className="px-6 py-3.5 text-right">Approved Days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {departmentStats.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/80">
                  <td className="px-6 py-3.5">
                    <span className="font-semibold text-slate-900">{d.name}</span>
                    <span className="ml-2 font-mono text-xs text-slate-400">{d.code}</span>
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-700">{d.employees}</td>
                  <td className="px-4 py-3.5 text-right text-amber-600 font-medium">{d.pending}</td>
                  <td className="px-4 py-3.5 text-right text-emerald-600 font-medium">{d.approved}</td>
                  <td className="px-4 py-3.5 text-right text-rose-600 font-medium">{d.rejected}</td>
                  <td className="px-6 py-3.5 text-right font-bold text-indigo-600">{d.totalDays}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
