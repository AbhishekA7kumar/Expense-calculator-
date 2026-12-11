import React, { useEffect, useMemo, useState } from 'react';
import {
  Divide,
  Handshake,
  Menu,
  Plus,
  Receipt,
  Settings,
} from 'lucide-react';
import { ActivityFeed } from './components/ActivityFeed';
import { Avatar } from './components/Avatar';
import { RightSummaryPanel } from './components/RightSummaryPanel';
import { Sidebar } from './components/Sidebar';
import { ExpenseModal } from './components/modals/ExpenseModal';
import { GroupModal } from './components/modals/GroupModal';
import { SettleModal } from './components/modals/SettleModal';
import { INITIAL_GROUPS } from './data/initialData';
import {
  CurrencyCode,
  Expense,
  Group,
  GroupSummary,
  Member,
  Settlement,
  SuggestedSettlement,
  ThemeMode,
} from './types';
import { computeGroupSummary, formatCurrency } from './utils/finance';

const STORAGE_GROUPS_KEY = 'expense_splitter_groups_v3';
const STORAGE_ACTIVE_ID_KEY = 'expense_splitter_active_group_v2';
const STORAGE_THEME_KEY = 'expense_splitter_theme_v1';

function loadInitialGroups(): Group[] {
  try {
    const raw = localStorage.getItem(STORAGE_GROUPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to initial data
  }
  return INITIAL_GROUPS;
}

function loadInitialTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(STORAGE_THEME_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Default dark
  }
  return 'dark';
}

