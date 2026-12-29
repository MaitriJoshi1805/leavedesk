import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarPlus, Eye, Ban } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/ui/StatusBadge';
import Pagination from '../components/ui/Pagination';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { formatDate } from '../utils/formatters';

export default function MyRequestsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/leave-requests/my', {
        params: { status: statusFilter || undefined, page, limit: 10 },
      });
      setRequests(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.patch(`/leave-requests/${cancelTarget.id}/cancel`);
      toast.success(`Request ${cancelTarget.requestCode} cancelled.`);
      setCancelTarget(null);
      loadRequests();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map((st) => (
            <button
              key={st || 'ALL'}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st ? st.charAt(0) + st.slice(1).toLowerCase() : 'All Requests'}
            </button>
          ))}
        </div>
        <Link to="/apply-leave" className="btn-primary shrink-0">
          <CalendarPlus className="w-4 h-4" />
          Apply Leave
        </Link>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading your leave requests..." />
        ) : requests.length === 0 ? (
          <EmptyState
            title="No leave requests found"
            description={
              statusFilter
                ? `You have no ${statusFilter.toLowerCase()} leave requests.`
                : 'You have not submitted any leave requests yet.'
            }
            action={
              <Link to="/apply-leave" className="btn-primary">
                <CalendarPlus className="w-4 h-4" /> Apply Leave
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <th className="px-6 py-3.5">Request ID</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Dates</th>
                    <th className="px-4 py-3.5">Days</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Reviewed By</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-indigo-600">
                        {r.requestCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-medium text-slate-900">{r.leaveCategory.name}</span>
                        <span className="ml-1.5 text-[11px] text-slate-400">({r.leaveCategory.code})</span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(r.startDate)} – {formatDate(r.endDate)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800">{r.numberOfDays}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {r.reviewedBy ? r.reviewedBy.fullName : '—'}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => navigate(`/requests/${r.id}`)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                            title="View details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {r.status === 'PENDING' && (
                            <button
                              onClick={() => setCancelTarget(r)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Cancel request"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        title="Cancel Leave Request"
        message={`Are you sure you want to cancel request ${cancelTarget?.requestCode}? This action cannot be undone.`}
        confirmLabel="Cancel Request"
      />
    </div>
  );
}
