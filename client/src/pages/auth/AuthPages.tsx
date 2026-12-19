import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck, MailCheck, ArrowRight, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiFetch } from '../../lib/api';
import { BrandLogo } from '../../components/ui/BrandLogo';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().optional(),
  preferredStream: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const LoginPage: React.FC<{ adminMode?: boolean }> = ({ adminMode = false }) => {
  const { login, googleEnabled } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setError('');
    try {
      const user = await login(values.email, values.password);
      if (adminMode && user.role !== 'ADMIN') {
        setError('This account does not have administrator access.');
        return;
      }
      showToast(`Welcome back, ${user.fullName.split(' ')[0]}!`, 'success');
      if (user.role === 'ADMIN' && adminMode) navigate('/admin');
      else if (user.role === 'ADMIN') navigate('/admin');
      else navigate('/student/dashboard');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-[#FEF8EB]/60">
      <div className="w-full max-w-md card-surface p-7 sm:p-8 shadow-lg">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <BrandLogo dark={false} />
          </div>
          {adminMode ? (
            <>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0D2B5A] text-[#FDE047] px-3 py-1 text-xs font-bold mb-2">
                <ShieldCheck className="w-3.5 h-3.5" /> Administrator Console
              </div>
              <h1 className="font-display text-2xl font-extrabold text-[#111827]">Admin Sign In</h1>
              <p className="text-xs text-[#6B7280] mt-1">Authorized platform administrators only.</p>
            </>
          ) : (
            <>
              <h1 className="font-display text-2xl font-extrabold text-[#111827]">Sign in to VidyaPath</h1>
              <p className="text-xs text-[#6B7280] mt-1">Access saved colleges, enquiries, and admission tracking.</p>
            </>
          )}
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label-field">Email Address</label>
            <input type="email" className="input-field" placeholder={adminMode ? 'admin@vidyapath.in' : 'you@example.com'} {...register('email')} />
            {errors.email && <p className="text-xs text-[#EF4444] mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#374151]">Password</label>
              {!adminMode && (
                <Link to="/forgot-password" className="text-xs font-semibold text-[#2563EB] hover:underline">
                  Forgot password?
                </Link>
              )}
            </div>
            <input type="password" className="input-field" placeholder="••••••••" {...register('password')} />
            {errors.password && <p className="text-xs text-[#EF4444] mt-1">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className={adminMode ? 'btn-navy w-full py-3' : 'btn-primary w-full py-3'}>
            {isSubmitting ? 'Signing in...' : adminMode ? 'Enter Admin Console' : 'Sign In'} <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {!adminMode && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-[#6B7280]">
              <div className="h-px flex-1 bg-slate-200" /> OR <div className="h-px flex-1 bg-slate-200" />
            </div>
            <button
              type="button"
              onClick={() =>
                showToast(
                  googleEnabled
                    ? 'Google Sign-In is configured via GOOGLE_CLIENT_ID. Complete OAuth button binding in production.'
                    : 'Google Sign-In requires GOOGLE_CLIENT_ID in server environment. Please use email and password.',
                  'info'
                )
              }
              className="btn-secondary w-full py-2.5 text-xs"
            >
              Continue with Google
            </button>

            <div className="mt-5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] p-3 text-xs text-[#374151]">
              <p className="font-semibold text-[#0D2B5A] inline-flex items-center gap-1">
                <Info className="w-3.5 h-3.5" /> Local Demo Student Account
              </p>
              <p className="mt-1 text-[#4B5563]">
                Email: <code>aarav.sharma@example.in</code> · Password: <code>Student@123</code>
              </p>
            </div>

            <p className="mt-5 text-center text-xs text-[#4B5563]">
              New to VidyaPath?{' '}
              <Link to="/register" className="font-bold text-[#2563EB] hover:underline">
                Create student account
              </Link>
            </p>
          </>
        )}

        {adminMode && (
          <p className="mt-5 text-center text-xs text-[#6B7280]">
            <Link to="/" className="hover:text-[#2563EB]">← Back to Public Website</Link>
          </p>
        )}
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [verifyPreview, setVerifyPreview] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setError('');
    try {
      const res = await registerUser(values);
      showToast('Account created! Welcome to VidyaPath.', 'success');
      if (res.verificationLinkPreview) {
        setVerifyPreview(res.verificationLinkPreview);
      } else {
        navigate('/student/dashboard');
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (verifyPreview) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <div className="card-surface max-w-md w-full p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-[#15803D]">
            <MailCheck className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Verify Your Email</h1>
          <p className="text-sm text-[#4B5563]">
            Your student account is active! In development mode, click the verification link below to mark your email verified:
          </p>
          <a href={verifyPreview} className="btn-primary w-full">Verify Email Now</a>
          <Link to="/student/dashboard" className="block text-xs font-semibold text-[#2563EB] hover:underline">
            Skip to Student Dashboard →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-[#FEF8EB]/60">
      <div className="w-full max-w-md card-surface p-7 sm:p-8 shadow-lg">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3"><BrandLogo dark={false} /></div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Create Student Account</h1>
          <p className="text-xs text-[#6B7280] mt-1">Shortlist colleges, compare options, and track enquiries.</p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label-field">Full Name *</label>
            <input className="input-field" placeholder="e.g. Rohan Sharma" {...register('fullName')} />
            {errors.fullName && <p className="text-xs text-[#EF4444] mt-1">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="label-field">Email Address *</label>
            <input type="email" className="input-field" placeholder="you@example.com" {...register('email')} />
            {errors.email && <p className="text-xs text-[#EF4444] mt-1">{errors.email.message}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-field">Phone</label>
              <input className="input-field" placeholder="+91 98765 43210" {...register('phone')} />
            </div>
            <div>
              <label className="label-field">Preferred Stream</label>
              <select className="input-field" {...register('preferredStream')}>
                <option value="">Select</option>
                {['Engineering', 'Management', 'Medical', 'Law', 'Design', 'Science', 'Commerce', 'Arts and Humanities'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label-field">Password (min 8 chars) *</label>
            <input type="password" className="input-field" placeholder="Create a strong password" {...register('password')} />
            {errors.password && <p className="text-xs text-[#EF4444] mt-1">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-amber w-full py-3">
            {isSubmitting ? 'Creating account...' : 'Register Free'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#4B5563]">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-[#2563EB] hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; resetLinkPreview?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
      if (res.resetLinkPreview) setPreview(res.resetLinkPreview);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="card-surface max-w-md w-full p-8">
        <h1 className="font-display text-2xl font-extrabold text-[#111827] mb-2">Forgot Password</h1>
        <p className="text-xs text-[#6B7280] mb-5">Enter your registered email to receive a password reset link.</p>
        {message && (
          <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3 text-xs text-[#15803D]">
            {message}
            {preview && (
              <a href={preview} className="mt-2 block font-bold text-[#2563EB] underline">
                Open Development Reset Link →
              </a>
            )}
          </div>
        )}
        <form onSubmit={onSubmit} className="space-y-4">
          <input required type="email" className="input-field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button disabled={loading} className="btn-primary w-full">{loading ? 'Sending...' : 'Send Reset Link'}</button>
        </form>
        <p className="mt-4 text-center text-xs"><Link to="/login" className="text-[#2563EB] hover:underline">Back to Sign In</Link></p>
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const token = params.get('token') || '';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      showToast(res.message, 'success');
      navigate('/login');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="card-surface max-w-md w-full p-8">
        <h1 className="font-display text-2xl font-extrabold text-[#111827] mb-2">Set New Password</h1>
        <form onSubmit={onSubmit} className="space-y-4 mt-4">
          <input required minLength={8} type="password" className="input-field" placeholder="New password (min 8 chars)" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button disabled={loading} className="btn-primary w-full">{loading ? 'Updating...' : 'Update Password'}</button>
        </form>
      </div>
    </div>
  );
};

export const VerifyEmailPage: React.FC = () => {
  const [params] = useSearchParams();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const token = params.get('token') || '';
    if (!token) {
      setStatus('error');
      setMsg('Missing verification token.');
      return;
    }
    apiFetch<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        setStatus('ok');
        setMsg(res.message);
        refreshUser();
      })
      .catch((err) => {
        setStatus('error');
        setMsg((err as Error).message);
      });
  }, [params, refreshUser]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="card-surface max-w-md w-full p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-extrabold text-[#111827]">
          {status === 'loading' ? 'Verifying...' : status === 'ok' ? 'Email Verified!' : 'Verification Failed'}
        </h1>
        <p className="text-sm text-[#4B5563]">{msg}</p>
        <Link to="/student/dashboard" className="btn-primary inline-flex">Go to Dashboard</Link>
      </div>
    </div>
  );
};
