import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { usePreferences } from '../context/PreferencesContext';
import PasswordInput from '../components/PasswordInput';

const ForgotPasswordPage = ({ onNotify }) => {
  const navigate = useNavigate();
  const { t } = usePreferences();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axiosClient.post('/auth/forgot-password', { email });
      onNotify(res.data.message, 'success');
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axiosClient.post('/auth/verify-reset-otp', { email, otp });
      onNotify(res.data.message, 'success');
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await axiosClient.post('/auth/reset-password', {
        email,
        otp,
        newPassword,
      });
      onNotify(res.data.message, 'success');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('forgotTitle')}</h1>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('forgotStep1Desc')}</p>
          <input
            type="email"
            required
            placeholder={t('emailPlaceholder')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            {loading ? t('sendingBtn') : t('sendOtpBtn')}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t('forgotStep2Desc')} {email}
          </p>
          <input
            type="text"
            required
            placeholder={t('otpPlaceholder')}
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-base tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            {loading ? t('verifyingBtn') : t('verifyCodeBtn')}
          </button>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('forgotStep3Desc')}</p>
          <PasswordInput
            required
            placeholder={t('newPasswordPlaceholder')}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            {loading ? t('savingBtn') : t('saveNewPasswordBtn')}
          </button>
        </form>
      )}
    </div>
  );
};

export default ForgotPasswordPage;
