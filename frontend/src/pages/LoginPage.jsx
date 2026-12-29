import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Lock, Mail, ArrowRight, ShieldCheck, CalendarCheck2, BarChart3, Eye, EyeOff } from 'lucide-react';
import Logo from '../components/ui/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    setAuthError('');
    try {
      const user = await login(values.email, values.password);
      toast.success(`Welcome back, ${user.fullName}!`);
      navigate('/dashboard');
    } catch (err) {
      setAuthError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 bg-navy-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #4F46E5 0%, transparent 45%), radial-gradient(circle at 80% 80%, #0EA5E9 0%, transparent 45%)',
          }}
        />
        <div className="relative z-10">
          <Logo light />
        </div>

        <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-200 text-xs font-medium mb-6">
            TRANSFORM Solutions (P) Limited
          </span>
          <h1 className="text-4xl xl:text-5xl font-bold tracking-tight leading-[1.15]">
            Modern leave management, built for clarity and speed.
          </h1>
          <p className="mt-5 text-base text-slate-300 leading-relaxed">
            Replace scattered emails and spreadsheets with one centralized HRMS platform for leave
            applications, instant balance tracking, and transactional manager approvals.
          </p>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                icon: CalendarCheck2,
                title: 'Smart Tracking',
                desc: 'Auto-excludes weekends & blocks overlapping requests.',
              },
              {
                icon: ShieldCheck,
                title: 'Role Security',
                desc: 'Strict Employee, Manager & HR Admin access control.',
              },
              {
                icon: BarChart3,
                title: 'Live Insights',
                desc: 'Real-time PostgreSQL balance and team analytics.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm"
                >
                  <Icon className="w-5 h-5 text-indigo-400 mb-2.5" />
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-6">
          <span>LeaveDesk HRMS v1.0</span>
          <span>Powered by PostgreSQL & Prisma ORM</span>
        </div>
      </div>

      {/* Right Sign-in Form */}
      <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8">
            <Logo />
          </div>

          <div className="card p-8 shadow-soft">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to LeaveDesk</h2>
              <p className="text-sm text-slate-500 mt-1">
                Enter your work email and password to access your dashboard.
              </p>
            </div>

            {authError && (
              <div className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="label-text">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@leavedesk.com"
                    className={`input-field pl-10 ${errors.email ? 'border-rose-400 focus:ring-rose-500/20' : ''}`}
                    {...register('email', {
                      required: 'Email address is required.',
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: 'Enter a valid email address.',
                      },
                    })}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className={`input-field pl-10 pr-10 ${errors.password ? 'border-rose-400 focus:ring-rose-500/20' : ''}`}
                    {...register('password', {
                      required: 'Password is required.',
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5 mt-2"
              >
                {submitting ? (
                  'Signing in...'
                ) : (
                  <>
                    Sign In <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs text-slate-500 text-center">
                Need access or forgot your password? Please contact your HR Administrator.
                Local testing sample accounts are documented in <code className="font-mono text-slate-700">README.md</code>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
