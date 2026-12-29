import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { CalendarPlus, Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { calculateBusinessDays, getTodayInputDate } from '../utils/formatters';

export default function ApplyLeavePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const today = getTodayInputDate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      leaveCategoryId: '',
      startDate: today,
      endDate: today,
      reason: '',
    },
  });

  const selectedCategoryId = watch('leaveCategoryId');
  const startDate = watch('startDate');
  const endDate = watch('endDate');

  useEffect(() => {
    api
      .get('/leave-balances/my')
      .then((res) => setBalances(res.data.data || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selectedBalance = useMemo(
    () => balances.find((b) => b.leaveCategoryId === selectedCategoryId),
    [balances, selectedCategoryId]
  );

  const workingDays = useMemo(() => calculateBusinessDays(startDate, endDate), [startDate, endDate]);

  const insufficientBalance =
    selectedBalance && workingDays > 0 && selectedBalance.remainingDays < workingDays;

  const onSubmit = async (values) => {
    setErrorMsg('');
    if (workingDays <= 0) {
      setErrorMsg('Please select a valid weekday range (weekends are excluded).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/leave-requests', values);
      toast.success('Leave request submitted successfully!');
      navigate(`/requests/${res.data.data.id}`);
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your leave balances..." />;

  const activeBalances = balances.filter((b) => b.leaveCategory?.isActive);

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 card p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-900">Submit Leave Request</h2>
          <p className="text-sm text-slate-500 mt-1">
            Weekends (Saturday and Sunday) are automatically excluded from leave duration.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <label htmlFor="leaveCategoryId" className="label-text">
              Leave Category *
            </label>
            <select
              id="leaveCategoryId"
              className={`input-field ${errors.leaveCategoryId ? 'border-rose-400' : ''}`}
              {...register('leaveCategoryId', { required: 'Please select a leave category.' })}
            >
              <option value="">Select a leave category...</option>
              {activeBalances.map((b) => (
                <option key={b.leaveCategoryId} value={b.leaveCategoryId}>
                  {b.leaveCategory.name} ({b.leaveCategory.code}) — {b.remainingDays} day(s) remaining
                </option>
              ))}
            </select>
            {errors.leaveCategoryId && (
              <p className="mt-1 text-xs text-rose-600">{errors.leaveCategoryId.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="startDate" className="label-text">
                Start Date *
              </label>
              <input
                id="startDate"
                type="date"
                min={today}
                className={`input-field ${errors.startDate ? 'border-rose-400' : ''}`}
                {...register('startDate', { required: 'Start date is required.' })}
              />
              {errors.startDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.startDate.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="endDate" className="label-text">
                End Date *
              </label>
              <input
                id="endDate"
                type="date"
                min={startDate || today}
                className={`input-field ${errors.endDate ? 'border-rose-400' : ''}`}
                {...register('endDate', {
                  required: 'End date is required.',
                  validate: (v) =>
                    !startDate || v >= startDate || 'End date cannot be before start date.',
                })}
              />
              {errors.endDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.endDate.message}</p>
              )}
            </div>
          </div>

          {/* Calculated Duration Banner */}
          <div
            className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
              workingDays < 0 || workingDays === 0 || insufficientBalance
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-indigo-50/70 border-indigo-200/80 text-indigo-950'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm">
              {insufficientBalance || workingDays <= 0 ? (
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
              )}
              <span>
                {workingDays < 0
                  ? 'Start date cannot be after end date.'
                  : workingDays === 0
                  ? 'Selected range contains only weekend days (Sat/Sun).'
                  : insufficientBalance
                  ? `Insufficient balance: need ${workingDays} day(s), only ${selectedBalance.remainingDays} available.`
                  : 'Calculated working leave duration (excluding Sat & Sun)'}
              </span>
            </div>
            {workingDays > 0 && (
              <span className="px-3 py-1 rounded-lg bg-white border border-indigo-200 text-sm font-bold text-indigo-700 whitespace-nowrap">
                {workingDays} {workingDays === 1 ? 'Day' : 'Days'}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="reason" className="label-text">
              Reason for Leave *
            </label>
            <textarea
              id="reason"
              rows={4}
              placeholder="Briefly explain the reason for your leave request..."
              className={`input-field resize-none ${errors.reason ? 'border-rose-400' : ''}`}
              {...register('reason', {
                required: 'Please enter a reason for your leave request.',
                minLength: { value: 5, message: 'Reason must be at least 5 characters.' },
                maxLength: { value: 1000, message: 'Reason cannot exceed 1000 characters.' },
              })}
            />
            {errors.reason && (
              <p className="mt-1 text-xs text-rose-600">{errors.reason.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || workingDays <= 0 || insufficientBalance}
              className="btn-primary"
            >
              <CalendarPlus className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Leave Request'}
            </button>
          </div>
        </form>
      </div>

      {/* Sidebar Balances Summary */}
      <div className="lg:col-span-4 space-y-4">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Your Current Balances</h3>
          <div className="space-y-3">
            {activeBalances.map((b) => (
              <div
                key={b.id}
                className={`p-3 rounded-xl border transition-colors ${
                  selectedCategoryId === b.leaveCategoryId
                    ? 'border-indigo-300 bg-indigo-50/50'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    {b.leaveCategory.name}
                  </span>
                  <span className="text-xs font-bold text-indigo-600">{b.remainingDays} left</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {b.usedDays} used of {b.totalAllocatedDays} days ·{' '}
                  {b.leaveCategory.isPaid ? 'Paid' : 'Unpaid'}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5 bg-slate-50 border-slate-200/70">
          <div className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
            <Info className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold text-slate-800 mb-1">Leave Policy Rules</p>
              <ul className="space-y-1 list-disc list-inside">
                <li>Past dates cannot be selected for new requests.</li>
                <li>Saturdays & Sundays are excluded automatically.</li>
                <li>Overlapping pending/approved leaves are blocked.</li>
                <li>Balance is deducted only after manager/HR approval.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
