import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Save } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { getTodayInputDate, toInputDate } from '../utils/formatters';

export default function EmployeeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      employeeCode: '',
      fullName: '',
      email: '',
      password: '',
      departmentId: '',
      designation: '',
      role: 'EMPLOYEE',
      joiningDate: getTodayInputDate(),
      isActive: true,
    },
  });

  useEffect(() => {
    const load = async () => {
      try {
        const deptRes = await api.get('/departments');
        setDepartments(deptRes.data.data || []);

        if (isEdit) {
          const empRes = await api.get(`/employees/${id}`);
          const emp = empRes.data.data;
          reset({
            employeeCode: emp.employeeCode,
            fullName: emp.fullName,
            email: emp.email,
            password: '',
            departmentId: emp.departmentId,
            designation: emp.designation,
            role: emp.role,
            joiningDate: toInputDate(emp.joiningDate),
            isActive: emp.isActive,
          });
        }
      } catch (err) {
        toast.error(err.message);
        navigate('/employees');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit, reset]);

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = { ...values };
      if (!payload.employeeCode) delete payload.employeeCode;
      if (isEdit && !payload.password) delete payload.password;

      if (isEdit) {
        await api.put(`/employees/${id}`, payload);
        toast.success('Employee updated successfully.');
      } else {
        await api.post('/employees', payload);
        toast.success('Employee added and leave balances initialized.');
      }
      navigate('/employees');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading form..." />;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button onClick={() => navigate('/employees')} className="btn-secondary">
        <ArrowLeft className="w-4 h-4" /> Back to Employees
      </button>

      <div className="card p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-900">
            {isEdit ? 'Edit Employee Details' : 'Add New Employee'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {isEdit
              ? 'Update profile, department assignment, or role permissions.'
              : 'New employees automatically receive annual leave balances for all active categories.'}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Full Name *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Rohan Mehta"
                {...register('fullName', { required: 'Full name is required.', minLength: 2 })}
              />
              {errors.fullName && <p className="text-xs text-rose-600 mt-1">{errors.fullName.message}</p>}
            </div>

            <div>
              <label className="label-text">Employee ID (Optional)</label>
              <input
                type="text"
                className="input-field font-mono"
                placeholder="Auto-generated (e.g. LD-1012)"
                {...register('employeeCode')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Work Email *</label>
              <input
                type="email"
                className="input-field"
                placeholder="employee@leavedesk.com"
                {...register('email', {
                  required: 'Email is required.',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address.' },
                })}
              />
              {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="label-text">
                {isEdit ? 'Reset Password (Optional)' : 'Temporary Password *'}
              </label>
              <input
                type="password"
                className="input-field"
                placeholder={isEdit ? 'Leave blank to keep current' : 'Minimum 8 characters'}
                {...register('password', {
                  required: !isEdit ? 'Password is required.' : false,
                  minLength: { value: 8, message: 'Password must be at least 8 characters.' },
                })}
              />
              {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Department *</label>
              <select
                className="input-field"
                {...register('departmentId', { required: 'Please select a department.' })}
              >
                <option value="">Select department...</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
              {errors.departmentId && (
                <p className="text-xs text-rose-600 mt-1">{errors.departmentId.message}</p>
              )}
            </div>

            <div>
              <label className="label-text">Designation *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Full Stack Engineer"
                {...register('designation', { required: 'Designation is required.' })}
              />
              {errors.designation && (
                <p className="text-xs text-rose-600 mt-1">{errors.designation.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Role *</label>
              <select className="input-field" {...register('role')}>
                <option value="EMPLOYEE">Employee</option>
                <option value="MANAGER">Manager</option>
                <option value="HR_ADMIN">HR Admin</option>
              </select>
            </div>

            <div>
              <label className="label-text">Joining Date *</label>
              <input
                type="date"
                className="input-field"
                {...register('joiningDate', { required: 'Joining date is required.' })}
              />
              {errors.joiningDate && (
                <p className="text-xs text-rose-600 mt-1">{errors.joiningDate.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              id="isActive"
              type="checkbox"
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              {...register('isActive')}
            />
            <label htmlFor="isActive" className="text-sm text-slate-700 font-medium">
              Account is active and permitted to sign in
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => navigate('/employees')} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              <Save className="w-4 h-4" />
              {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
