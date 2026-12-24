import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Trash2 } from 'lucide-react';
import {
  deleteContactMessage,
  deleteSubscriber,
  formatDate,
  getContactMessages,
  getSubscribers,
  markMessageRead,
  updateSubscriberStatus,
} from '../../lib/api';

export default function MessagesAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'subscribers' ? 'subscribers' : 'messages';

  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([getContactMessages(), getSubscribers()])
      .then(([msgs, subs]) => {
        setMessages(msgs);
        setSubscribers(subs);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Messages & Subscribers
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Review inquiries from your contact form and manage newsletter subscribers.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
              tab === 'messages'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#121826] dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Messages ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'subscribers' })}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium ${
              tab === 'subscribers'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#121826] dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Subscribers ({subscribers.length})
          </button>
        </div>
      </header>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : tab === 'messages' ? (
        messages.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#121826]">
            No contact messages yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#121826]">
            {messages.map((msg) => (
              <div key={msg.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {msg.name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{msg.email}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(msg.created_at)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          msg.is_read
                            ? 'text-slate-500'
                            : 'font-semibold text-pink-700 dark:text-pink-300'
                        }
                      >
                        {msg.is_read ? 'Read' : 'Unread'}
                      </span>
                    </div>
                    {msg.subject ? (
                      <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                        {msg.subject}
                      </p>
                    ) : null}
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {msg.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await markMessageRead(msg.id, !msg.is_read);
                        load();
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {msg.is_read ? 'Mark unread' : 'Mark read'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteContactMessage(msg.id);
                        load();
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:hover:bg-red-950/40"
                      title="Delete message"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121826]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {subscribers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    No subscribers yet.
                  </td>
                </tr>
              ) : (
                subscribers.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {sub.email}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      <span
                        className={
                          sub.is_active
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500'
                        }
                      >
                        {sub.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-slate-500">
                      {formatDate(sub.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateSubscriberStatus(sub.id, !sub.is_active);
                            load();
                          }}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {sub.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSubscriber(sub.id);
                            load();
                          }}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          title="Delete subscriber"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
