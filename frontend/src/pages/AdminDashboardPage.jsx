import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

const AdminDashboardPage = ({ onNotify, onUnreadChange }) => {
  const { isAuthenticated, isAdmin } = useAuth();
  const { t, lang } = usePreferences();
  const [stats, setStats] = useState({
    usersCount: 0,
    booksCount: 0,
    pendingBooksCount: 0,
    pendingActivitiesCount: 0,
    unreadNotifications: 0,
  });
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/overview');
      setStats(res.data.stats || {});
      setActivities(res.data.activities || []);
      setUsers(res.data.users || []);
      setBooks(res.data.books || []);
      if (onUnreadChange) {
        onUnreadChange(res.data.stats?.unreadNotifications || 0);
      }
    } catch (err) {
      onNotify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdmin, onNotify, onUnreadChange]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleMarkAllRead = async () => {
    try {
      await axiosClient.patch('/admin/notifications/read');
      onNotify('تم تحديد جميع الإشعارات كمقروءة', 'success');
      loadOverview();
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  const handleReview = async (activityId, decision) => {
    try {
      const res = await axiosClient.patch(`/admin/activities/${activityId}/review`, { decision });
      onNotify(res.data.message, 'success');
      loadOverview();
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  const handleToggleSuspend = async (userId, currentSuspended) => {
    try {
      const res = await axiosClient.patch(`/admin/users/${userId}/suspend`, {
        suspend: !currentSuspended,
        reason: !currentSuspended ? 'تعليق الحساب من قِبل مدير المنصة' : '',
      });
      onNotify(res.data.message, 'success');
      loadOverview();
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  const handleRejectSwap = async (bookId, requestId = null) => {
    try {
      const url = requestId
        ? `/admin/books/${bookId}/swap-requests/${requestId}/reject`
        : `/admin/books/${bookId}/reject-swap`;
      const res = await axiosClient.patch(url);
      onNotify(res.data.message, 'success');
      loadOverview();
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t('adminRequiredTitle')}</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t('adminRequiredDesc')}</p>
        <Link
          to="/admin/login"
          className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
        >
          {t('goAdminLoginBtn')}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('adminDashTitle')}</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadOverview}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t('refreshNowBtn')}
          </button>
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            {t('markAllReadBtn')}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('statUsers')}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{stats.usersCount}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('statBooks')}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{stats.booksCount}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('statPendingBooks')}</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.pendingBooksCount}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('statPendingActivities')}</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {stats.pendingActivitiesCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('statUnreadNotifs')}</p>
          <p className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">{stats.unreadNotifications}</p>
        </div>
      </div>

      {/* User account suspension section */}
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
          إدارة حسابات المستخدمين وتعليق الحسابات
        </h2>
        {users.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">لا يوجد مستخدمون مسجلون حالياً.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <div key={u._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {u.name}{' '}
                    <span
                      className={`mx-2 rounded-full px-2.5 py-0.5 text-xs ${
                        u.isSuspended
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      }`}
                    >
                      {u.isSuspended ? 'حساب معلق' : 'نشط'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSuspend(u._id, u.isSuspended)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold text-white ${
                    u.isSuspended
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {u.isSuspended ? 'إلغاء تعليق الحساب' : 'تعليق الحساب'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Swap rejection management by Admin */}
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
          إدارة ورفض عمليات التبادل
        </h2>
        {books.filter((b) => b.isSwapped || (b.swapRequests || []).some((r) => r.status === 'pending')).length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد عمليات تبديل نشطة أو مكتملة حالياً.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {books
              .filter((b) => b.isSwapped || (b.swapRequests || []).some((r) => r.status === 'pending'))
              .map((b) => (
                <div key={b._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      الكتاب: {b.title}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        (الناشر: {b.owner?.name || '—'})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {b.isSwapped
                        ? `تم التبديل مع: ${b.swapRequesterName} بكتاب "${b.offeredBookTitle}"`
                        : `طلبات تبديل قيد الانتظار (${(b.swapRequests || []).filter((r) => r.status === 'pending').length})`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRejectSwap(b._id)}
                    className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    رفض التبادل
                  </button>
                </div>
              ))}
          </div>
        )}
      </section>

      {/* Activity logs */}
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">{t('activitiesHeading')}</h2>
        {loading ? (
          <p className="py-6 text-center text-slate-500 dark:text-slate-400">{t('loadingActivities')}</p>
        ) : activities.length === 0 ? (
          <p className="py-6 text-center text-slate-500 dark:text-slate-400">لا توجد نشاطات مسجلة بعد.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activities.map((act) => (
              <div key={act._id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {act.actionType}
                    </span>
                    {!act.isReadByAdmin && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        جديد
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      {new Date(act.createdAt).toLocaleString(lang === 'ar' ? 'ar' : 'en')}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{act.summary}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    بواسطة: {act.actorName} ({act.actorEmail})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {act.requiresApproval && act.approvalStatus === 'pending' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReview(act._id, 'approve')}
                        className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        {t('approvePublishBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(act._id, 'reject')}
                        className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        {t('rejectBtn')}
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        act.approvalStatus === 'approved'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : act.approvalStatus === 'rejected'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {act.approvalStatus === 'approved'
                        ? t('statusApproved')
                        : act.approvalStatus === 'rejected'
                          ? t('statusRejected')
                          : t('statusLogged')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminDashboardPage;
