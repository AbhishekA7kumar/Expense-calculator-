import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  Group,
  SplitMethod,
} from '../../types';
import {
  CURRENCIES,
  formatCurrency,
  getDefaultExchangeRate,
  resolveSplits,
} from '../../utils/finance';
import { Avatar } from '../Avatar';
import { CATEGORY_META } from '../CategoryIcon';

interface ExpenseModalProps {
  isOpen: boolean;
  group: Group;
  editingExpense: Expense | null;
  onClose: () => void;
  onSave: (expense: Expense) => void;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  group,
  editingExpense,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(group.currency);
  const [exchangeRateStr, setExchangeRateStr] = useState('1');
  const [category, setCategory] = useState<ExpenseCategory>('dining');
  const [paidById, setPaidById] = useState(group.currentUserId);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equal');
  const [splitInputs, setSplitInputs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmountStr(String(editingExpense.amount));
      setCurrency(editingExpense.currency);
      setExchangeRateStr(String(editingExpense.exchangeRate));
      setCategory(editingExpense.category);
      setPaidById(editingExpense.paidById);
      setDate(editingExpense.date);
      setSplitMethod(editingExpense.splitMethod);
      setNotes(editingExpense.notes ?? '');

      const map: Record<string, string> = {};
      for (const m of group.members) {
        const found = editingExpense.splits.find((s) => s.memberId === m.id);
        map[m.id] = found ? String(found.value) : '0';
      }
      setSplitInputs(map);
    } else {
      setTitle('');
      setAmountStr('');
      setCurrency(group.currency);
      setExchangeRateStr('1');
      setCategory('dining');
      setPaidById(group.currentUserId || group.members[0]?.id || '');
      setDate(new Date().toISOString().slice(0, 10));
      setSplitMethod('equal');
      setNotes('');

      const map: Record<string, string> = {};
      for (const m of group.members) {
        map[m.id] = '1';
      }
      setSplitInputs(map);
    }
  }, [isOpen, editingExpense, group]);

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    setCurrency(nextCurrency);
    const rate = getDefaultExchangeRate(nextCurrency, group.currency);
    setExchangeRateStr(
      nextCurrency === group.currency ? '1' : rate.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')
    );
  };

  const handleMethodChange = (nextMethod: SplitMethod) => {
    setSplitMethod(nextMethod);
    const amount = parseFloat(amountStr) || 0;
    const count = group.members.length || 1;
    const next: Record<string, string> = {};

    if (nextMethod === 'equal') {
      group.members.forEach((m) => (next[m.id] = '1'));
    } else if (nextMethod === 'shares') {
      group.members.forEach((m) => (next[m.id] = '1'));
    } else if (nextMethod === 'percentage') {
      const base = Math.floor((100 / count) * 100) / 100;
      let sum = 0;
      group.members.forEach((m, idx) => {
        if (idx === count - 1) {
          next[m.id] = String(Math.round((100 - sum) * 100) / 100);
        } else {
          next[m.id] = String(base);
          sum += base;
        }
      });
    } else {
      const per = Math.floor((amount / count) * 100) / 100;
      let sum = 0;
      group.members.forEach((m, idx) => {
        if (idx === count - 1) {
          next[m.id] = String(Math.max(0, Math.round((amount - sum) * 100) / 100));
        } else {
          next[m.id] = String(per);
          sum += per;
        }
      });
    }
    setSplitInputs(next);
  };

  const numericAmount = parseFloat(amountStr) || 0;

  const previewSplits = useMemo(() => {
    const raw = group.members.map((m) => ({
      memberId: m.id,
      value: parseFloat(splitInputs[m.id] ?? '0') || 0,
    }));
    return resolveSplits(numericAmount, splitMethod, raw);
  }, [group.members, splitInputs, numericAmount, splitMethod]);

  const splitValidation = useMemo(() => {
    if (splitMethod === 'equal') {
      const active = group.members.filter(
        (m) => (parseFloat(splitInputs[m.id] ?? '0') || 0) > 0
      ).length;
      return active > 0 ? null : 'Select at least one member to split with.';
    }
    if (splitMethod === 'shares') {
      const total = group.members.reduce(
        (s, m) => s + Math.max(0, parseFloat(splitInputs[m.id] ?? '0') || 0),
        0
      );
      return total > 0 ? null : 'Total shares must be greater than zero.';
    }
    if (splitMethod === 'percentage') {
      const total = group.members.reduce(
        (s, m) => s + (parseFloat(splitInputs[m.id] ?? '0') || 0),
        0
      );
      const diff = Math.abs(100 - total);
      return diff <= 0.1
        ? null
        : `Percentages must sum to 100% (currently ${total.toFixed(1)}%).`;
    }
    const total = group.members.reduce(
      (s, m) => s + (parseFloat(splitInputs[m.id] ?? '0') || 0),
      0
    );
    const diff = Math.abs(numericAmount - total);
    const tolerance = CURRENCIES[currency].decimals === 0 ? 1 : 0.02;
    return diff <= tolerance
      ? null
      : `Exact amounts must equal ${formatCurrency(numericAmount, currency)} (remaining ${formatCurrency(
          numericAmount - total,
          currency
        )}).`;
  }, [splitMethod, group.members, splitInputs, numericAmount, currency]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter an expense description.');
      return;
    }
    if (numericAmount <= 0) {
      setError('Please enter an amount greater than 0.');
      return;
    }
    const rate = parseFloat(exchangeRateStr);
    if (!rate || rate <= 0) {
      setError('Please enter a valid exchange rate.');
      return;
    }
    if (splitValidation) {
      setError(splitValidation);
      return;
    }

    const expense: Expense = {
      id: editingExpense?.id ?? `exp-${Date.now()}`,
      kind: 'expense',
      title: title.trim(),
      amount: numericAmount,
      currency,
      exchangeRate: currency === group.currency ? 1 : rate,
      category,
      paidById,
      date,
      splitMethod,
      splits: previewSplits,
      notes: notes.trim() || undefined,
      createdAt: editingExpense?.createdAt ?? Date.now(),
    };

    onSave(expense);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#11161f] border border-slate-200 dark:border-[#222b3a] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#1c2330]">
          <h2
            id="expense-modal-title"
            className="text-[16px] font-semibold text-slate-900 dark:text-[#f1f5f9]"
          >
            {editingExpense ? 'Edit expense' : 'Add expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1a2230]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-[12.5px] text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
              Description
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Izakaya dinner in Dotonbori"
              className="w-full px-3.5 py-2.5 text-[14px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Amount
              </label>
              <div className="flex rounded-lg overflow-hidden border border-slate-200 dark:border-[#232c3b] bg-slate-50 dark:bg-[#0b0f16] focus-within:border-blue-500">
                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="px-2.5 py-2.5 text-[13px] font-medium bg-slate-100 dark:bg-[#151b26] border-r border-slate-200 dark:border-[#232c3b] text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                    <option key={code} value={code}>
                      {code} ({CURRENCIES[code].symbol.trim()})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  placeholder="0.00"
                  className="flex-1 min-w-0 px-3 py-2.5 text-[14px] font-mono-num bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-[13.5px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {currency !== group.currency && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0d121a] border border-slate-200 dark:border-[#1e2634] flex items-center justify-between gap-3">
              <div className="text-[12px] text-slate-600 dark:text-[#8b95a5]">
                Exchange rate (1 {currency} → {group.currency})
                {numericAmount > 0 && (
                  <div className="text-slate-800 dark:text-slate-200 font-mono-num font-medium mt-0.5">
                    ≈{' '}
                    {formatCurrency(
                      numericAmount * (parseFloat(exchangeRateStr) || 0),
                      group.currency
                    )}
                  </div>
                )}
              </div>
              <input
                type="number"
                step="any"
                min="0"
                value={exchangeRateStr}
                onChange={(e) => setExchangeRateStr(e.target.value)}
                className="w-28 px-2.5 py-1.5 text-[13px] font-mono-num rounded-lg bg-white dark:bg-[#141a25] border border-slate-200 dark:border-[#252f40] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Paid by
              </label>
              <select
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="w-full px-3 py-2.5 text-[13.5px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {group.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.id === group.currentUserId ? ' (You)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2.5 text-[13.5px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Split Method */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[12px] font-medium text-slate-600 dark:text-[#94a3b8]">
                Split method
              </label>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#202837]">
              {(
                [
                  { id: 'equal', label: 'Equal' },
                  { id: 'exact', label: 'Exact' },
                  { id: 'shares', label: 'Shares' },
                  { id: 'percentage', label: '%' },
                ] as { id: SplitMethod; label: string }[]
              ).map((tab) => {
                const active = splitMethod === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleMethodChange(tab.id)}
                    className={`py-1.5 text-[12.5px] font-medium rounded-md transition-colors ${
                      active
                        ? 'bg-white dark:bg-[#1c2536] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-[#7c8798] hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 rounded-xl border border-slate-200 dark:border-[#1e2634] divide-y divide-slate-100 dark:divide-[#19212e] bg-slate-50/50 dark:bg-[#0d121a]">
              {group.members.map((member) => {
                const resolved = previewSplits.find((s) => s.memberId === member.id);
                const rawVal = splitInputs[member.id] ?? '0';
                const checked = (parseFloat(rawVal) || 0) > 0;

                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {splitMethod === 'equal' && (
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSplitInputs((prev) => ({
                              ...prev,
                              [member.id]: e.target.checked ? '1' : '0',
                            }))
                          }
                          className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                        />
                      )}
                      <Avatar member={member} size="sm" />
                      <span className="text-[13px] font-medium text-slate-800 dark:text-slate-200 truncate">
                        {member.name}
                        {member.id === group.currentUserId ? ' (You)' : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {splitMethod !== 'equal' && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={rawVal}
                            onChange={(e) =>
                              setSplitInputs((prev) => ({
                                ...prev,
                                [member.id]: e.target.value,
                              }))
                            }
                            className="w-20 px-2 py-1 text-right text-[13px] font-mono-num rounded-md bg-white dark:bg-[#141a25] border border-slate-200 dark:border-[#263042] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                          />
                          <span className="text-[11.5px] text-slate-400 dark:text-[#64748b] w-4">
                            {splitMethod === 'shares'
                              ? '×'
                              : splitMethod === 'percentage'
                              ? '%'
                              : ''}
                          </span>
                        </div>
                      )}

                      <span className="text-[12.5px] font-mono-num text-slate-500 dark:text-[#8b95a5] w-20 text-right">
                        {formatCurrency(resolved?.amount ?? 0, currency)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {splitValidation && (
              <p className="text-[11.5px] text-amber-600 dark:text-amber-400 mt-1.5">
                {splitValidation}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any receipt or split details..."
              className="w-full px-3.5 py-2 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-[#1c2330]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#18202d] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-[13px] font-medium bg-[#3b82f6] hover:bg-[#2563eb] text-white transition-colors"
            >
              {editingExpense ? 'Save changes' : 'Add expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
