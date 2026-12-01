import React, { useState } from 'react';
import { usePreferences } from '../context/PreferencesContext';

const formatWhatsAppUrl = (phone, bookTitle) => {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  const text = encodeURIComponent(`مرحباً، أود تبديل كتابك "${bookTitle}" عبر منصة بادل كتابك.`);
  return `https://wa.me/${digits}?text=${text}`;
};

const formatTelegramUrl = (phoneOrUser, bookTitle) => {
  const clean = String(phoneOrUser || '').trim();
  if (!clean) return '';
  const text = encodeURIComponent(`مرحباً، أود تبديل كتابك "${bookTitle}" عبر منصة بادل كتابك.`);
  if (clean.startsWith('@')) {
    return `https://t.me/${clean.slice(1)}`;
  }
  const digits = clean.replace(/[^0-9+]/g, '');
  if (!digits) return '';
  return `https://t.me/${digits.startsWith('+') ? digits : `+${digits}`}?text=${text}`;
};

const BookCard = ({ book, currentUser, onExchange, onRespondSwap, onUpdate, onDelete }) => {
  const { t } = usePreferences();
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [offeredBookTitle, setOfferedBookTitle] = useState('');
  const [offeredBookImage, setOfferedBookImage] = useState('');
  const [offeredImageName, setOfferedImageName] = useState('');
  const [contactMethod, setContactMethod] = useState('whatsapp');
  const [contactHandle, setContactHandle] = useState(currentUser?.phone || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(book.title || '');
  const [editAuthor, setEditAuthor] = useState(book.author || '');
  const [editCity, setEditCity] = useState(book.city || '');
  const [editPhone, setEditPhone] = useState(book.phone || '');
  const [editDescription, setEditDescription] = useState(book.description || '');
  const [editImage, setEditImage] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const currentUserId = String(currentUser?.id || currentUser?._id || '');
  const ownerId = String(book.owner?._id || book.owner || '');
  const isOwner = Boolean(currentUserId && ownerId && currentUserId === ownerId);
  const privateRequests = Array.isArray(book.swapRequests) ? book.swapRequests : [];
  const ownerPhone = book.phone || book.owner?.phone || '';
  const waUrl = formatWhatsAppUrl(ownerPhone, book.title);
  const tgUrl = formatTelegramUrl(ownerPhone, book.title);

  const handleOpenEdit = () => {
    setEditTitle(book.title || '');
    setEditAuthor(book.author || '');
    setEditCity(book.city || '');
    setEditPhone(book.phone || '');
    setEditDescription(book.description || '');
    setEditImage('');
    setEditError('');
    setEditOpen(true);
  };

  const handleEditImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setEditError('حجم الصورة يجب ألا يتجاوز 4 ميجابايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEditImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (editTitle.trim().length < 2 || editAuthor.trim().length < 2 || editCity.trim().length < 2) {
      setEditError('يرجى إدخال عنوان الكتاب والمؤلف والمدينة بشكل صحيح');
      return;
    }
    if (editDescription.trim().length < 10) {
      setEditError('وصف الكتاب يجب أن يكون 10 أحرف على الأقل');
      return;
    }
    setEditError('');
    setEditSubmitting(true);
    try {
      await onUpdate(book._id, {
        title: editTitle.trim(),
        author: editAuthor.trim(),
        city: editCity.trim(),
        phone: editPhone.trim(),
        description: editDescription.trim(),
        ...(editImage ? { image: editImage } : {}),
      });
      setEditOpen(false);
    } catch (err) {
      setEditError(err?.message || 'تعذر تعديل الكتاب');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleOpenGateway = () => {
    setLocalError('');
    setGatewayOpen(true);
  };

  const handleOfferedImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setLocalError('حجم صورة الكتاب المقابل يجب ألا يتجاوز 4 ميجابايت');
      return;
    }
    setLocalError('');
    setOfferedImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setOfferedBookImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSwapSubmit = async (e) => {
    e.preventDefault();
    if (offeredBookTitle.trim().length < 2) {
      setLocalError('يرجى إدخال اسم الكتاب الذي تريد التبديل به');
      return;
    }
    if (!offeredBookImage) {
      setLocalError('يرجى إرفاق صورة للكتاب الذي تريد التبديل به لإثبات توفره لديك');
      return;
    }
    setLocalError('');
    setSubmitting(true);
    try {
      await onExchange(book._id, {
        offeredBookTitle: offeredBookTitle.trim(),
        offeredBookImage,
        contactMethod,
        contactHandle: contactHandle.trim(),
        message: message.trim(),
      });
      setGatewayOpen(false);
      setOfferedBookTitle('');
      setOfferedBookImage('');
      setOfferedImageName('');
      setMessage('');
    } catch (err) {
      setLocalError(err?.message || 'تعذر إرسال رسالة التبديل');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 dark:ring-slate-800">
      <div>
        <div className="h-44 w-full bg-slate-100 dark:bg-slate-800">
          {book.image ? (
            <img src={book.image} alt={book.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-4xl text-slate-400">
              📖
            </div>
          )}
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{book.title}</h3>
            {book.approvalStatus === 'pending' && !book.isPublished ? (
              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                بانتظار إذن النشر
              </span>
            ) : book.approvalStatus === 'rejected' && !book.isPublished ? (
              <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                {t('statusRejected')}
              </span>
            ) : (
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  book.isSwapped
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                }`}
              >
                {book.isSwapped ? t('swappedBadge') : t('availableBadge')}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {t('authorLabel')} {book.author}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {t('cityLabel')} {book.city}
          </p>
          {book.owner?.name && (
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {t('bookOwnerLabel')} <span className="font-semibold">{book.owner.name}</span>
            </p>
          )}
          <p className="mt-2 line-clamp-3 text-sm text-slate-700 dark:text-slate-300">{book.description}</p>

          {/* Public completed swap details shown ONLY after both clients agree & owner clicks "موافق" */}
          {book.isSwapped && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-slate-800 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-slate-200">
              <p className="font-bold text-amber-900 dark:text-amber-300">{t('completedSwapTitle')}</p>
              <div className="mt-2 flex items-center gap-3">
                {book.offeredBookImage ? (
                  <img
                    src={book.offeredBookImage}
                    alt={book.offeredBookTitle}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-amber-300 dark:ring-amber-700"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-xl dark:bg-amber-900/50">
                    📚
                  </div>
                )}
                <div className="space-y-0.5">
                  <p>
                    {t('originalOwnerLabel')}{' '}
                    <span className="font-semibold">{book.owner?.name || '—'}</span>
                  </p>
                  <p>
                    {t('swappedWithClientLabel')}{' '}
                    <span className="font-semibold">{book.swapRequesterName || '—'}</span>
                  </p>
                  <p>
                    {t('swappedWithBookLabel')}{' '}
                    <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                      {book.offeredBookTitle || '—'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Private pending requests visible ONLY to the book owner */}
          {!book.isSwapped && isOwner && privateRequests.length > 0 && (
            <div className="mt-3 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/80 p-3 text-xs dark:border-indigo-800 dark:bg-indigo-950/40">
              <p className="font-bold text-indigo-900 dark:text-indigo-200">
                {t('privateRequestsTitle')}
              </p>
              {privateRequests.map((reqItem) => {
                const reqWa = formatWhatsAppUrl(reqItem.contactHandle || reqItem.requesterPhone, book.title);
                const reqTg = formatTelegramUrl(reqItem.contactHandle || reqItem.requesterPhone, book.title);
                return (
                  <div
                    key={reqItem._id}
                    className="space-y-2 rounded-lg bg-white p-2.5 shadow-xs ring-1 ring-indigo-100 dark:bg-slate-900 dark:ring-indigo-900"
                  >
                    <div className="flex items-start gap-2.5">
                      {reqItem.offeredBookImage && (
                        <img
                          src={reqItem.offeredBookImage}
                          alt={reqItem.offeredBookTitle}
                          className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5 text-slate-700 dark:text-slate-300">
                        <p>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {reqItem.requesterName}
                          </span>{' '}
                          يريد التبديل بكتاب:{' '}
                          <span className="font-bold text-indigo-600 dark:text-indigo-400">
                            {reqItem.offeredBookTitle}
                          </span>
                        </p>
                        {reqItem.contactHandle && (
                          <p dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-400">
                            {reqItem.contactMethod === 'telegram' ? 'Telegram:' : 'WhatsApp:'}{' '}
                            {reqItem.contactHandle}
                          </p>
                        )}
                        {reqItem.message && (
                          <p className="text-[11px] italic text-slate-600 dark:text-slate-400">
                            "{reqItem.message}"
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {reqItem.contactMethod === 'telegram' && reqTg && (
                        <a
                          href={reqTg}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-700"
                        >
                          Telegram
                        </a>
                      )}
                      {reqWa && (
                        <a
                          href={reqWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-green-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-green-700"
                        >
                          WhatsApp
                        </a>
                      )}
                      {onRespondSwap && (
                        <>
                          <button
                            type="button"
                            onClick={() => onRespondSwap(book._id, reqItem._id, 'accept')}
                            className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            {t('approveSwapBtn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRespondSwap(book._id, reqItem._id, 'reject')}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                          >
                            {t('rejectSwapBtn')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Private badge visible ONLY to the requester who sent the request */}
          {!book.isSwapped && !isOwner && privateRequests.length > 0 && (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
              {t('pendingYourRequestBadge')} ({privateRequests[0].offeredBookTitle})
            </div>
          )}

          {/* Inline Edit Form visible ONLY to the book owner */}
          {editOpen && isOwner && (
            <form
              onSubmit={handleEditSubmit}
              className="mt-3 space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs dark:border-indigo-800 dark:bg-indigo-950/30"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-900 dark:text-indigo-200">
                  {t('editBtn')} — {book.title}
                </span>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                >
                  ✕
                </button>
              </div>
              {editError && (
                <p className="rounded-lg bg-rose-100 px-2.5 py-1.5 font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                  {editError}
                </p>
              )}
              <input
                type="text"
                placeholder={t('bookTitlePlaceholder')}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                placeholder={t('bookAuthorPlaceholder')}
                value={editAuthor}
                onChange={(e) => setEditAuthor(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder={t('bookCityPlaceholder')}
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="text"
                  placeholder={t('bookPhonePlaceholder')}
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <textarea
                rows={2}
                placeholder={t('bookDescPlaceholder')}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="file"
                accept="image/*"
                onChange={handleEditImageChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {editSubmitting ? t('savingBtn') : t('saveEditBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {t('cancelBtn')}
                </button>
              </div>
            </form>
          )}

          {/* Contact & Swap Portal for non-owners */}
          {gatewayOpen && !isOwner && (
            <form
              onSubmit={handleSwapSubmit}
              className="mt-3 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-800/70 dark:bg-emerald-950/30"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-900 dark:text-emerald-200">
                  {t('swapGatewayTitle')}
                </span>
                <button
                  type="button"
                  onClick={() => setGatewayOpen(false)}
                  className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] leading-5 text-slate-700 dark:text-slate-300">
                {t('swapGatewayDesc')}
              </p>

              {/* Direct WhatsApp / Telegram Contact Window */}
              <div className="space-y-2 rounded-lg bg-white/95 p-2.5 text-[11px] text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900/95 dark:text-slate-300 dark:ring-slate-700">
                <p>
                  {t('bookOwnerLabel')} <strong>{book.owner?.name || '—'}</strong>
                </p>
                <p>
                  {t('ownerPhoneLabel')} <strong dir="ltr">{ownerPhone || '—'}</strong>
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-green-600 px-2.5 py-1.5 font-bold text-white hover:bg-green-700"
                    >
                      {t('openWhatsappBtn')}
                    </a>
                  )}
                  {tgUrl && (
                    <a
                      href={tgUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 font-bold text-white hover:bg-sky-700"
                    >
                      {t('openTelegramBtn')}
                    </a>
                  )}
                </div>
              </div>

              {localError && (
                <p className="rounded-lg bg-rose-100 px-2.5 py-1.5 font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                  {localError}
                </p>
              )}

              <input
                type="text"
                placeholder={t('offeredBookPlaceholder')}
                value={offeredBookTitle}
                onChange={(e) => setOfferedBookTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {t('offeredBookImageLabel')} {offeredImageName ? `(${offeredImageName})` : ''}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleOfferedImageChange}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                />
                {offeredBookImage && (
                  <img
                    src={offeredBookImage}
                    alt="Preview"
                    className="mt-1.5 h-16 w-16 rounded-lg object-cover ring-1 ring-emerald-400"
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {t('chooseContactMethodLabel')}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setContactMethod('whatsapp')}
                    className={`flex-1 rounded-lg py-1.5 font-bold ${
                      contactMethod === 'whatsapp'
                        ? 'bg-green-600 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                    }`}
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setContactMethod('telegram')}
                    className={`flex-1 rounded-lg py-1.5 font-bold ${
                      contactMethod === 'telegram'
                        ? 'bg-sky-600 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                    }`}
                  >
                    Telegram
                  </button>
                </div>
              </div>

              <input
                type="text"
                placeholder={t('contactHandlePlaceholder')}
                value={contactHandle}
                onChange={(e) => setContactHandle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <input
                type="text"
                placeholder={t('swapNotePlaceholder')}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? t('sendingBtn') : t('confirmSwapRequestBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => setGatewayOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {t('cancelBtn')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
        {!book.isSwapped && book.isPublished && book.approvalStatus === 'approved' && !isOwner && (
          <button
            type="button"
            onClick={handleOpenGateway}
            className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            {t('requestSwapBtn')}
          </button>
        )}
        {isOwner && (
          <button
            type="button"
            onClick={handleOpenEdit}
            className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
          >
            {t('editBtn')}
          </button>
        )}
        {isOwner && !confirmDeleteOpen && (
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
          >
            {t('deleteBtn')}
          </button>
        )}
        {isOwner && confirmDeleteOpen && (
          <div className="w-full space-y-2 rounded-xl bg-rose-50 p-2.5 text-xs ring-1 ring-rose-200 dark:bg-rose-950/40 dark:ring-rose-800">
            <p className="font-bold text-rose-900 dark:text-rose-200">
              {book.isSwapped
                ? `تنبيه: هذا الكتاب تم تبديله مع "${book.swapRequesterName || '—'}" بكتاب "${book.offeredBookTitle || '—'}". هل تؤكد حذفه؟`
                : privateRequests.length > 0
                  ? `تنبيه: يوجد (${privateRequests.length}) طلب تبديل معلق على هذا الكتاب وسيتم إلغاؤها عند الحذف. هل تؤكد الحذف؟`
                  : 'هل تؤكد حذف كتابك؟'}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  onDelete(book._id);
                }}
                className="rounded-lg bg-rose-600 px-3 py-1 font-bold text-white hover:bg-rose-700"
              >
                تأكيد الحذف
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="rounded-lg bg-white px-3 py-1 font-semibold text-slate-700 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
              >
                {t('cancelBtn')}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};

export default BookCard;
