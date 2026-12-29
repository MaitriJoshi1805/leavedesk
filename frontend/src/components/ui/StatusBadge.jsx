import React from 'react';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200/80 dot:bg-amber-500',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200/80',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200/80',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200/80',
  PAID: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  UNPAID: 'bg-slate-100 text-slate-600 border-slate-200/80',
  HR_ADMIN: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  MANAGER: 'bg-sky-50 text-sky-700 border-sky-200/80',
  EMPLOYEE: 'bg-slate-100 text-slate-700 border-slate-200/80',
};

const DOT_COLORS = {
  PENDING: 'bg-amber-500',
  APPROVED: 'bg-emerald-500',
  REJECTED: 'bg-rose-500',
  CANCELLED: 'bg-slate-400',
  ACTIVE: 'bg-emerald-500',
  INACTIVE: 'bg-slate-400',
};

const LABELS = {
  HR_ADMIN: 'HR Admin',
  MANAGER: 'Manager',
  EMPLOYEE: 'Employee',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  PAID: 'Paid',
  UNPAID: 'Unpaid',
};

export default function StatusBadge({ status, showDot = true, label }) {
  const key = String(status || '').toUpperCase();
  const classes = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const dot = DOT_COLORS[key];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${classes}`}
    >
      {showDot && dot && <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />}
      {label || LABELS[key] || status}
    </span>
  );
}
