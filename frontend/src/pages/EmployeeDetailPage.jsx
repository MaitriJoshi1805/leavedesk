import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Mail, Building2, CalendarDays } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import StatusBadge from '../components/ui/StatusBadge';
import { formatDate, getInitials } from '../utils/formatters';

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/employees/${id}`)
      .then((res) => setEmployee(res.data.data))
      .catch((err) => {
        toast.error(err.message);
        navigate(-1);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading employee profile..." />;
  if (!employee) return null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        {user?.role === 'HR_ADMIN' && (
          <Link to={`/employees/${employee.id}/edit`} className="btn-primary">
            <Pencil className="w-4 h-4" /> Edit Employee
          </Link>
        )}
      </div>

      <div className="card p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-700 font-bold text-xl flex items-center justify-center shrink-0">
          {getInitials(employee.fullName)}
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">{employee.fullName}</h2>
            <StatusBadge status={employee.role} showDot={false} />
            <StatusBadge status={employee.isActive ? 'ACTIVE' : 'INACTIVE'} />
          </div>
          <p className="text-sm text-slate-500 mt-1">{employee.designation}</p>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> {employee.email}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" /> {employee.department?.name}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" /> Joined {formatDate(employee.joiningDate)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Leave Balances</h3>
          <div className="space-y-3">
            {employee.leaveBalances?.map((b) => (
              <div key={b.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-slate-900">
                    {b.leaveCategory.name} ({b.leaveCategory.code})
                  </span>
                  <span className="text-sm font-bold text-indigo-600">
                    {Number(b.remainingDays)} left
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {Number(b.usedDays)} used of {Number(b.totalAllocatedDays)} allocated days
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Recent Leave Requests</h3>
          </div>
          {employee.leaveRequests?.length === 0 ? (
            <p className="text-xs text-slate-500 p-8 text-center">No leave requests recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <th className="px-5 py-3">ID</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3">Days</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employee.leaveRequests.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => navigate(`/requests/${r.id}`)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-indigo-600">
                        {r.requestCode}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        {r.leaveCategory.code}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(r.startDate)} – {formatDate(r.endDate)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{r.numberOfDays}</td>
                      <td className="px-5 py-3">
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
