import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Mail, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Button } from '../../components/ui/Button';

export const ForgotPassword = () => {
  const [submitting, setSubmitting] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', data);
      toast.success(res.data.message);
      if (res.data.data?.devResetToken) {
        setDevResetUrl(`/reset-password?token=${res.data.data.devResetToken}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reset link');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 sm:p-8">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">Reset your password</h1>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        Enter your email address and we’ll send you a password reset link.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              placeholder="you@company.com"
              className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 outline-none focus:ring-2 focus:ring-primary-500/30"
              {...register('email', { required: 'Email is required' })}
            />
          </div>
          {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
        </div>

        <Button type="submit" className="w-full" loading={submitting}>
          Send Reset Link
        </Button>
      </form>

      {devResetUrl && (
        <div className="mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs">
          <p className="font-medium text-amber-800 dark:text-amber-300">Development Reset Link:</p>
          <Link to={devResetUrl} className="text-primary-600 underline break-all">
            Open Reset Password Page
          </Link>
        </div>
      )}

      <Link
        to="/login"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Sign In
      </Link>
    </div>
  );
};
