import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import PasswordInput from '../components/PasswordInput';

const RegisterPage = ({ onNotify }) => {
  const { register, verifyRegisterOtp } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    city: '',
    phone: '',
  });
  const [otpStage, setOtpStage] = useState(false);
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const list = [];
    if (form.name.trim().length < 2) list.push('الاسم يجب أن يكون حرفين على الأقل');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      list.push('يرجى إدخال بريد إلكتروني صالح');
    }
    if (form.password.length < 8) list.push('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
    if (form.password !== form.confirmPassword) list.push('تأكيد كلمة المرور غير متطابق');
    return list;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const list = validate();
    if (list.length > 0) {
      setErrors(list);
      return;
    }
    setErrors([]);
    setSubmitting(true);
    try {
      const data = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        city: form.city,
        phone: form.phone,
      });
      if (data.requiresEmailOtp) {
        setOtpStage(true);
        onNotify(data.message, 'success');
      } else {
        onNotify(data.message, 'success');
        navigate('/');
      }
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [err.message]);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      setErrors(['يرجى إدخال رمز OTP المرسل إلى بريدك الإلكتروني']);
      return;
    }
    setErrors([]);
    setSubmitting(true);
    try {
      const data = await verifyRegisterOtp({
        email: form.email,
        otp: otp.trim(),
      });
      onNotify(data.message, 'success');
      navigate('/');
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [err.message]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('registerTitle')}</h1>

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
        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <input
            type="text"
            placeholder={t('fullNamePlaceholder')}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            type="email"
            placeholder={t('emailPlaceholder')}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            type="text"
            placeholder={t('optionalCityPlaceholder')}
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            type="text"
            placeholder={t('optionalPhonePlaceholder')}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <PasswordInput
            placeholder={t('passwordMinPlaceholder')}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <PasswordInput
            placeholder={t('confirmPasswordPlaceholder')}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? t('registeringBtn') : t('registerBtn')}
          </button>
        </form>
      ) : (
        <form onSubmit={handleOtpSubmit} className="mt-5 space-y-4">
          <p className="rounded-xl bg-indigo-50 p-3 text-xs font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
            تم إرسال رمز التحقق (OTP) إلى بريدك الإلكتروني لتأكيد صحته: {form.email}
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

      <p className="mt-4 text-center text-xs text-slate-600 dark:text-slate-300">
        {t('alreadyHaveAccount')}{' '}
        <Link to="/login" className="font-bold text-indigo-600 hover:underline dark:text-indigo-400">
          {t('login')}
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;
