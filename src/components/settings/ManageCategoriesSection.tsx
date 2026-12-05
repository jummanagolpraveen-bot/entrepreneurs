import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tag, Plus, Pencil, Trash2, AlertCircle } from 'lucide-react';
import { ApiError } from '../../services/api';
import { useApp } from '../../store/AppContext';
import { PRESET_CATEGORY_COLORS, type ExpenseCategoryItem } from '../../types';
import { translateApiError } from '../../utils/errors';
import { Modal } from '../ui/Modal';

export function ManageCategoriesSection() {
  const { t } = useTranslation();
  const { expenseCategories, addCategory, editCategory, removeCategory } = useApp();

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<string>(PRESET_CATEGORY_COLORS[0]);
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [editing, setEditing] = useState<ExpenseCategoryItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState<string>(PRESET_CATEGORY_COLORS[0]);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingTarget, setDeletingTarget] = useState<ExpenseCategoryItem | null>(null);
  const [reassignTo, setReassignTo] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const displayCategoryName = (cat: ExpenseCategoryItem): string =>
    cat.systemKey ? t(`categories.${cat.systemKey}`, { defaultValue: cat.name }) : cat.name;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (trimmed.length < 1 || trimmed.length > 30) {
      setAddError(t('expenses.valCatName'));
      return;
    }
    setAdding(true);
    setAddError(null);
    try {
      await addCategory({ name: trimmed, color: newColor });
      setNewName('');
    } catch (err) {
      setAddError(translateApiError(err, t));
    } finally {
      setAdding(false);
    }
  };

  const openEdit = (cat: ExpenseCategoryItem) => {
    setEditing(cat);
    setEditName(cat.name);
    setEditColor(cat.color);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const trimmed = editName.trim();
    if (trimmed.length < 1 || trimmed.length > 30) {
      setEditError(t('expenses.valCatName'));
      return;
    }
    setSavingEdit(true);
    setEditError(null);
    try {
      await editCategory(editing.id, { name: trimmed, color: editColor });
      setEditing(null);
    } catch (err) {
      setEditError(translateApiError(err, t));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleTryDelete = async (cat: ExpenseCategoryItem) => {
    setDeleteError(null);
    try {
      await removeCategory(cat.id);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CATEGORY_IN_USE') {
        const others = expenseCategories.filter((c) => c.id !== cat.id);
        setReassignTo(others[0]?.id ?? '');
        setDeletingTarget(cat);
      } else {
        setAddError(translateApiError(err, t));
      }
    }
  };

  const handleConfirmReassignDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingTarget || !reassignTo) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await removeCategory(deletingTarget.id, reassignTo);
      setDeletingTarget(null);
    } catch (err) {
      setDeleteError(translateApiError(err, t));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <Tag className="w-5 h-5 text-[#0E6B57] dark:text-emerald-400 shrink-0" />
        <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100">
          {t('settings.manageCategories')}
        </h2>
      </div>

      {addError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{addError}</span>
        </div>
      )}

      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2.5" noValidate>
        <input
          type="text"
          maxLength={30}
          placeholder={t('settings.newCatPlaceholder')}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="tap-target flex-1 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
        />
        <div className="flex items-center gap-1.5">
          {PRESET_CATEGORY_COLORS.slice(0, 5).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setNewColor(c)}
              aria-label={`Color ${c}`}
              className={`w-7 h-7 rounded-full border-2 ${
                newColor === c ? 'border-stone-900 dark:border-white' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <button
          type="submit"
          disabled={adding}
          className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0E6B57] px-4 py-2 text-sm font-bold text-white hover:bg-[#0b5646] disabled:opacity-60"
        >
          <Plus className="w-4 h-4 shrink-0" />
          {t('common.add')}
        </button>
      </form>

      <div className="divide-y divide-stone-200 dark:divide-stone-800">
        {expenseCategories.map((cat) => (
          <div key={cat.id} className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
              />
              <span className="text-sm font-semibold text-stone-800 dark:text-stone-200 truncate">
                {displayCategoryName(cat)}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(cat)}
                aria-label={`${t('common.edit')} ${displayCategoryName(cat)}`}
                className="tap-target inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-[#0E6B57] hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                <Pencil className="w-4 h-4" />
              </button>
              {expenseCategories.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleTryDelete(cat)}
                  aria-label={`${t('common.delete')} ${displayCategoryName(cat)}`}
                  className="tap-target inline-flex items-center justify-center rounded-xl text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        title={t('settings.editCatTitle')}
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4" noValidate>
          {editError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{editError}</span>
            </div>
          )}
          <div>
            <label
              htmlFor="edit-cat-name"
              className="block text-sm font-semibold text-stone-700 dark:text-stone-300 mb-1.5"
            >
              {t('expenses.catNameLabel')}
            </label>
            <input
              id="edit-cat-name"
              type="text"
              maxLength={30}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100 focus:border-[#0E6B57] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setEditColor(c)}
                aria-label={`Color ${c}`}
                className={`w-9 h-9 rounded-full border-2 ${
                  editColor === c ? 'border-stone-900 dark:border-white scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <button
            type="submit"
            disabled={savingEdit}
            className="tap-target w-full rounded-xl bg-[#0E6B57] px-4 py-3 text-base font-bold text-white hover:bg-[#0b5646] disabled:opacity-60"
          >
            {savingEdit ? t('common.saving') : t('settings.saveChanges')}
          </button>
        </form>
      </Modal>

      <Modal
        open={Boolean(deletingTarget)}
        title={t('settings.reassignTitle')}
        onClose={() => setDeletingTarget(null)}
      >
        <form onSubmit={handleConfirmReassignDelete} className="space-y-4">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t('settings.reassignDesc', {
              name: deletingTarget ? displayCategoryName(deletingTarget) : '',
            })}
          </p>
          {deleteError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{deleteError}</span>
            </div>
          )}
          <select
            value={reassignTo}
            onChange={(e) => setReassignTo(e.target.value)}
            className="tap-target w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-base text-stone-900 dark:text-stone-100"
          >
            {expenseCategories
              .filter((c) => c.id !== deletingTarget?.id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {displayCategoryName(c)}
                </option>
              ))}
          </select>
          <button
            type="submit"
            disabled={deleting}
            className="tap-target w-full rounded-xl bg-red-600 px-4 py-3 text-base font-bold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? t('common.saving') : t('settings.reassignBtn')}
          </button>
        </form>
      </Modal>
    </section>
  );
}
