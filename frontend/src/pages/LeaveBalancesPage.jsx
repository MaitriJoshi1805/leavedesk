import React, { useCallback, useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/ui/Modal';
import Pagination from '../components/ui/Pagination';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import SearchFilterBar from '../components/ui/SearchFilterBar';

export default function LeaveBalancesPage() {
  const toast = useToast();
  const [balances, setBalances] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [leaveCategoryId, setLeaveCategoryId] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState(null);
  const [totalAllocatedDays, setTotalAllocatedDays] = useState('');
  const [usedDays, setUsedDays] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/departments'), api.get('/leave-categories')])
      .then(([d, c]) => {
        setDepartments(d.data.data || []);
        setCategories(c.data.data || []);
      })
      .catch(() => {});
  }, []);

  const loadBalances = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/leave-balances', {
        params: {
          year,
          search: search || undefined,
          departmentId: departmentId || undefined,
          leaveCategoryId: leaveCategoryId || undefined,
          page,
          limit: 15,
        },
      });
      setBalances(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [year, search, departmentId, leaveCategoryId, page]);

  useEffect(() => {
    const t = setTimeout(loadBalances, 200);
    return () => clearTimeout(t);
  }, [loadBalances]);

  const openAdjust = (b) => {
    setEditing(b);
    setTotalAllocatedDays(String(b.totalAllocatedDays));
    setUsedDays(String(b.usedDays));
    setReason('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/leave-balances/${editing.id}`, {
        totalAllocatedDays: Number(totalAllocatedDays),
        usedDays: Number(usedDays),
        reason,
      });
      toast.success('Leave balance adjusted successfully.');
      setEditing(null);
      loadBalances();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const previewRemaining =
    Number(totalAllocatedDays || 0) - Number(usedDays || 0);

  return (
    <div className="space-y-5">
      <SearchFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search employee name or code..."
      >
        <select
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value);
            setPage(1);
          }}
          className="input-field w-44"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={leaveCategoryId}
          onChange={(e) => {
            setLeaveCategoryId(e.target.value);
            setPage(1);
          }}
          className="input-field w-44"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
        <select
          value={year}
          onChange={(e) => {
            setYear(Number(e.target.value));
            setPage(1);
          }}
          className="input-field w-28"
        >
          {[year - 1, year, year + 1].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </SearchFilterBar>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading employee leave balances..." />
        ) : balances.length === 0 ? (
          <EmptyState title="No balance records found" description="Try adjusting your search or filter criteria." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <th className="px-6 py-3.5">Employee</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5 text-right">Allocated</th>
                    <th className="px-4 py-3.5 text-right">Used</th>
                    <th className="px-4 py-3.5 text-right">Remaining</th>
                    <th className="px-6 py-3.5 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {balances.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/80">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">{b.employee.fullName}</p>
                        <p className="text-[11px] text-slate-400">{b.employee.employeeCode}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {b.employee.department?.name}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-medium text-slate-800">{b.leaveCategory.name}</span>
                        <span className="ml-1.5 font-mono text-[10px] text-slate-400">
                          {b.leaveCategory.code}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-800">
                        {b.totalAllocatedDays}
                      </td>
                      <td className="px-4 py-3.5 text-right text-sky-600 font-medium">{b.usedDays}</td>
                      <td className="px-4 py-3.5 text-right font-bold text-emerald-600">
                        {b.remainingDays}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          onClick={() => openAdjust(b)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                          title="Adjust leave balance"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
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

      <Modal
        isOpen={!!editing}
        onClose={() => setEditing(null)}
        title="Adjust Leave Balance"
        subtitle={
          editing ? `${editing.employee.fullName} — ${editing.leaveCategory.name} (${editing.year})` : ''
        }
        size="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Total Allocated *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="365"
                required
                value={totalAllocatedDays}
                onChange={(e) => setTotalAllocatedDays(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Used Days *</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="365"
                required
                value={usedDays}
                onChange={(e) => setUsedDays(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div
            className={`p-3 rounded-lg text-xs font-medium border flex justify-between ${
              previewRemaining < 0
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span>New Remaining Balance:</span>
            <span className="font-bold">{previewRemaining.toFixed(1)} days</span>
          </div>

          <div>
            <label className="label-text">Adjustment Reason (Optional)</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Carry-forward credit from last year"
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || previewRemaining < 0}
              className="btn-primary"
            >
              {saving ? 'Saving...' : 'Update Balance'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
