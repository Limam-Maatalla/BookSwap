import React from 'react';
import { Link } from 'react-router-dom';
import { usePreferences } from '../context/PreferencesContext';
import {
  BookLogoIcon,
  GitHubIcon,
  GlobeIcon,
  LinkedInIcon,
  MailIcon,
  MoonIcon,
  SunIcon,
  XSocialIcon,
} from './Icons';

const Footer = () => {
  const { t, darkMode, toggleLanguage, toggleTheme } = usePreferences();
  const currentYear = new Date().getFullYear();

  const socialLinks = [
    {
      name: 'GitHub',
      href: 'https://github.com/Limam-Maatalla',
      icon: <GitHubIcon className="h-4 w-4" />,
    },
    {
      name: 'LinkedIn',
      href: 'https://www.linkedin.com/in/limam-maatalla-100262321?utm_source=share&utm_campaign=share_via&utm_content=profil&utm_medium=android_app',
      icon: <LinkedInIcon className="h-4 w-4" />,
    },
    {
      name: 'X',
      href: 'https://x.com/LimamMaatalla',
      icon: <XSocialIcon className="h-4 w-4" />,
    },
    {
      name: 'Email',
      href: 'limammaatalla526@gmail.com',
      icon: <MailIcon className="h-4 w-4" />,
    },
  ];

  return (
    <footer className="mt-12 border-t border-slate-200 bg-white text-slate-700 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          {/* نبذة عن المنصة */}
          <div className="space-y-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xl font-bold text-indigo-700 dark:text-indigo-400"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white dark:bg-indigo-500"><BookLogoIcon className="h-4 w-4" /></span>
              <span>{t('brandName')}</span>
            </Link>
            <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
              {t('footerTagline')}
            </p>
          </div>

          {/* روابط سريعة */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('footerQuickLinks')}
            </h3>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link
                  to="/"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {t('navBooks')}
                </Link>
              </li>
              <li>
                <Link
                  to="/policy"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {t('navPolicy')}
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {t('login')}
                </Link>
              </li>
            </ul>
          </div>

          {/* حسابات التواصل وأيقونات اللغة والوضع */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('footerSupport')}
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              {socialLinks.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target={item.href.startsWith('http') ? '_blank' : undefined}
                  rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  title={item.name}
                  aria-label={item.name}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-700 transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-400 dark:hover:text-indigo-400"
                >
                  {item.icon}
                </a>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleLanguage}
                title={t('langSwitch')}
                aria-label={t('langSwitch')}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <GlobeIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                title={darkMode ? t('lightModeLabel') : t('darkModeLabel')}
                aria-label={darkMode ? t('lightModeLabel') : t('darkModeLabel')}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
              >
                {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <p>
            © {currentYear} {t('brandName')}. {t('footerRights')}
          </p>
          <p>{t('footerMadeWith')}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
