import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Building2, Plus, Pencil, Users } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/ui/Modal';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import StatusBadge from '../components/ui/StatusBadge';

export default function DepartmentsPage() {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/departments');
      setDepartments(res.data.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', code: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    reset({ name: dept.name, code: dept.code, description: dept.description || '' });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/departments/${editing.id}`, values);
        toast.success('Department updated.');
      } else {
        await api.post('/departments', values);
        toast.success('Department created.');
      }
      setModalOpen(false);
      loadDepartments();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading departments..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Departments</h2>
          <p className="text-sm text-slate-500">Organize employees and scope manager approval workflows.</p>
        </div>
        <button onClick={openCreate} className="btn-primary shrink-0">
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {departments.map((d) => (
          <div key={d.id} className="card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={d.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  <button
                    onClick={() => openEdit(d)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-base font-bold text-slate-900">{d.name}</h3>
                <p className="text-xs font-mono text-indigo-600 mt-0.5">{d.code}</p>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  {d.description || 'No description provided.'}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {d._count?.employees || 0} employees
              </span>
              <span className="text-slate-400 truncate max-w-[150px]">
                {d.employees?.[0]?.fullName ? `Mgr: ${d.employees[0].fullName}` : 'No manager assigned'}
              </span>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Department' : 'Create Department'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label-text">Department Name *</label>
            <input
              className="input-field"
              placeholder="e.g. Product Design"
              {...register('name', { required: 'Department name is required.' })}
            />
            {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label-text">Code *</label>
            <input
              className="input-field font-mono uppercase"
              placeholder="e.g. DES"
              {...register('code', { required: 'Department code is required.' })}
            />
            {errors.code && <p className="text-xs text-rose-600 mt-1">{errors.code.message}</p>}
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={3}
              className="input-field resize-none"
              placeholder="Short summary of department responsibilities..."
              {...register('description')}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
