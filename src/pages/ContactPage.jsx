import { useState } from 'react';
import { submitContactMessage } from '../lib/api';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await submitContactMessage(form);
      setForm({ name: '', email: '', subject: '', message: '' });
      setFeedback({
        type: 'success',
        text: 'Message sent. Thanks for reaching out — I will get back to you soon.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Unable to send your message right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-pink-700 dark:text-pink-300">
          Contact
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Send a message
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Have a question about an article, want to discuss a project, or just want to say hello? Fill out the form below.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Name
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              required
              maxLength={120}
              value={form.name}
              onChange={handleChange}
              placeholder="Your name"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#121826] dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Email
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              maxLength={254}
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#121826] dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-subject"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Subject
          </label>
          <input
            id="contact-subject"
            name="subject"
            type="text"
            maxLength={200}
            value={form.subject}
            onChange={handleChange}
            placeholder="What is this about?"
            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#121826] dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={6}
            required
            maxLength={5000}
            value={form.message}
            onChange={handleChange}
            placeholder="Write your message..."
            className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#121826] dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="h-11 rounded-lg bg-pink-600 px-6 text-sm font-medium text-white transition-colors hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Sending...' : 'Send message'}
          </button>

          {feedback ? (
            <p
              role="status"
              className={`text-sm font-medium ${
                feedback.type === 'success'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {feedback.text}
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
