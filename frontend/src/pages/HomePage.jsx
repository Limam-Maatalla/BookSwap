import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import AddBookForm from '../components/AddBookForm';
import BookCard from '../components/BookCard';

const HomePage = ({ onNotify }) => {
  const { isAuthenticated, user } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/books', {
        params: search.trim() ? { search: search.trim() } : {},
      });
      setBooks(res.data.books || []);
    } catch (err) {
      onNotify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, onNotify]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const requireAuthOrRedirect = () => {
    if (!isAuthenticated) {
      onNotify('يجب تسجيل الدخول أولاً لإجراء هذا النشاط', 'error');
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleExchange = async (bookId, payload = {}) => {
    if (!requireAuthOrRedirect()) return;
    try {
      const res = await axiosClient.post(`/books/${bookId}/exchange`, payload);
      onNotify(res.data.message, 'success');
      fetchBooks();
    } catch (err) {
      onNotify(err.message, 'error');
      throw err;
    }
  };

  const handleRespondSwap = async (bookId, requestId, decision) => {
    if (!requireAuthOrRedirect()) return;
    try {
      const res = await axiosClient.patch(`/books/${bookId}/swap-requests/${requestId}`, {
        decision,
      });
      onNotify(res.data.message, 'success');
      fetchBooks();
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  const handleUpdate = async (bookId, payload) => {
    if (!requireAuthOrRedirect()) return;
    try {
      const res = await axiosClient.put(`/books/${bookId}`, payload);
      onNotify(res.data.message, 'success');
      fetchBooks();
    } catch (err) {
      onNotify(err.message, 'error');
      throw err;
    }
  };

  const handleDelete = async (bookId) => {
    if (!requireAuthOrRedirect()) return;
    try {
      const res = await axiosClient.delete(`/books/${bookId}`);
      onNotify(res.data.message, 'success');
      fetchBooks();
    } catch (err) {
      onNotify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-8">
      <AddBookForm onBookCreated={fetchBooks} onNotify={onNotify} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('publishedBooksHeading')}</h2>
          <input
            type="text"
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        {loading ? (
          <p className="py-8 text-center text-slate-500 dark:text-slate-400">{t('loadingBooks')}</p>
        ) : books.length === 0 ? (
          <p className="rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
            {t('noBooksFound')}
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <BookCard
                key={book._id}
                book={book}
                currentUser={user}
                onExchange={handleExchange}
                onRespondSwap={handleRespondSwap}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default HomePage;
