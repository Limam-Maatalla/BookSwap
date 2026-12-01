import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import PasswordInput from '../components/PasswordInput';

const LoginPage = ({ onNotify, adminOnly = false }) => {
  const { login, verifyFirstLoginOtp, registerAdmin } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register' (adminOnly only)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminSecret, setAdminSecret] = useState('');
  const [otp, setOtp] = useState('');
  const [otpStage, setOtpStage] = useState(false);
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const list = [];
    if (!email.includes('@')) list.push('يرجى إدخال بريد إلكتروني صحيح');
    if (password.length < 1) list.push('كلمة المرور مطلوبة');
    if (list.length > 0) {
      setErrors(list);
      return;
    }

    setErrors([]);
    setSubmitting(true);
    try {
      const data = await login({ email, password, requireAdmin: adminOnly });
      if (data.requiresFirstLoginOtp) {
        setOtpStage(true);
        onNotify(data.message, 'success');
      } else {
        onNotify(data.message, 'success');
        navigate(adminOnly ? '/admin' : '/');
      }
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [err.message]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminRegisterSubmit = async (e) => {
    e.preventDefault();
    const list = [];
    if (name.trim().length < 2) list.push('اسم المدير يجب أن يكون حرفين على الأقل');
    if (!email.includes('@')) list.push('يرجى إدخال بريد إلكتروني صحيح');
    if (password.length < 8) list.push('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
    if (!adminSecret.trim()) list.push('مفتاح صلاحية المدير مطلوب');
    if (list.length > 0) {
      setErrors(list);
      return;
    }

    setErrors([]);
    setSubmitting(true);
    try {
      const data = await registerAdmin({
        name: name.trim(),
        email: email.trim(),
        password,
        adminSecret: adminSecret.trim(),
      });
      onNotify(data.message, 'success');
      navigate('/admin');
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [err.message]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      setErrors(['يرجى إدخال رمز OTP المرسل إلى بريدك']);
      return;
    }
    setErrors([]);
    setSubmitting(true);
    try {
      const data = await verifyFirstLoginOtp({ email, otp: otp.trim() });
      onNotify(data.message, 'success');
      navigate(adminOnly ? '/admin' : '/');
    } catch (err) {
      setErrors([err.message]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        {adminOnly
          ? mode === 'register'
            ? 'تسجيل حساب مدير جديد'
            : t('adminLoginTitle')
          : t('loginTitle')}
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {adminOnly
          ? mode === 'register'
            ? 'متاح حصراً لمن يملك مفتاح صلاحية المدير المعتمد.'
            : t('adminLoginDesc')
          : t('loginDesc')}
      </p>

      {adminOnly && !otpStage && (
        <div className="mt-4 flex gap-2 rounded-xl bg-slate-100 p-1 text-xs font-bold dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrors([]);
            }}
            className={`flex-1 rounded-lg py-2 transition ${
              mode === 'login'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {t('loginBtn')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrors([]);
            }}
            className={`flex-1 rounded-lg py-2 transition ${
              mode === 'register'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            تسجيل مدير
          </button>
        </div>
      )}

      {errors.length > 0 && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          <ul className="list-inside list-disc">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {!otpStage ? (
        adminOnly && mode === 'register' ? (
          <form onSubmit={handleAdminRegisterSubmit} className="mt-5 space-y-4">
            <input
              type="text"
              placeholder={t('fullNamePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="email"
              placeholder={t('emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <PasswordInput
              placeholder={t('passwordMinPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <PasswordInput
              placeholder="مفتاح صلاحية المدير (Admin Key)"
              value={adminSecret}
              onChange={(e) => setAdminSecret(e.target.value)}
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? t('registeringBtn') : 'تسجيل حساب المدير'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
            <input
              type="email"
              placeholder={t('emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <PasswordInput
              placeholder={t('passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? t('verifyingBtn') : t('loginBtn')}
            </button>
          </form>
        )
      ) : (
        <form onSubmit={handleOtpSubmit} className="mt-5 space-y-4">
          <p className="rounded-xl bg-indigo-50 p-3 text-xs font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
            {t('otpSentNotice')} {email}
          </p>
          <input
            type="text"
            placeholder={t('otpPlaceholder')}
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-base tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting ? t('confirmingBtn') : t('confirmOtpBtn')}
          </button>
        </form>
      )}

      <div className="mt-5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
        <Link to="/forgot-password" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
          {t('forgotPasswordLink')}
        </Link>
        {!adminOnly && (
          <Link to="/register" className="font-semibold text-slate-700 hover:underline dark:text-slate-200">
            {t('createNewAccountLink')}
          </Link>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