export default function App() {
  const [groups, setGroups] = useState<Group[]>(loadInitialGroups);
  const [activeGroupId, setActiveGroupId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return INITIAL_GROUPS[0].id;
  });
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Modal state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [settlePrefill, setSettlePrefill] =
    useState<SuggestedSettlement | null>(null);
  const [groupModalMode, setGroupModalMode] = useState<
    'create' | 'settings' | null
  >(null);

  // Apply theme to <html> element
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: ThemeMode) => {
      const isDark =
        mode === 'dark' ||
        (mode === 'system' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', isDark);
    };
    apply(theme);

    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => apply('system');
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
  }, [theme]);

  // Persist groups & active group
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GROUPS_KEY, JSON.stringify(groups));
    } catch {
      // ignore
    }
  }, [groups]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeGroupId);
    } catch {
      // ignore
    }
  }, [activeGroupId]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? groups[0],
    [groups, activeGroupId]
  );

  const summaries = useMemo(() => {
    const map: Record<string, GroupSummary> = {};
    for (const g of groups) {
      map[g.id] = computeGroupSummary(g);
    }
    return map;
  }, [groups]);

  const activeSummary = summaries[activeGroup.id];

  const handleSaveExpense = (expense: Expense) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== activeGroup.id) return g;
        const exists = g.activities.some((a) => a.id === expense.id);
        const activities = exists
          ? g.activities.map((a) => (a.id === expense.id ? expense : a))
          : [expense, ...g.activities];
        return { ...g, activities };
      })
    );
    setExpenseModalOpen(false);
    setEditingExpense(null);
  };

  const handleSaveSettlement = (settlement: Settlement) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === activeGroup.id
          ? { ...g, activities: [settlement, ...g.activities] }
          : g
      )
    );
    setSettleModalOpen(false);
    setSettlePrefill(null);
  };

  const handleDeleteActivity = (activityId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === activeGroup.id
          ? {
              ...g,
              activities: g.activities.filter((a) => a.id !== activityId),
            }
          : g
      )
    );
  };

  const handleSaveGroup = (data: {
    name: string;
    description: string;
    currency: CurrencyCode;
    currentUserId: string;
    members: Member[];
  }) => {
    if (groupModalMode === 'create') {
      const id = `grp-${Date.now()}`;
      const created: Group = {
        id,
        name: data.name,
        description: data.description,
        currency: data.currency,
        currentUserId: data.currentUserId,
        members: data.members,
        activities: [],
      };
      setGroups((prev) => [...prev, created]);
      setActiveGroupId(id);
    } else if (groupModalMode === 'settings') {
      setGroups((prev) =>
        prev.map((g) =>
          g.id === activeGroup.id
            ? {
                ...g,
                name: data.name,
                description: data.description,
                currency: data.currency,
                currentUserId: data.currentUserId,
                members: data.members,
              }
            : g
        )
      );
    }
    setGroupModalMode(null);
  };

  const handleDeleteGroup = (groupId: string) => {
    setGroups((prev) => {
      const next = prev.filter((g) => g.id !== groupId);
      if (next.length > 0 && activeGroupId === groupId) {
        setActiveGroupId(next[0].id);
      }
      return next;
    });
    setGroupModalMode(null);
  };

  const handleResetDemo = () => {
    setGroups(INITIAL_GROUPS);
    setActiveGroupId(INITIAL_GROUPS[0].id);
    localStorage.removeItem(STORAGE_GROUPS_KEY);
  };

  return (
    <div className="min-h-screen flex bg-[#f8fafc] dark:bg-[#0b0e14] text-slate-900 dark:text-[#eef2f6]">
      <Sidebar
        groups={groups}
        summaries={summaries}
        activeGroupId={activeGroup.id}
        onSelectGroup={(id) => setActiveGroupId(id)}
        onNewGroup={() => setGroupModalMode('create')}
        theme={theme}
        onChangeTheme={setTheme}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center justify-between px-4 h-14 border-b border-slate-200 dark:border-[#1a212d] bg-white dark:bg-[#0e1219] sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open groups menu"
              className="p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#171e2b]"
            >
              <Menu size={20} />
            </button>
            <div className="w-6 h-6 rounded-md bg-[#3b82f6] flex items-center justify-center text-white shrink-0">
              <Divide size={13} strokeWidth={2.5} />
            </div>
            <span className="text-[14.5px] font-bold tracking-tight truncate">
              Expense Splitter
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#3b82f6] hover:bg-[#2563eb] text-white shrink-0"
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        </div>

        {/* Group header */}
        <header className="border-b border-slate-200 dark:border-[#19202c] px-4 sm:px-8 pt-6 pb-5">
          <div className="max-w-[1220px] mx-auto flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-[26px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-900 dark:text-[#f8fafc] truncate">
                {activeGroup.name}
              </h1>
              {activeGroup.description && (
                <p className="text-[13.5px] text-slate-500 dark:text-[#8b95a5] mt-1 max-w-2xl">
                  {activeGroup.description}
                </p>
              )}

              {/* Metadata strip */}
              <div className="flex items-center flex-wrap gap-x-5 gap-y-2 mt-4 text-[13px]">
                <div className="inline-flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-slate-200/70 dark:bg-[#161e2b] text-slate-500 dark:text-[#7c8798]">
                    <Receipt size={12} />
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-[#f1f5f9] font-mono-num">
                    {formatCurrency(activeSummary.totalSpent, activeGroup.currency)}
                  </span>
                  <span className="text-slate-500 dark:text-[#7c8798]">
                    total spent
                  </span>
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <span className="font-semibold text-slate-800 dark:text-[#e2e8f0] tabular-nums">
                    {activeSummary.expenseCount}
                  </span>
                  <span className="text-slate-500 dark:text-[#7c8798]">
                    {activeSummary.expenseCount === 1 ? 'expense' : 'expenses'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setGroupModalMode('settings')}
                  className="inline-flex items-center gap-2 group"
                  title="Manage group members"
                >
                  <span className="flex items-center -space-x-1.5">
                    {activeGroup.members.slice(0, 6).map((m) => (
                      <Avatar key={m.id} member={m} size="md" ring />
                    ))}
                  </span>
                  <span className="text-slate-500 dark:text-[#7c8798] group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors">
                    {activeGroup.members.length}{' '}
                    {activeGroup.members.length === 1 ? 'member' : 'members'}
                  </span>
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSettlePrefill(null);
                  setSettleModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-white dark:bg-[#151b26] hover:bg-slate-50 dark:hover:bg-[#1c2432] border border-slate-200 dark:border-[#263042] text-slate-700 dark:text-[#e2e8f0] transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
              >
                <Handshake
                  size={15}
                  className="text-slate-500 dark:text-[#94a3b8]"
                />
                <span>Settle up</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingExpense(null);
                  setExpenseModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-medium bg-[#3b82f6] hover:bg-[#2563eb] text-white transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
              >
                <Plus size={15} strokeWidth={2.2} />
                <span>Add expense</span>
              </button>

              <button
                type="button"
                onClick={() => setGroupModalMode('settings')}
                aria-label="Group settings"
                title="Group settings"
                className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-lg bg-white dark:bg-[#151b26] hover:bg-slate-50 dark:hover:bg-[#1c2432] border border-slate-200 dark:border-[#263042] text-slate-600 dark:text-[#94a3b8] hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
              >
                <Settings size={16} />
              </button>
            </div>
          </div>
        </header>

        {/* Main 2-column workspace */}
        <main className="flex-1 px-4 sm:px-8 py-6">
          <div className="max-w-[1220px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_316px] xl:grid-cols-[1fr_340px] gap-6 items-start">
            <div className="order-2 lg:order-1 min-w-0">
              <ActivityFeed
                group={activeGroup}
                onEditExpense={(expense) => {
                  setEditingExpense(expense);
                  setExpenseModalOpen(true);
                }}
                onDeleteActivity={handleDeleteActivity}
                onAddExpense={() => {
                  setEditingExpense(null);
                  setExpenseModalOpen(true);
                }}
              />
            </div>

            <div className="order-1 lg:order-2">
              <RightSummaryPanel
                group={activeGroup}
                summary={activeSummary}
                onQuickSettle={(suggestion) => {
                  setSettlePrefill(suggestion);
                  setSettleModalOpen(true);
                }}
              />
            </div>
          </div>
        </main>
      </div>

      {/* Modals */}
      <ExpenseModal
        isOpen={expenseModalOpen}
        group={activeGroup}
        editingExpense={editingExpense}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      <SettleModal
        isOpen={settleModalOpen}
        group={activeGroup}
        suggestions={activeSummary.suggestedSettlements}
        prefill={settlePrefill}
        onClose={() => {
          setSettleModalOpen(false);
          setSettlePrefill(null);
        }}
        onSave={handleSaveSettlement}
      />

      <GroupModal
        isOpen={groupModalMode !== null}
        mode={groupModalMode ?? 'create'}
        group={groupModalMode === 'settings' ? activeGroup : null}
        canDeleteGroup={groups.length > 1}
        onClose={() => setGroupModalMode(null)}
        onSave={handleSaveGroup}
        onDeleteGroup={handleDeleteGroup}
        onResetDemo={handleResetDemo}
      />
    </div>
  );
}
