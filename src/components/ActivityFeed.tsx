import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActivityItem,
  Expense,
  ExpenseCategory,
  Group,
  Member,
  Settlement,
} from '../types';
import {
  formatCurrency,
  formatDisplayDate,
  getExpenseConversionPreview,
} from '../utils/finance';
import { Avatar } from './Avatar';
import { CATEGORY_META, CategoryIcon } from './CategoryIcon';

interface ActivityFeedProps {
  group: Group;
  onEditExpense: (expense: Expense) => void;
  onDeleteActivity: (activityId: string) => void;
  onAddExpense: () => void;
}

type TypeFilter = 'all' | 'expense' | 'settlement';
type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
  group,
  onEditExpense,
  onDeleteActivity,
  onAddExpense,
}) => {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'all'>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const memberMap = useMemo(() => {
    const map: Record<string, Member> = {};
    for (const m of group.members) map[m.id] = m;
    return map;
  }, [group.members]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    memberFilter !== 'all' ||
    sortBy !== 'date-desc';

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setMemberFilter('all');
    setSortBy('date-desc');
  };

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = group.activities.filter((item) => {
      if (typeFilter !== 'all' && item.kind !== typeFilter) return false;

      if (categoryFilter !== 'all') {
        if (item.kind !== 'expense' || item.category !== categoryFilter) return false;
      }

      if (memberFilter !== 'all') {
        if (item.kind === 'expense') {
          const involved =
            item.paidById === memberFilter ||
            item.splits.some((s) => s.memberId === memberFilter && s.amount > 0);
          if (!involved) return false;
        } else {
          if (item.fromId !== memberFilter && item.toId !== memberFilter) return false;
        }
      }

      if (q) {
        if (item.kind === 'expense') {
          const payerName = memberMap[item.paidById]?.name.toLowerCase() ?? '';
          const match =
            item.title.toLowerCase().includes(q) ||
            payerName.includes(q) ||
            (item.notes?.toLowerCase().includes(q) ?? false);
          if (!match) return false;
        } else {
          const fromName = memberMap[item.fromId]?.name.toLowerCase() ?? '';
          const toName = memberMap[item.toId]?.name.toLowerCase() ?? '';
          const match =
            fromName.includes(q) ||
            toName.includes(q) ||
            'settlement'.includes(q) ||
            (item.notes?.toLowerCase().includes(q) ?? false);
          if (!match) return false;
        }
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date-desc') {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      }
      if (sortBy === 'date-asc') {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.createdAt - b.createdAt;
      }
      const aBase = a.amount * a.exchangeRate;
      const bBase = b.amount * b.exchangeRate;
      return sortBy === 'amount-desc' ? bBase - aBase : aBase - bBase;
    });
  }, [group.activities, typeFilter, categoryFilter, memberFilter, searchQuery, sortBy, memberMap]);

  const expenseCount = filteredActivities.filter((a) => a.kind === 'expense').length;
  const settlementCount = filteredActivities.filter((a) => a.kind === 'settlement').length;

  const renderSplitBadge = (expense: Expense) => {
    if (expense.splitMethod === 'equal') return null;
    const label =
      expense.splitMethod === 'shares'
        ? 'Shares'
        : expense.splitMethod === 'exact'
        ? 'Exact'
        : 'Percent';
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-[#1a2230] text-slate-600 dark:text-[#94a3b8] border border-slate-200 dark:border-[#283244]">
        {label}
      </span>
    );
  };

  const renderExpenseRow = (expense: Expense) => {
    const payer = memberMap[expense.paidById];
    const expanded = !!expandedIds[expense.id];
    const basePreview = getExpenseConversionPreview(expense, group.currency);

    return (
      <div
        key={expense.id}
        className="transition-colors hover:bg-slate-50/70 dark:hover:bg-[#141a25]"
      >
        <button
          type="button"
          onClick={() => toggleExpand(expense.id)}
          aria-expanded={expanded}
          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left min-h-[64px]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <CategoryIcon category={expense.category} />
            <div className="min-w-0">
              <div className="text-[14px] font-medium text-slate-900 dark:text-[#f1f5f9] truncate">
                {expense.title}
              </div>
              <div className="flex items-center flex-wrap gap-1.5 mt-1 text-[12px] text-slate-500 dark:text-[#7c8798]">
                <Avatar member={payer} size="sm" />
                <span className="truncate max-w-[140px]">
                  {payer?.name ?? 'Unknown'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">
                  {formatDisplayDate(expense.date)}
                </span>
                {renderSplitBadge(expense)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="text-right">
              <div className="text-[14.5px] font-semibold text-slate-900 dark:text-[#f1f5f9] font-mono-num">
                {formatCurrency(expense.amount, expense.currency)}
              </div>
              {expanded && basePreview && (
                <div className="text-[11px] text-slate-400 dark:text-[#64748b] font-mono-num">
                  ≈ {basePreview}
                </div>
              )}
            </div>
            <span className="text-slate-400 dark:text-[#64748b]">
              {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </span>
          </div>
        </button>

        {expanded && (
          <div className="px-4 pb-4 pt-1 pl-[66px] border-t border-slate-100 dark:border-[#19202c] bg-slate-50/50 dark:bg-[#0e131b]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#64748b] mb-2">
                  Split breakdown
                </div>
                <div className="space-y-1.5">
                  {expense.splits
                    .filter((s) => s.amount > 0.001)
                    .map((sp) => {
                      const m = memberMap[sp.memberId];
                      if (!m) return null;
                      return (
                        <div
                          key={sp.memberId}
                          className="flex items-center justify-between gap-2 text-[12.5px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar member={m} size="xs" />
                            <span className="text-slate-700 dark:text-slate-300 truncate">
                              {m.name}
                              {sp.memberId === group.currentUserId ? ' (You)' : ''}
                            </span>
                            {expense.splitMethod === 'shares' && (
                              <span className="text-[11px] text-slate-400 dark:text-[#64748b]">
                                ({sp.value}×)
                              </span>
                            )}
                            {expense.splitMethod === 'percentage' && (
                              <span className="text-[11px] text-slate-400 dark:text-[#64748b]">
                                ({sp.value}%)
                              </span>
                            )}
                          </div>
                          <span className="font-mono-num text-slate-800 dark:text-slate-200 font-medium">
                            {formatCurrency(sp.amount, expense.currency)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3">
                <div className="space-y-1 text-[12px] text-slate-500 dark:text-[#7c8798]">
                  <div>
                    Category:{' '}
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {CATEGORY_META[expense.category]?.label ?? 'Other'}
                    </span>
                  </div>
                  {expense.currency !== group.currency && (
                    <div>
                      Group equivalent:{' '}
                      <span className="text-slate-700 dark:text-slate-300 font-mono-num font-medium">
                        {formatCurrency(
                          expense.amount * expense.exchangeRate,
                          group.currency
                        )}
                      </span>
                    </div>
                  )}
                  {expense.notes && (
                    <div className="text-slate-600 dark:text-slate-400 pt-0.5">
                      “{expense.notes}”
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => onEditExpense(expense)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium bg-white dark:bg-[#171e2b] border border-slate-200 dark:border-[#263042] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1e2738] transition-colors"
                  >
                    <Pencil size={12} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteActivity(expense.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium bg-white dark:bg-[#171e2b] border border-slate-200 dark:border-[#263042] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSettlementRow = (settlement: Settlement) => {
    const from = memberMap[settlement.fromId];
    const to = memberMap[settlement.toId];
    const expanded = !!expandedIds[settlement.id];

    return (
      <div
        key={settlement.id}
        className="bg-emerald-50/70 dark:bg-[#0d1f19] transition-colors hover:bg-emerald-50 dark:hover:bg-[#10261f]"
      >
        <button
          type="button"
          onClick={() => toggleExpand(settlement.id)}
          aria-expanded={expanded}
          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left min-h-[64px]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <CategoryIcon category="settlement" />
            <div className="min-w-0">
              <div className="text-[14px] text-slate-900 dark:text-[#f1f5f9] truncate">
                <span className="font-semibold">{from?.name ?? 'Member'}</span>{' '}
                <span className="text-slate-500 dark:text-[#7c8798] font-normal">
                  paid
                </span>{' '}
                <span className="font-semibold">{to?.name ?? 'Member'}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-[12px] text-slate-500 dark:text-[#7c8798]">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-emerald-100 dark:bg-[#113325] text-emerald-700 dark:text-[#34d399]">
                  Settlement
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatDisplayDate(settlement.date)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-[14.5px] font-semibold text-emerald-600 dark:text-[#10b981] font-mono-num">
              {formatCurrency(settlement.amount, settlement.currency)}
            </span>
            <span className="text-slate-400 dark:text-[#64748b]">
              {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </span>
          </div>
        </button>

        {expanded && (
          <div className="px-4 pb-4 pt-2 pl-[66px] border-t border-emerald-200/60 dark:border-[#15352a] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-[12px] text-slate-600 dark:text-[#86a398] space-y-0.5">
              <div>
                Recorded payment from{' '}
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {from?.name}
                </span>{' '}
                to{' '}
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {to?.name}
                </span>
              </div>
              {settlement.currency !== group.currency && (
                <div className="font-mono-num">
                  Equivalent:{' '}
                  {formatCurrency(
                    settlement.amount * settlement.exchangeRate,
                    group.currency
                  )}
                </div>
              )}
              {settlement.notes && <div>“{settlement.notes}”</div>}
            </div>
            <button
              type="button"
              onClick={() => onDeleteActivity(settlement.id)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium bg-white dark:bg-[#132922] border border-emerald-200 dark:border-[#1e4638] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <Trash2 size={12} />
              <span>Delete settlement</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-w-0">
      {/* Filters toggle row */}
      <div className="mb-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className={`inline-flex items-center gap-2 px-2.5 py-1.5 -ml-2.5 rounded-lg text-[13px] font-medium transition-colors ${
              filtersOpen || hasActiveFilters
                ? 'text-blue-600 dark:text-[#60a5fa] bg-blue-50 dark:bg-[#151e2e]'
                : 'text-slate-500 dark:text-[#8b95a5] hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#141a25]'
            }`}
          >
            <SlidersHorizontal size={14} />
            <span>Filters</span>
            {hasActiveFilters && (
              <span className="text-[11px] font-semibold">· Active</span>
            )}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[12px] text-slate-500 dark:text-[#7c8798] hover:text-slate-900 dark:hover:text-slate-200"
            >
              <X size={13} />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        {filtersOpen && (
          <div className="mt-3 p-3.5 rounded-xl bg-white dark:bg-[#11161f] border border-slate-200 dark:border-[#1e2634] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
            <div className="relative sm:col-span-2 xl:col-span-1">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#64748b]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search activity..."
                className="w-full pl-8 pr-3 py-2 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0c1017] border border-slate-200 dark:border-[#222b3a] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-[#64748b] focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              aria-label="Filter by activity type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
              className="px-3 py-2 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0c1017] border border-slate-200 dark:border-[#222b3a] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            >
              <option value="all">All activity</option>
              <option value="expense">Expenses only</option>
              <option value="settlement">Settlements only</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as ExpenseCategory | 'all')
              }
              disabled={typeFilter === 'settlement'}
              className="px-3 py-2 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0c1017] border border-slate-200 dark:border-[#222b3a] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 disabled:opacity-50"
            >
              <option value="all">All categories</option>
              {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Filter by member"
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                className="px-2.5 py-2 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0c1017] border border-slate-200 dark:border-[#222b3a] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="all">All members</option>
                {group.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort activity"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-2.5 py-2 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0c1017] border border-slate-200 dark:border-[#222b3a] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="date-desc">Newest</option>
                <option value="date-asc">Oldest</option>
                <option value="amount-desc">Highest</option>
                <option value="amount-asc">Lowest</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Activity header */}
      <div className="flex items-baseline justify-between gap-4 mb-3">
        <h2 className="text-[17px] font-semibold text-slate-900 dark:text-[#f1f5f9]">
          Activity
        </h2>
        <div className="text-[12.5px] text-slate-500 dark:text-[#7c8798] tabular-nums">
          {expenseCount} {expenseCount === 1 ? 'expense' : 'expenses'} ·{' '}
          {settlementCount} {settlementCount === 1 ? 'settlement' : 'settlements'}
        </div>
      </div>

      {/* Activity list */}
      <div className="rounded-xl bg-white dark:bg-[#11161f] border border-slate-200 dark:border-[#1e2634] overflow-hidden divide-y divide-slate-200/80 dark:divide-[#1a222f]">
        {filteredActivities.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[14px] font-medium text-slate-700 dark:text-slate-300">
              {group.activities.length === 0
                ? 'No expenses logged yet'
                : 'No activity matches your filters'}
            </p>
            <p className="text-[12.5px] text-slate-500 dark:text-[#7c8798] mt-1">
              {group.activities.length === 0
                ? 'Add your first shared expense to start tracking balances.'
                : 'Try clearing or adjusting your search criteria.'}
            </p>
            <div className="mt-4">
              {group.activities.length === 0 ? (
                <button
                  type="button"
                  onClick={onAddExpense}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-medium bg-[#3b82f6] hover:bg-[#2563eb] text-white transition-colors"
                >
                  <Plus size={15} />
                  <span>Add first expense</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-slate-100 dark:bg-[#18202c] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#202a3a] transition-colors"
                >
                  <span>Clear filters</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          filteredActivities.map((item: ActivityItem) =>
            item.kind === 'expense'
              ? renderExpenseRow(item)
              : renderSettlementRow(item)
          )
        )}
      </div>
    </div>
  );
};
