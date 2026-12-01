import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

const AddBookForm = ({ onBookCreated, onNotify }) => {
  const { isAuthenticated } = useAuth();
  const { t } = usePreferences();
  const [form, setForm] = useState({
    title: '',
    author: '',
    city: '',
    phone: '',
    description: '',
    image: '',
  });
  const [fileName, setFileName] = useState('');
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-800/70 dark:bg-amber-950/40">
        <h3 className="text-lg font-bold text-amber-900 dark:text-amber-200">{t('addBookAuthNoticeTitle')}</h3>
        <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
          {t('addBookAuthNoticeDesc')}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Link
            to="/login"
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
          >
            {t('login')}
          </Link>
          <Link
            to="/register"
            className="rounded-xl border border-indigo-600 px-5 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-400 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
          >
            {t('createAccount')}
          </Link>
        </div>
      </div>
    );
  }

  const validateClient = () => {
    const list = [];
    if (form.title.trim().length < 2) list.push('عنوان الكتاب يجب أن يكون حرفين على الأقل');
    if (form.author.trim().length < 2) list.push('اسم المؤلف يجب أن يكون حرفين على الأقل');
    if (form.city.trim().length < 2) list.push('المدينة يجب أن تكون حرفين على الأقل');
    if (!/^[+]?[0-9\s\-()]{8,20}$/.test(form.phone.trim())) {
      list.push('رقم الهاتف غير صالح');
    }
    if (form.description.trim().length < 10) {
      list.push('وصف الكتاب يجب أن يكون 10 أحرف على الأقل');
    }
    return list;
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrors(['حجم الصورة يجب ألا يتجاوز 4 ميجابايت']);
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, image: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateClient();
    if (clientErrors.length > 0) {
      setErrors(clientErrors);
      return;
    }
    setErrors([]);
    setSubmitting(true);
    try {
      const res = await axiosClient.post('/books', form);
      setForm({ title: '', author: '', city: '', phone: '', description: '', image: '' });
      setFileName('');
      onNotify(res.data.message, 'success');
      if (onBookCreated) onBookCreated();
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [err.message]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">{t('addBookTitle')}</h2>

      {errors.length > 0 && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
          <ul className="list-inside list-disc space-y-1">
            {errors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
        <input
          type="text"
          placeholder={t('bookTitlePlaceholder')}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <input
          type="text"
          placeholder={t('bookAuthorPlaceholder')}
          value={form.author}
          onChange={(e) => setForm({ ...form, author: e.target.value })}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <input
          type="text"
          placeholder={t('bookCityPlaceholder')}
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <input
          type="text"
          placeholder={t('bookPhonePlaceholder')}
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t('bookImageLabel')} {fileName ? `— ${fileName}` : ''}
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />
        </div>
        <textarea
          rows="3"
          placeholder={t('bookDescPlaceholder')}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white md:col-span-2"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60 md:col-span-2"
        >
          {submitting ? t('submittingBtn') : t('submitBookBtn')}
        </button>
      </form>
    </section>
  );
};

export default AddBookForm;
