import React from 'react';
import { Divide, Monitor, Moon, Plus, Sun, X } from 'lucide-react';
import { Group, GroupSummary, ThemeMode } from '../types';
import { formatCurrency } from '../utils/finance';

interface SidebarProps {
  groups: Group[];
  summaries: Record<string, GroupSummary>;
  activeGroupId: string;
  onSelectGroup: (id: string) => void;
  onNewGroup: () => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  groups,
  summaries,
  activeGroupId,
  onSelectGroup,
  onNewGroup,
  theme,
  onChangeTheme,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarContent = (
    <aside className="flex flex-col h-full w-64 bg-white dark:bg-[#0e1219] border-r border-slate-200 dark:border-[#1c2331] select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0 border-b border-slate-200 dark:border-[#1a212d]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#3b82f6] flex items-center justify-center text-white shadow-sm shrink-0">
            <Divide size={16} strokeWidth={2.5} />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-[#f1f5f9] whitespace-nowrap truncate">
            Expense Splitter
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#18202d]"
        >
          <X size={18} />
        </button>
      </div>

      {/* Groups list */}
      <div className="flex-1 overflow-y-auto px-2.5 py-4">
        <div className="px-2.5 mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#64748b]">
          Groups
        </div>
        <nav className="space-y-0.5" aria-label="Expense groups">
          {groups.map((group) => {
            const summary = summaries[group.id];
            const net = summary?.currentUserNet ?? 0;
            const isActive = group.id === activeGroupId;
            const isPositive = net > 0.005;
            const isNegative = net < -0.005;

            return (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  onSelectGroup(group.id);
                  onCloseMobile();
                }}
                className={`group relative w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left transition-colors min-h-[40px] ${
                  isActive
                    ? 'bg-blue-50 dark:bg-[#161e2c] text-slate-900 dark:text-white font-medium'
                    : 'text-slate-600 dark:text-[#94a3b8] hover:bg-slate-100/80 dark:hover:bg-[#131924] hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-[#3b82f6] rounded-r-full"
                  />
                )}
                <span className="text-[13.5px] truncate pr-1">{group.name}</span>
                <span
                  className={`text-[12.5px] font-medium tabular-nums shrink-0 ${
                    isPositive
                      ? 'text-emerald-600 dark:text-[#10b981]'
                      : isNegative
                      ? 'text-rose-600 dark:text-[#f43f5e]'
                      : 'text-slate-400 dark:text-[#64748b]'
                  }`}
                >
                  {isPositive || isNegative
                    ? formatCurrency(net, group.currency, { signed: true })
                    : formatCurrency(0, group.currency)}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer actions */}
      <div className="shrink-0 border-t border-slate-200 dark:border-[#1a212d] p-2.5 space-y-2">
        <button
          type="button"
          onClick={() => {
            onNewGroup();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13.5px] font-medium text-slate-600 dark:text-[#94a3b8] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#161e2c] transition-colors min-h-[40px]"
        >
          <Plus size={16} className="text-slate-400 dark:text-[#64748b]" />
          <span>New group</span>
        </button>

        <div className="flex items-center justify-between px-3 py-1.5">
          <span className="text-[12px] font-medium text-slate-500 dark:text-[#64748b]">
            Theme
          </span>
          <div
            role="radiogroup"
            aria-label="Color theme"
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#141923] border border-slate-200 dark:border-[#232b3a]"
          >
            {(
              [
                { mode: 'system' as ThemeMode, icon: Monitor, label: 'System theme' },
                { mode: 'light' as ThemeMode, icon: Sun, label: 'Light theme' },
                { mode: 'dark' as ThemeMode, icon: Moon, label: 'Dark theme' },
              ] as const
            ).map(({ mode, icon: Icon, label }) => {
              const active = theme === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={label}
                  title={label}
                  onClick={() => onChangeTheme(mode)}
                  className={`p-1.5 rounded-md transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#1f293a] text-blue-600 dark:text-[#60a5fa] shadow-xs'
                      : 'text-slate-500 dark:text-[#64748b] hover:text-slate-800 dark:hover:text-slate-300'
                  }`}
                >
                  <Icon size={14} strokeWidth={2} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </div>

      {/* Mobile / Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
