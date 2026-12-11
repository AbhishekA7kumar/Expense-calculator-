import React, { useEffect, useState } from 'react';
import { ArrowRight, Handshake, X } from 'lucide-react';
import {
  CurrencyCode,
  Group,
  Settlement,
  SuggestedSettlement,
} from '../../types';
import {
  CURRENCIES,
  formatCurrency,
  getDefaultExchangeRate,
} from '../../utils/finance';
import { Avatar } from '../Avatar';

interface SettleModalProps {
  isOpen: boolean;
  group: Group;
  suggestions: SuggestedSettlement[];
  prefill: SuggestedSettlement | null;
  onClose: () => void;
  onSave: (settlement: Settlement) => void;
}

export const SettleModal: React.FC<SettleModalProps> = ({
  isOpen,
  group,
  suggestions,
  prefill,
  onClose,
  onSave,
}) => {
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(group.currency);
  const [exchangeRateStr, setExchangeRateStr] = useState('1');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setCurrency(group.currency);
    setExchangeRateStr('1');
    setDate(new Date().toISOString().slice(0, 10));
    setNotes('');

    const target = prefill ?? suggestions[0];
    if (target) {
      setFromId(target.fromId);
      setToId(target.toId);
      const decimals = CURRENCIES[group.currency].decimals;
      setAmountStr(target.amount.toFixed(decimals));
    } else {
      const m0 = group.members[0]?.id ?? '';
      const m1 = group.members[1]?.id ?? m0;
      setFromId(m0);
      setToId(m1);
      setAmountStr('');
    }
  }, [isOpen, prefill, suggestions, group]);

  if (!isOpen) return null;

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    setCurrency(nextCurrency);
    const rate = getDefaultExchangeRate(nextCurrency, group.currency);
    setExchangeRateStr(
      nextCurrency === group.currency
        ? '1'
        : rate.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')
    );
  };

  const handleApplySuggestion = (s: SuggestedSettlement) => {
    setFromId(s.fromId);
    setToId(s.toId);
    setCurrency(group.currency);
    setExchangeRateStr('1');
    setAmountStr(s.amount.toFixed(CURRENCIES[group.currency].decimals));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amountStr) || 0;
    if (!fromId || !toId || fromId === toId) {
      setError('Payer and recipient must be two different members.');
      return;
    }
    if (amt <= 0) {
      setError('Please enter a settlement amount greater than 0.');
      return;
    }
    const rate = parseFloat(exchangeRateStr);
    if (!rate || rate <= 0) {
      setError('Please enter a valid exchange rate.');
      return;
    }

    const settlement: Settlement = {
      id: `set-${Date.now()}`,
      kind: 'settlement',
      fromId,
      toId,
      amount: amt,
      currency,
      exchangeRate: currency === group.currency ? 1 : rate,
      date,
      notes: notes.trim() || undefined,
      createdAt: Date.now(),
    };

    onSave(settlement);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settle-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#11161f] border border-slate-200 dark:border-[#222b3a] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#1c2330]">
          <div className="flex items-center gap-2">
            <Handshake size={18} className="text-emerald-500" />
            <h2
              id="settle-modal-title"
              className="text-[16px] font-semibold text-slate-900 dark:text-[#f1f5f9]"
            >
              Record a settlement
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1a2230]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-[12.5px] text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {suggestions.length > 0 && !prefill && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#64748b] mb-2">
                Suggested payments
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {suggestions.map((s) => {
                  const from = group.members.find((m) => m.id === s.fromId);
                  const to = group.members.find((m) => m.id === s.toId);
                  const selected = fromId === s.fromId && toId === s.toId;
                  return (
                    <button
                      key={`${s.fromId}-${s.toId}`}
                      type="button"
                      onClick={() => handleApplySuggestion(s)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[12.5px] border transition-colors ${
                        selected
                          ? 'bg-emerald-50 dark:bg-[#0f261f] border-emerald-300 dark:border-[#1c4b3b] text-slate-900 dark:text-white'
                          : 'bg-slate-50 dark:bg-[#0d121a] border-slate-200 dark:border-[#1e2634] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151c28]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Avatar member={from} size="xs" />
                        <span className="truncate">{from?.name}</span>
                        <ArrowRight size={12} className="shrink-0 opacity-60" />
                        <Avatar member={to} size="xs" />
                        <span className="truncate">{to?.name}</span>
                      </span>
                      <span className="font-mono-num font-semibold text-emerald-600 dark:text-[#10b981] shrink-0 ml-2">
                        {formatCurrency(s.amount, group.currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Payer
              </label>
              <select
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full px-3 py-2.5 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {group.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.id === group.currentUserId ? ' (You)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="pb-2.5 text-slate-400 dark:text-[#64748b]">
              <ArrowRight size={16} />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Recipient
              </label>
              <select
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full px-3 py-2.5 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {group.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.id === group.currentUserId ? ' (You)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Amount
              </label>
              <div className="flex rounded-lg overflow-hidden border border-slate-200 dark:border-[#232c3b] bg-slate-50 dark:bg-[#0b0f16] focus-within:border-blue-500">
                <select
                  aria-label="Settlement currency"
                  value={currency}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="px-2 py-2.5 text-[12.5px] font-medium bg-slate-100 dark:bg-[#151b26] border-r border-slate-200 dark:border-[#232c3b] text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                    <option key={code} value={code}>
                      {code}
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
              <span className="text-[12px] text-slate-600 dark:text-[#8b95a5]">
                Rate (1 {currency} → {group.currency})
              </span>
              <input
                type="number"
                step="any"
                min="0"
                value={exchangeRateStr}
                onChange={(e) => setExchangeRateStr(e.target.value)}
                className="w-28 px-2.5 py-1.5 text-[13px] font-mono-num rounded-lg bg-white dark:bg-[#141a25] border border-slate-200 dark:border-[#252f40] text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
              Note (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Venmo, cash, bank transfer..."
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
              className="px-4 py-2 rounded-lg text-[13px] font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
            >
              Record payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
