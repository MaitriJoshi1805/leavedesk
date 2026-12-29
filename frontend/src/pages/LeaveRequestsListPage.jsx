import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, CheckCircle2, XCircle, Download } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/ui/StatusBadge';
import Pagination from '../components/ui/Pagination';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import SearchFilterBar from '../components/ui/SearchFilterBar';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { formatDate, exportToCSV } from '../utils/formatters';

export default function LeaveRequestsListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [requests, setRequests] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [page, setPage] = useState(1);

  const [reviewTarget, setReviewTarget] = useState(null); // { request, type: 'approve'|'reject' }
  const [remark, setRemark] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (user?.role === 'HR_ADMIN') {
      api
        .get('/departments')
        .then((res) => setDepartments(res.data.data || []))
        .catch(() => {});
    }
  }, [user?.role]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/leave-requests', {
        params: {
          search: search || undefined,
          status: statusFilter || undefined,
          departmentId: departmentFilter || undefined,
          page,
          limit: 10,
        },
      });
      setRequests(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, departmentFilter, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadRequests();
    }, 200);
    return () => clearTimeout(t);
  }, [loadRequests]);

  const handleReviewConfirm = async () => {
    if (!reviewTarget) return;
    setProcessing(true);
    try {
      const { request, type } = reviewTarget;
      await api.patch(`/leave-requests/${request.id}/${type}`, { remark });
      toast.success(
        type === 'approve'
          ? `Approved ${request.requestCode} and updated balance.`
          : `Rejected ${request.requestCode}. No days deducted.`
      );
      setReviewTarget(null);
      setRemark('');
      loadRequests();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleExport = () => {
    exportToCSV(
      'leavedesk-requests.csv',
      ['Request ID', 'Employee', 'Code', 'Department', 'Category', 'Start Date', 'End Date', 'Days', 'Status', 'Reviewed By', 'Remark'],
      requests.map((r) => [
        r.requestCode,
        r.employee.fullName,
        r.employee.employeeCode,
        r.employee.department?.name || '',
        r.leaveCategory.name,
        formatDate(r.startDate),
        formatDate(r.endDate),
        r.numberOfDays,
        r.status,
        r.reviewedBy?.fullName || '',
        r.managerRemark || '',
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SearchFilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search employee name or request ID..."
        >
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-40"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          {user?.role === 'HR_ADMIN' && (
            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(1);
              }}
              className="input-field w-48"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
        </SearchFilterBar>

        {requests.length > 0 && (
          <button onClick={handleExport} className="btn-secondary shrink-0">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        )}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading leave requests..." />
        ) : requests.length === 0 ? (
          <EmptyState
            title="No leave requests found"
            description="Adjust your search or filters to see matching leave requests."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <th className="px-6 py-3.5">Request ID</th>
                    <th className="px-4 py-3.5">Employee</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Dates</th>
                    <th className="px-4 py-3.5">Days</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((r) => {
                    const canAct = r.status === 'PENDING' && r.employeeId !== user.id;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-3.5 font-mono text-xs font-semibold text-indigo-600">
                          {r.requestCode}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900">{r.employee.fullName}</p>
                          <p className="text-[11px] text-slate-400">{r.employee.employeeCode}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {r.employee.department?.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                          {r.leaveCategory.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {formatDate(r.startDate)} – {formatDate(r.endDate)}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800">{r.numberOfDays}</td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => navigate(`/requests/${r.id}`)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                              title="View details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canAct && (
                              <>
                                <button
                                  onClick={() => {
                                    setRemark('');
                                    setReviewTarget({ request: r, type: 'approve' });
                                  }}
                                  className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                                  title="Approve"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => {
                                    setRemark('');
                                    setReviewTarget({ request: r, type: 'reject' });
                                  }}
                                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                                  title="Reject"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!reviewTarget}
        onClose={() => setReviewTarget(null)}
        onConfirm={handleReviewConfirm}
        loading={processing}
        variant={reviewTarget?.type === 'approve' ? 'success' : 'danger'}
        title={
          reviewTarget?.type === 'approve' ? 'Approve Leave Request' : 'Reject Leave Request'
        }
        message={
          reviewTarget?.type === 'approve'
            ? `Approve ${reviewTarget?.request.numberOfDays} day(s) of ${reviewTarget?.request.leaveCategory.name} for ${reviewTarget?.request.employee.fullName}?`
            : `Reject leave request ${reviewTarget?.request.requestCode} from ${reviewTarget?.request.employee.fullName}? No balance will be deducted.`
        }
        confirmLabel={reviewTarget?.type === 'approve' ? 'Approve' : 'Reject'}
      >
        <div>
          <label className="label-text">Manager Remark (Optional)</label>
          <textarea
            rows={3}
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="Add an optional note for the employee..."
            className="input-field resize-none"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
