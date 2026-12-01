import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

const SwapInboxPage = ({ onNotify, onInboxCountChange }) => {
  const { isAuthenticated } = useAuth();
  const { t, lang } = usePreferences();
  const [tab, setTab] = useState('incoming');
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchInbox = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosClient.get('/books/swap-inbox');
      setIncoming(res.data.incoming || []);
      setOutgoing(res.data.outgoing || []);
      if (onInboxCountChange) {
        onInboxCountChange(res.data.pendingIncomingCount || 0);
      }
    } catch (err) {
      onNotify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, onNotify, onInboxCountChange]);

  useEffect(() => {
    fetchInbox();
  }, [fetchInbox]);

  const handleRespond = async (bookId, requestId, decision) => {
    try {
      const res = await axiosClient.patch(`/books/${bookId}/swap-requests/${requestId}`, {
        decision,
      });
      onNotify(res.data.message, 'success');
      fetchInbox();
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          يجب تسجيل الدخول لعرض رسائل التبديل الخاصة بحسابك.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
        >
          {t('login')}
        </Link>
      </div>
    );
  }

  const items = tab === 'incoming' ? incoming : outgoing;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('inboxTitle')}</h1>
        <div className="flex gap-2 rounded-xl bg-slate-200/70 p-1 text-xs font-bold dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('incoming')}
            className={`rounded-lg px-3 py-1.5 ${
              tab === 'incoming'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            {t('inboxIncomingTab')} ({incoming.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('outgoing')}
            className={`rounded-lg px-3 py-1.5 ${
              tab === 'outgoing'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            {t('inboxOutgoingTab')} ({outgoing.length})
          </button>
        </div>
      </div>

      {loading ? (
        <p className="py-8 text-center text-slate-500 dark:text-slate-400">جاري التحميل...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
          {t('inboxEmpty')}
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.requestId}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
            >
              <div className="flex items-start gap-3">
                {item.offeredBookImage && (
                  <img
                    src={item.offeredBookImage}
                    alt={item.offeredBookTitle}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                  />
                )}
                <div className="space-y-1 text-sm">
                  <p className="font-bold text-slate-900 dark:text-white">
                    كتابك: <span className="text-indigo-600 dark:text-indigo-400">{item.bookTitle}</span>
                  </p>
                  {tab === 'incoming' ? (
                    <p className="text-slate-700 dark:text-slate-300">
                      المرسل: <strong>{item.requesterName}</strong> — الكتاب المقابل:{' '}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {item.offeredBookTitle}
                      </strong>
                    </p>
                  ) : (
                    <p className="text-slate-700 dark:text-slate-300">
                      صاحب الكتاب: <strong>{item.ownerName}</strong> — كتابك المقابل:{' '}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {item.offeredBookTitle}
                      </strong>
                    </p>
                  )}
                  {item.contactHandle && (
                    <p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                      {item.contactMethod === 'telegram' ? 'Telegram' : 'WhatsApp'}:{' '}
                      {item.contactHandle}
                    </p>
                  )}
                  {item.message && (
                    <p className="text-xs italic text-slate-600 dark:text-slate-400">
                      "{item.message}"
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    {new Date(item.createdAt).toLocaleString(lang === 'ar' ? 'ar' : 'en')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {tab === 'incoming' && item.status === 'pending' && !item.isBookSwapped ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleRespond(item.bookId, item.requestId, 'accept')}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      {t('approveSwapBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespond(item.bookId, item.requestId, 'reject')}
                      className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      {t('rejectSwapBtn')}
                    </button>
                  </>
                ) : (
                  <span
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                      item.status === 'accepted'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : item.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {item.status === 'accepted'
                      ? t('swappedBadge')
                      : item.status === 'rejected'
                        ? t('statusRejected')
                        : 'بانتظار الموافقة'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SwapInboxPage;
