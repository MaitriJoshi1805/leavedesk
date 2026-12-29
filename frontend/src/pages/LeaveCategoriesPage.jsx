import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Pencil, Trash2, Power } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import StatusBadge from '../components/ui/StatusBadge';

export default function LeaveCategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await api.get('/leave-categories');
      setCategories(res.data.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', code: '', description: '', annualAllowance: 12, isPaid: true, isActive: true });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    reset({
      name: cat.name,
      code: cat.code,
      description: cat.description || '',
      annualAllowance: cat.annualAllowance,
      isPaid: cat.isPaid,
      isActive: cat.isActive,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/leave-categories/${editing.id}`, values);
        toast.success('Leave category updated.');
      } else {
        await api.post('/leave-categories', values);
        toast.success('Leave category created and allocated to active employees.');
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat) => {
    try {
      await api.put(`/leave-categories/${cat.id}`, { isActive: !cat.isActive });
      toast.success(`${cat.name} ${cat.isActive ? 'deactivated' : 'activated'}.`);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.delete(`/leave-categories/${deleteTarget.id}`);
      toast.success('Leave category deleted.');
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading leave categories..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Leave Categories</h2>
          <p className="text-sm text-slate-500">
            Configure leave policies, annual allowances, and paid/unpaid status.
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary shrink-0">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <th className="px-6 py-3.5">Category</th>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Annual Days</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Requests</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/80">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900">{cat.name}</p>
                    <p className="text-xs text-slate-500 max-w-sm truncate">{cat.description || '—'}</p>
                  </td>
                  <td className="px-4 py-4 font-mono text-xs font-semibold text-indigo-600">{cat.code}</td>
                  <td className="px-4 py-4 font-bold text-slate-900">{cat.annualAllowance}</td>
                  <td className="px-4 py-4">
                    <StatusBadge status={cat.isPaid ? 'PAID' : 'UNPAID'} showDot={false} />
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-600">{cat._count?.leaveRequests || 0}</td>
                  <td className="px-4 py-4">
                    <StatusBadge status={cat.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEdit(cat)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => toggleActive(cat)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                        title={cat.isActive ? 'Deactivate' : 'Activate'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(cat)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete (only if unused)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Leave Category' : 'Create Leave Category'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Category Name *</label>
              <input
                className="input-field"
                placeholder="e.g. Bereavement Leave"
                {...register('name', { required: 'Category name is required.' })}
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label-text">Code *</label>
              <input
                className="input-field font-mono uppercase"
                placeholder="e.g. BL"
                {...register('code', { required: 'Code is required.' })}
              />
              {errors.code && <p className="text-xs text-rose-600 mt-1">{errors.code.message}</p>}
            </div>
          </div>

          <div>
            <label className="label-text">Annual Leave Allowance (Days) *</label>
            <input
              type="number"
              min="0"
              max="365"
              className="input-field"
              {...register('annualAllowance', { required: true, min: 0, max: 365 })}
            />
          </div>

          <div>
            <label className="label-text">Description</label>
            <textarea rows={3} className="input-field resize-none" {...register('description')} />
          </div>

          <div className="flex items-center gap-6">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 font-medium">
              <input type="checkbox" className="w-4 h-4 rounded text-indigo-600" {...register('isPaid')} />
              Paid Leave
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 font-medium">
              <input type="checkbox" className="w-4 h-4 rounded text-indigo-600" {...register('isActive')} />
              Active
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete Leave Category"
        message={`Delete "${deleteTarget?.name}"? Categories referenced by existing leave requests cannot be deleted (deactivate them instead).`}
        confirmLabel="Delete"
      />
    </div>
  );
}
