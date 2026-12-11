import {
  CurrencyCode,
  Expense,
  ExpenseSplit,
  Group,
  GroupSummary,
  MemberBalanceSummary,
  SplitMethod,
  SuggestedSettlement,
} from '../types';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  name: string;
  decimals: number;
  /** Approximate units per 1 USD */
  perUsd: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2, perUsd: 1 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimals: 0, perUsd: 150 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2, perUsd: 0.92 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2, perUsd: 0.79 },
  CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', decimals: 2, perUsd: 1.36 },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', decimals: 2, perUsd: 1.53 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', decimals: 2, perUsd: 83.5 },
  CHF: { code: 'CHF', symbol: 'CHF ', name: 'Swiss Franc', decimals: 2, perUsd: 0.88 },
};

export function getDefaultExchangeRate(from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return 1;
  return CURRENCIES[to].perUsd / CURRENCIES[from].perUsd;
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  options?: { signed?: boolean; showPlusZero?: boolean }
): string {
  const meta = CURRENCIES[currency] || CURRENCIES.INR;
  const rounded = meta.decimals === 0 ? Math.round(amount) : Math.round(amount * 100) / 100;
  const absVal = Math.abs(rounded);

  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(absVal);

  const isZero = absVal < (meta.decimals === 0 ? 0.5 : 0.005);
  if (isZero) {
    return `${options?.showPlusZero ? '+' : ''}${meta.symbol}${formatted}`;
  }

  if (options?.signed) {
    return `${rounded > 0 ? '+' : '-'}${meta.symbol}${formatted}`;
  }

  return `${rounded < 0 ? '-' : ''}${meta.symbol}${formatted}`;
}

export function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function resolveSplits(
  amount: number,
  method: SplitMethod,
  rawInputs: { memberId: string; value: number }[]
): ExpenseSplit[] {
  if (rawInputs.length === 0) return [];

  if (method === 'equal') {
    const included = rawInputs.filter((r) => r.value > 0);
    const count = included.length;
    if (count === 0) {
      return rawInputs.map((r) => ({ memberId: r.memberId, value: 0, amount: 0 }));
    }
    const perPerson = amount / count;
    return rawInputs.map((r) => ({
      memberId: r.memberId,
      value: r.value > 0 ? 1 : 0,
      amount: r.value > 0 ? perPerson : 0,
    }));
  }

  if (method === 'shares') {
    const totalShares = rawInputs.reduce((sum, r) => sum + Math.max(0, r.value), 0);
    if (totalShares <= 0) {
      return rawInputs.map((r) => ({ memberId: r.memberId, value: 0, amount: 0 }));
    }
    return rawInputs.map((r) => {
      const v = Math.max(0, r.value);
      return {
        memberId: r.memberId,
        value: v,
        amount: (amount * v) / totalShares,
      };
    });
  }

  if (method === 'percentage') {
    return rawInputs.map((r) => {
      const v = Math.max(0, r.value);
      return {
        memberId: r.memberId,
        value: v,
        amount: (amount * v) / 100,
      };
    });
  }

  // exact
  return rawInputs.map((r) => {
    const v = Math.max(0, r.value);
    return {
      memberId: r.memberId,
      value: v,
      amount: v,
    };
  });
}

export function computeGroupSummary(group: Group): GroupSummary {
  const balances: Record<string, MemberBalanceSummary> = {};
  for (const m of group.members) {
    balances[m.id] = {
      memberId: m.id,
      paid: 0,
      share: 0,
      settlementsPaid: 0,
      settlementsReceived: 0,
      net: 0,
    };
  }

  let totalSpent = 0;
  let expenseCount = 0;
  let settlementCount = 0;

  for (const item of group.activities) {
    if (item.kind === 'expense') {
      expenseCount += 1;
      const baseAmount = item.amount * item.exchangeRate;
      totalSpent += baseAmount;

      if (balances[item.paidById]) {
        balances[item.paidById].paid += baseAmount;
      }

      for (const sp of item.splits) {
        if (balances[sp.memberId]) {
          balances[sp.memberId].share += sp.amount * item.exchangeRate;
        }
      }
    } else {
      settlementCount += 1;
      const baseAmount = item.amount * item.exchangeRate;
      if (balances[item.fromId]) {
        balances[item.fromId].settlementsPaid += baseAmount;
      }
      if (balances[item.toId]) {
        balances[item.toId].settlementsReceived += baseAmount;
      }
    }
  }

  for (const id of Object.keys(balances)) {
    const b = balances[id];
    b.net = b.paid - b.share + b.settlementsPaid - b.settlementsReceived;
  }

  // Greedy minimal cash-flow debt simplification
  const creditors: { id: string; amount: number }[] = [];
  const debtors: { id: string; amount: number }[] = [];

  for (const id of Object.keys(balances)) {
    const net = balances[id].net;
    if (net > 0.005) {
      creditors.push({ id, amount: net });
    } else if (net < -0.005) {
      debtors.push({ id, amount: -net });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const suggestedSettlements: SuggestedSettlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.amount, creditor.amount);

    if (transfer > 0.005) {
      suggestedSettlements.push({
        fromId: debtor.id,
        toId: creditor.id,
        amount: transfer,
      });
    }

    debtor.amount -= transfer;
    creditor.amount -= transfer;

    if (debtor.amount < 0.005) i++;
    if (creditor.amount < 0.005) j++;
  }

  const currentUser = balances[group.currentUserId] ?? {
    paid: 0,
    share: 0,
    net: 0,
  };

  return {
    totalSpent,
    expenseCount,
    settlementCount,
    balances,
    suggestedSettlements,
    currentUserNet: currentUser.net,
    currentUserPaid: currentUser.paid,
    currentUserShare: currentUser.share,
  };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const AVATAR_PALETTE = [
  '#6366f1', // Indigo
  '#eab308', // Amber/Yellow
  '#ec4899', // Pink
  '#10b981', // Emerald/Teal
  '#3b82f6', // Blue
  '#f97316', // Orange
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
];

export function getExpenseConversionPreview(expense: Expense, groupCurrency: CurrencyCode): string | null {
  if (expense.currency === groupCurrency) return null;
  const converted = expense.amount * expense.exchangeRate;
  return formatCurrency(converted, groupCurrency);
}
