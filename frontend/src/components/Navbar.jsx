import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { BookLogoIcon, GlobeIcon, MoonIcon, SunIcon } from './Icons';

const Navbar = ({ unreadCount = 0, swapInboxCount = 0 }) => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { darkMode, toggleLanguage, toggleTheme, t } = usePreferences();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 text-xl font-bold text-indigo-700 dark:text-indigo-400">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm dark:bg-indigo-500">
            <BookLogoIcon className="h-5 w-5" />
          </span>
          <span>{t('brandName')}</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Link
            to="/"
            className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t('navBooks')}
          </Link>
          <Link
            to="/policy"
            className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t('navPolicy')}
          </Link>
          {isAuthenticated && (
            <Link
              to="/swap-inbox"
              className="relative rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('navSwapInbox')}
              {swapInboxCount > 0 && (
                <span className="mx-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-xs text-white">
                  {swapInboxCount}
                </span>
              )}
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin/login"
              className="rounded-lg border border-indigo-200 px-3 py-2 text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
            >
              {t('navAdminLogin')}
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className="relative rounded-lg bg-indigo-600 px-3 py-2 text-white hover:bg-indigo-700"
            >
              {t('navAdminDash')}
              {unreadCount > 0 && (
                <span className="mx-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-xs text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          )}
        </nav>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          {/* أيقونة تبديل اللغة (العربية / الإنجليزية) */}
          <button
            type="button"
            onClick={toggleLanguage}
            title={t('langSwitch')}
            aria-label={t('langSwitch')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <GlobeIcon className="h-4 w-4" />
          </button>

          {/* أيقونة تبديل الوضع النهاري والليلي */}
          <button
            type="button"
            onClick={toggleTheme}
            title={darkMode ? t('lightModeLabel') : t('darkModeLabel')}
            aria-label={darkMode ? t('lightModeLabel') : t('darkModeLabel')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          >
            {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>

          {isAuthenticated ? (
            <>
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {t('welcomeUser')} {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
              >
                {t('logout')}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t('login')}
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700"
              >
                {t('register')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
