import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  createCvItem,
  createCvSection,
  deleteCvItem,
  deleteCvSection,
  getAdminCv,
  slugify,
  updateCvItem,
  updateCvSection,
} from '../../lib/api';

const EMPTY_SECTION = {
  key: '',
  title: '',
  icon: '',
  position: 0,
  is_visible: true,
};

const EMPTY_ITEM = {
  section_id: '',
  label: '',
  value: '',
  subtitle: '',
  url: '',
  position: 0,
};

export default function CvAdminPage() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingSectionId, setEditingSectionId] = useState(null);
  const [sectionForm, setSectionForm] = useState(EMPTY_SECTION);

  const [editingItemId, setEditingItemId] = useState(null);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);

  const load = useCallback(() => {
    setLoading(true);
    getAdminCv()
      .then((rows) => {
        setSections(rows);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSection = async (e) => {
    e.preventDefault();
    if (!sectionForm.title.trim()) return;
    try {
      const payload = {
        ...sectionForm,
        key: slugify(sectionForm.key || sectionForm.title),
      };
      if (editingSectionId) {
        await updateCvSection(editingSectionId, payload);
      } else {
        await createCvSection(payload);
      }
      setEditingSectionId(null);
      setSectionForm(EMPTY_SECTION);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!itemForm.section_id || !itemForm.label.trim()) return;
    try {
      if (editingItemId) {
        await updateCvItem(editingItemId, itemForm);
      } else {
        await createCvItem(itemForm);
      }
      setEditingItemId(null);
      setItemForm(EMPTY_ITEM);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          CV Editor
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Add sections and entries that render dynamically on your public CV page.
        </p>
      </header>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveSection}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {editingSectionId ? 'Edit Section' : 'Add CV Section'}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={sectionForm.title}
              onChange={(e) =>
                setSectionForm((p) => ({
                  ...p,
                  title: e.target.value,
                  key: editingSectionId ? p.key : slugify(e.target.value),
                }))
              }
              placeholder="Title (e.g. Experience)"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
            <input
              type="text"
              value={sectionForm.key}
              onChange={(e) => setSectionForm((p) => ({ ...p, key: e.target.value }))}
              placeholder="key (e.g. experience)"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <input
              type="number"
              value={sectionForm.position}
              onChange={(e) =>
                setSectionForm((p) => ({ ...p, position: Number(e.target.value) || 0 }))
              }
              placeholder="Order"
              className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={sectionForm.is_visible}
                onChange={(e) =>
                  setSectionForm((p) => ({ ...p, is_visible: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-pink-700"
              />
              Visible
            </label>
            <div className="ml-auto flex gap-2">
              {editingSectionId ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSectionId(null);
                    setSectionForm(EMPTY_SECTION);
                  }}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium dark:border-slate-700"
                >
                  Cancel
                </button>
              ) : null}
              <button
                type="submit"
                className="h-9 rounded-lg bg-pink-600 px-4 text-xs font-medium text-white hover:bg-pink-700"
              >
                {editingSectionId ? 'Update' : 'Add Section'}
              </button>
            </div>
          </div>
        </form>

        <form
          onSubmit={handleSaveItem}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {editingItemId ? 'Edit CV Row' : 'Add CV Row'}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              required
              value={itemForm.section_id}
              onChange={(e) =>
                setItemForm((p) => ({ ...p, section_id: e.target.value }))
              }
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            >
              <option value="">Choose section...</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={itemForm.label}
              onChange={(e) => setItemForm((p) => ({ ...p, label: e.target.value }))}
              placeholder="Label (e.g. 2023 – Present)"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={itemForm.value}
              onChange={(e) => setItemForm((p) => ({ ...p, value: e.target.value }))}
              placeholder="Value / Role / Skill"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
            <input
              type="url"
              value={itemForm.url}
              onChange={(e) => setItemForm((p) => ({ ...p, url: e.target.value }))}
              placeholder="Optional URL"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>
          <textarea
            rows={2}
            value={itemForm.subtitle}
            onChange={(e) => setItemForm((p) => ({ ...p, subtitle: e.target.value }))}
            placeholder="Subtitle or details"
            className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
          />
          <div className="flex items-center justify-between gap-3">
            <input
              type="number"
              value={itemForm.position}
              onChange={(e) =>
                setItemForm((p) => ({ ...p, position: Number(e.target.value) || 0 }))
              }
              placeholder="Order"
              className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
            <div className="flex gap-2">
              {editingItemId ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingItemId(null);
                    setItemForm(EMPTY_ITEM);
                  }}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium dark:border-slate-700"
                >
                  Cancel
                </button>
              ) : null}
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-pink-600 px-4 text-xs font-medium text-white hover:bg-pink-700"
              >
                <Plus className="h-3.5 w-3.5" />
                {editingItemId ? 'Update Row' : 'Add Row'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading CV...</p>
      ) : sections.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#121826]">
          Create your first CV section above.
        </div>
      ) : (
        <div className="space-y-6">
          {sections.map((section) => (
            <section
              key={section.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]"
            >
              <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {section.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    key: <code className="font-mono">{section.key}</code> · Order {section.position} ·{' '}
                    {section.is_visible ? 'Visible' : 'Hidden'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSectionId(section.id);
                      setSectionForm({
                        key: section.key,
                        title: section.title,
                        icon: section.icon || '',
                        position: section.position || 0,
                        is_visible: Boolean(section.is_visible),
                      });
                    }}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-pink-700 dark:hover:bg-slate-800"
                    title="Edit section"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCvSection(section.id);
                      load();
                    }}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    title="Delete section"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                {section.items.length === 0 ? (
                  <p className="py-3 text-xs text-slate-500">No rows in this section yet.</p>
                ) : (
                  section.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {item.label}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.value}
                        </p>
                        {item.subtitle ? (
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                            {item.subtitle}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItemId(item.id);
                            setItemForm({
                              section_id: item.section_id,
                              label: item.label,
                              value: item.value || '',
                              subtitle: item.subtitle || '',
                              url: item.url || '',
                              position: item.position || 0,
                            });
                          }}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-pink-700 dark:hover:bg-slate-800"
                          title="Edit row"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCvItem(item.id);
                            load();
                          }}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          title="Delete row"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
