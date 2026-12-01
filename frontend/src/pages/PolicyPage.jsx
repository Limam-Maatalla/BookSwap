import React from 'react';
import { Link } from 'react-router-dom';
import { usePreferences } from '../context/PreferencesContext';

const PolicyPage = () => {
  const { t } = usePreferences();

  return (
    <div className="mx-auto max-w-3xl space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('policyTitle')}</h1>

      <section className="space-y-2 text-sm leading-7 text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-indigo-700 dark:text-indigo-400">{t('policySec1Title')}</h2>
        <p>{t('policySec1Body')}</p>
      </section>

      <section className="space-y-2 text-sm leading-7 text-slate-700 dark:text-slate-300">
        <h2 className="text-lg font-bold text-indigo-700 dark:text-indigo-400">{t('policySec2Title')}</h2>
        <p>{t('policySec2Body')}</p>
      </section>

      <Link
        to="/"
        className="inline-block rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
      >
        {t('backHomeBtn')}
      </Link>
    </div>
  );
};

export default PolicyPage;
