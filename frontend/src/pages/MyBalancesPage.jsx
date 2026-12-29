import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Wallet } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import StatusBadge from '../components/ui/StatusBadge';
import EmptyState from '../components/ui/EmptyState';

export default function MyBalancesPage() {
  const toast = useToast();
  const [balances, setBalances] = useState([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/leave-balances/my', { params: { year } })
      .then((res) => setBalances(res.data.data || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [year]);

  if (loading) return <LoadingSpinner label="Loading leave balances..." />;

  const totals = balances.reduce(
    (acc, b) => {
      acc.allocated += b.totalAllocatedDays;
      acc.used += b.usedDays;
      acc.remaining += b.remainingDays;
      return acc;
    },
    { allocated: 0, used: 0, remaining: 0 }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Leave Balance Overview ({year})</h2>
          <p className="text-sm text-slate-500">Track your allocated, used, and remaining leave days per category.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="input-field w-28"
          >
            {[year - 1, year, year + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <Link to="/apply-leave" className="btn-primary shrink-0">
            <CalendarPlus className="w-4 h-4" /> Apply Leave
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Allocated</p>
          <p className="text-3xl font-bold text-slate-900 mt-1.5">{totals.allocated}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Used</p>
          <p className="text-3xl font-bold text-sky-600 mt-1.5">{totals.used}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Remaining</p>
          <p className="text-3xl font-bold text-emerald-600 mt-1.5">{totals.remaining}</p>
        </div>
      </div>

      {balances.length === 0 ? (
        <div className="card">
          <EmptyState icon={Wallet} title="No leave balances found" description={`No allocations found for year ${year}.`} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {balances.map((b) => {
            const pct =
              b.totalAllocatedDays > 0
                ? Math.min(100, Math.round((b.usedDays / b.totalAllocatedDays) * 100))
                : 0;
            return (
              <div key={b.id} className="card p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{b.leaveCategory.name}</h3>
                      <span className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-slate-100 text-slate-600 rounded">
                        {b.leaveCategory.code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{b.leaveCategory.description || 'Standard company leave policy.'}</p>
                  </div>
                  <StatusBadge status={b.leaveCategory.isPaid ? 'PAID' : 'UNPAID'} showDot={false} />
                </div>

                <div className="mt-5">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-600">Utilization ({pct}%)</span>
                    <span className="font-bold text-indigo-600">{b.remainingDays} days remaining</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100 text-center">
                  <div>
                    <p className="text-[11px] text-slate-500">Allocated</p>
                    <p className="text-base font-bold text-slate-900">{b.totalAllocatedDays}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Used</p>
                    <p className="text-base font-bold text-sky-600">{b.usedDays}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Remaining</p>
                    <p className="text-base font-bold text-emerald-600">{b.remainingDays}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
