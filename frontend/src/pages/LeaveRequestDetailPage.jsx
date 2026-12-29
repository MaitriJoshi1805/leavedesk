import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Ban,
  CalendarDays,
  User,
  Clock,
  MessageSquare,
  Activity,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { formatDate, formatDateTime, getRoleLabel } from '../utils/formatters';

export default function LeaveRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [remark, setRemark] = useState('');
  const [actionType, setActionType] = useState(null); // 'approve' | 'reject' | 'cancel'
  const [processing, setProcessing] = useState(false);

  const loadRequest = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/leave-requests/${id}`);
      setRequest(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRequest();
  }, [loadRequest]);

  const canReview =
    request &&
    request.status === 'PENDING' &&
    request.employeeId !== user.id &&
    (user.role === 'HR_ADMIN' ||
      (user.role === 'MANAGER' && request.employee.departmentId === user.departmentId));

  const canCancel =
    request &&
    request.status === 'PENDING' &&
    (request.employeeId === user.id || user.role === 'HR_ADMIN');

  const handleAction = async () => {
    if (!actionType) return;
    setProcessing(true);
    try {
      if (actionType === 'approve') {
        await api.patch(`/leave-requests/${id}/approve`, { remark });
        toast.success('Leave request approved and balance updated.');
      } else if (actionType === 'reject') {
        await api.patch(`/leave-requests/${id}/reject`, { remark });
        toast.success('Leave request rejected. Balance was not deducted.');
      } else if (actionType === 'cancel') {
        await api.patch(`/leave-requests/${id}/cancel`);
        toast.success('Leave request cancelled.');
      }
      setActionType(null);
      setRemark('');
      loadRequest();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading leave request details..." />;

  if (error || !request) {
    return (
      <div className="max-w-lg mx-auto card p-8 text-center">
        <p className="text-sm font-medium text-rose-600 mb-4">{error || 'Request not found.'}</p>
        <button onClick={() => navigate(-1)} className="btn-secondary">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary self-start">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex flex-wrap items-center gap-2.5">
          {canCancel && (
            <button onClick={() => setActionType('cancel')} className="btn-secondary text-rose-600 border-rose-200 hover:bg-rose-50">
              <Ban className="w-4 h-4" /> Cancel Request
            </button>
          )}
          {canReview && (
            <>
              <button onClick={() => setActionType('reject')} className="btn-danger">
                <XCircle className="w-4 h-4" /> Reject
              </button>
              <button onClick={() => setActionType('approve')} className="btn-success">
                <CheckCircle2 className="w-4 h-4" /> Approve
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <p className="font-mono text-xs font-semibold text-indigo-600">{request.requestCode}</p>
                <h2 className="text-xl font-bold text-slate-900 mt-1">
                  {request.leaveCategory.name}{' '}
                  <span className="text-sm font-medium text-slate-500">({request.leaveCategory.code})</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Submitted on {formatDateTime(request.createdAt)}
                </p>
              </div>
              <StatusBadge status={request.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-5 border-b border-slate-100">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" /> Start Date
                </p>
                <p className="text-sm font-bold text-slate-900 mt-1">{formatDate(request.startDate)}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" /> End Date
                </p>
                <p className="text-sm font-bold text-slate-900 mt-1">{formatDate(request.endDate)}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Working Days
                </p>
                <p className="text-sm font-bold text-indigo-900 mt-1">
                  {request.numberOfDays} {request.numberOfDays === 1 ? 'Day' : 'Days'}
                </p>
              </div>
            </div>

            <div className="pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Employee Reason
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50 p-4 rounded-xl border border-slate-100">
                {request.reason}
              </p>
            </div>

            {(request.reviewedBy || request.managerRemark) && (
              <div className="pt-5 mt-5 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" /> Reviewer Decision
                </h3>
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {request.reviewedBy?.fullName || 'Reviewer'}{' '}
                      {request.reviewedBy?.role && (
                        <span className="text-slate-500 font-normal">
                          ({getRoleLabel(request.reviewedBy.role)})
                        </span>
                      )}
                    </span>
                    <span className="text-slate-400">
                      {request.reviewedAt ? formatDateTime(request.reviewedAt) : ''}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">
                    {request.managerRemark || 'No remark added.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {request.activityHistory?.length > 0 && (
            <div className="card p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" /> Audit Trail
              </h3>
              <div className="space-y-3">
                {request.activityHistory.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 text-xs border-l-2 border-indigo-200 pl-3 py-0.5">
                    <div>
                      <p className="text-slate-800 font-medium">{log.description}</p>
                      <p className="text-slate-400 mt-0.5">{formatDateTime(log.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="card p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Employee Info
            </h3>
            <div className="space-y-2 text-sm">
              <p className="font-bold text-slate-900">{request.employee.fullName}</p>
              <p className="text-xs text-slate-500">{request.employee.designation}</p>
              <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Employee ID</span>
                  <span className="font-mono font-semibold text-slate-800">{request.employee.employeeCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Department</span>
                  <span className="font-medium text-slate-800">{request.employee.department?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Email</span>
                  <span className="text-slate-700 truncate max-w-[160px]">{request.employee.email}</span>
                </div>
              </div>
            </div>
          </div>

          {request.currentBalance && (
            <div className="card p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                {request.leaveCategory.code} Balance ({request.currentBalance.year})
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Allocated</span>
                  <span className="font-semibold text-slate-900">{request.currentBalance.totalAllocatedDays} days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Used Days</span>
                  <span className="font-semibold text-slate-900">{request.currentBalance.usedDays} days</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100 text-sm">
                  <span className="font-semibold text-slate-700">Remaining</span>
                  <span className="font-bold text-indigo-600">{request.currentBalance.remainingDays} days</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!actionType}
        onClose={() => setActionType(null)}
        onConfirm={handleAction}
        loading={processing}
        variant={actionType === 'approve' ? 'success' : 'danger'}
        title={
          actionType === 'approve'
            ? 'Approve Leave Request'
            : actionType === 'reject'
            ? 'Reject Leave Request'
            : 'Cancel Leave Request'
        }
        message={
          actionType === 'approve'
            ? `Approve ${request.numberOfDays} day(s) of ${request.leaveCategory.name} for ${request.employee.fullName}? Leave balance will be deducted atomically.`
            : actionType === 'reject'
            ? `Reject ${request.employee.fullName}'s request? No leave balance will be deducted.`
            : `Cancel leave request ${request.requestCode}?`
        }
        confirmLabel={
          actionType === 'approve'
            ? 'Approve Request'
            : actionType === 'reject'
            ? 'Reject Request'
            : 'Cancel Request'
        }
      >
        {(actionType === 'approve' || actionType === 'reject') && (
          <div>
            <label className="label-text">Remark (Optional)</label>
            <textarea
              rows={3}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder={
                actionType === 'approve'
                  ? 'Optional approval note...'
                  : 'Provide a clear reason for rejection...'
              }
              className="input-field resize-none"
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
