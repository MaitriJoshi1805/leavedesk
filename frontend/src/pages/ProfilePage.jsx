import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Lock, Save, UserCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/ui/StatusBadge';
import { formatDate, getInitials } from '../utils/formatters';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const profileForm = useForm({
    defaultValues: { fullName: user?.fullName || '' },
  });

  const passwordForm = useForm({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const handleSaveProfile = async (values) => {
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', values);
      await refreshUser();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (values) => {
    if (values.newPassword !== values.confirmPassword) {
      passwordForm.setError('confirmPassword', { message: 'Passwords do not match.' });
      return;
    }
    setSavingPass(true);
    try {
      await api.put('/auth/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      passwordForm.reset();
      toast.success('Password changed successfully.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="card p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl font-bold shrink-0">
          {getInitials(user?.fullName)}
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">{user?.fullName}</h2>
            <StatusBadge status={user?.role} showDot={false} />
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            {user?.designation} · {user?.department?.name}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Employee ID: <span className="font-mono text-slate-600">{user?.employeeCode}</span> · Joined {formatDate(user?.joiningDate)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <UserCircle className="w-4 h-4 text-indigo-600" /> Personal Details
          </h3>
          <form onSubmit={profileForm.handleSubmit(handleSaveProfile)} className="space-y-4">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                className="input-field"
                {...profileForm.register('fullName', { required: 'Full name is required.', minLength: 2 })}
              />
            </div>
            <div>
              <label className="label-text">Work Email</label>
              <input type="email" value={user?.email || ''} disabled className="input-field" />
            </div>
            <div>
              <label className="label-text">Department</label>
              <input type="text" value={user?.department?.name || ''} disabled className="input-field" />
            </div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              <Save className="w-4 h-4" />
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Lock className="w-4 h-4 text-indigo-600" /> Change Password
          </h3>
          <form onSubmit={passwordForm.handleSubmit(handleChangePassword)} className="space-y-4">
            <div>
              <label className="label-text">Current Password</label>
              <input
                type="password"
                className="input-field"
                {...passwordForm.register('currentPassword', { required: 'Current password is required.' })}
              />
              {passwordForm.formState.errors.currentPassword && (
                <p className="text-xs text-rose-600 mt-1">{passwordForm.formState.errors.currentPassword.message}</p>
              )}
            </div>
            <div>
              <label className="label-text">New Password</label>
              <input
                type="password"
                className="input-field"
                {...passwordForm.register('newPassword', {
                  required: 'New password is required.',
                  minLength: { value: 8, message: 'At least 8 characters required.' },
                })}
              />
              {passwordForm.formState.errors.newPassword && (
                <p className="text-xs text-rose-600 mt-1">{passwordForm.formState.errors.newPassword.message}</p>
              )}
            </div>
            <div>
              <label className="label-text">Confirm New Password</label>
              <input
                type="password"
                className="input-field"
                {...passwordForm.register('confirmPassword', { required: 'Please confirm your password.' })}
              />
              {passwordForm.formState.errors.confirmPassword && (
                <p className="text-xs text-rose-600 mt-1">{passwordForm.formState.errors.confirmPassword.message}</p>
              )}
            </div>
            <button type="submit" disabled={savingPass} className="btn-primary">
              <Lock className="w-4 h-4" />
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
