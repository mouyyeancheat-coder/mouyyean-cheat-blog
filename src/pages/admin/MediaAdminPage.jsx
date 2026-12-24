import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, FileText, Trash2, Upload } from 'lucide-react';
import {
  deleteMediaFile,
  formatBytes,
  getMediaList,
  isSafeUrl,
  uploadMediaFile,
} from '../../lib/api';

export default function MediaAdminPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [altText, setAltText] = useState('');
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    getMediaList()
      .then((rows) => {
        setItems(rows);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      await uploadMediaFile(file, altText || file.name);
      setAltText('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCopy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.public_url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError('Unable to copy URL to clipboard.');
    }
  };

  const handleDelete = async (id) => {
    setError('');
    try {
      await deleteMediaFile(id);
      setConfirmDeleteId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Media Library
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Files upload through the Cloudflare Worker (<code className="font-mono">/api/upload</code>) to Cloudflare R2.
        </p>
      </header>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end dark:border-slate-800 dark:bg-[#121826]">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Alt text (optional)
          </label>
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Describe the image for accessibility"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
          />
        </div>
        <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-pink-600 px-5 text-sm font-medium text-white hover:bg-pink-700">
          <Upload className="h-4 w-4" />
          {uploading ? 'Uploading...' : 'Upload Image or PDF'}
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={handleUpload}
            className="hidden"
          />
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading media...</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#121826]">
          No uploaded files yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const isImage = String(item.mime_type || '').startsWith('image/');
            const safeUrl = isSafeUrl(item.public_url) ? item.public_url : '';
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121826]"
              >
                <div className="flex aspect-[16/10] items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-800/70">
                  {isImage && safeUrl ? (
                    <img
                      src={safeUrl}
                      alt={item.alt_text || item.file_name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <FileText className="h-10 w-10" />
                      <span className="text-xs font-medium">{item.mime_type}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    {item.file_name}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {formatBytes(item.size_bytes)}
                  </p>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy URL
                        </>
                      )}
                    </button>

                    {confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="h-8 rounded-lg bg-red-600 px-2.5 text-xs font-medium text-white"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:hover:bg-red-950/40"
                        title="Delete file"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
