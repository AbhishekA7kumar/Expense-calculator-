import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Wallet,
} from 'lucide-react';
import { Group, GroupSummary, Member, SuggestedSettlement } from '../types';
import { formatCurrency } from '../utils/finance';
import { Avatar } from './Avatar';

interface RightSummaryPanelProps {
  group: Group;
  summary: GroupSummary;
  onQuickSettle: (suggestion: SuggestedSettlement) => void;
}

export const RightSummaryPanel: React.FC<RightSummaryPanelProps> = ({
  group,
  summary,
  onQuickSettle,
}) => {
  const memberMap = useMemo(() => {
    const map: Record<string, Member> = {};
    for (const m of group.members) map[m.id] = m;
    return map;
  }, [group.members]);

  const net = summary.currentUserNet;
  const isOwed = net > 0.005;
  const owes = net < -0.005;

  const userSuggestions = summary.suggestedSettlements.filter(
    (s) => s.fromId === group.currentUserId || s.toId === group.currentUserId
  );
  const otherSuggestions = summary.suggestedSettlements.filter(
    (s) => s.fromId !== group.currentUserId && s.toId !== group.currentUserId
  );

  const sortedBalances = useMemo(() => {
    return [...group.members].sort((a, b) => {
      const netA = summary.balances[a.id]?.net ?? 0;
      const netB = summary.balances[b.id]?.net ?? 0;
      return netB - netA;
    });
  }, [group.members, summary.balances]);

  const maxAbsBalance = useMemo(() => {
    let max = 1;
    for (const m of group.members) {
      const val = Math.abs(summary.balances[m.id]?.net ?? 0);
      if (val > max) max = val;
    }
    return max;
  }, [group.members, summary.balances]);

  return (
    <div className="space-y-4">
      {/* 1. Net Balance Card */}
      <div className="rounded-xl bg-white dark:bg-[#11161f] border border-slate-200 dark:border-[#1e2634] p-5">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
              isOwed
                ? 'bg-emerald-50 dark:bg-[#0f2922] border-emerald-200 dark:border-[#173d33] text-emerald-600 dark:text-[#10b981]'
                : owes
                ? 'bg-rose-50 dark:bg-[#2a121a] border-rose-200 dark:border-[#441c28] text-rose-600 dark:text-[#f43f5e]'
                : 'bg-slate-100 dark:bg-[#171e2b] border-slate-200 dark:border-[#253042] text-slate-500 dark:text-slate-400'
            }`}
          >
            {isOwed ? (
              <ArrowDownLeft size={20} strokeWidth={2.1} />
            ) : owes ? (
              <ArrowUpRight size={20} strokeWidth={2.1} />
            ) : (
              <CheckCircle2 size={20} strokeWidth={2.1} />
            )}
          </div>

          <div className="min-w-0">
            <div className="text-[12.5px] font-medium text-slate-500 dark:text-[#8b95a5]">
              {isOwed ? 'You are owed' : owes ? 'You owe' : 'All settled up'}
            </div>
            <div
              className={`text-[30px] leading-tight font-bold tracking-tight font-mono-num mt-0.5 ${
                isOwed
                  ? 'text-emerald-600 dark:text-[#10b981]'
                  : owes
                  ? 'text-rose-600 dark:text-[#f43f5e]'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {formatCurrency(Math.abs(net), group.currency)}
            </div>
            <div className="text-[12px] text-slate-500 dark:text-[#7c8798] mt-0.5">
              {isOwed
                ? 'others owe you across this group'
                : owes
                ? 'you owe across this group'
                : 'your balance is completely squared'}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-[#1c2330] mt-4 pt-4 grid grid-cols-2 gap-4">
          <div>
            <div className="text-[12px] text-slate-500 dark:text-[#7c8798]">
              You paid
            </div>
            <div className="text-[15.5px] font-semibold text-slate-900 dark:text-[#f1f5f9] font-mono-num mt-0.5">
              {formatCurrency(summary.currentUserPaid, group.currency)}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-slate-500 dark:text-[#7c8798]">
              Your share
            </div>
            <div className="text-[15.5px] font-semibold text-slate-900 dark:text-[#f1f5f9] font-mono-num mt-0.5">
              {formatCurrency(summary.currentUserShare, group.currency)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Suggested settlements Card */}
      <div className="rounded-xl bg-white dark:bg-[#11161f] border border-slate-200 dark:border-[#1e2634] p-5">
        <h3 className="text-[14.5px] font-semibold text-slate-900 dark:text-[#f1f5f9]">
          Suggested settlements
        </h3>
        <p className="text-[12px] text-slate-500 dark:text-[#7c8798] mt-0.5">
          A minimal set of payments to square everyone up.
        </p>

        {summary.suggestedSettlements.length === 0 ? (
          <div className="mt-4 py-4 px-3 rounded-lg bg-slate-50 dark:bg-[#0d121a] border border-slate-200/70 dark:border-[#1b222e] text-center">
            <p className="text-[12.5px] font-medium text-emerald-600 dark:text-[#10b981]">
              Everyone is settled up!
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* User's settlements */}
            {userSuggestions.length > 0 && (
              <div className="space-y-3">
                {userSuggestions.map((s) => {
                  const userIsCreditor = s.toId === group.currentUserId;
                  const otherMember = memberMap[userIsCreditor ? s.fromId : s.toId];

                  return (
                    <div
                      key={`${s.fromId}-${s.toId}`}
                      className="space-y-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar member={otherMember} size="md" />
                        <span className="text-[13.5px] font-medium text-slate-800 dark:text-[#e2e8f0] truncate">
                          {userIsCreditor
                            ? `${otherMember?.name ?? 'Member'} owes you`
                            : `You owe ${otherMember?.name ?? 'Member'}`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pl-0.5">
                        <div
                          className={`inline-flex items-center gap-1.5 text-[14.5px] font-semibold font-mono-num ${
                            userIsCreditor
                              ? 'text-emerald-600 dark:text-[#10b981]'
                              : 'text-rose-600 dark:text-[#f43f5e]'
                          }`}
                        >
                          {userIsCreditor ? (
                            <ArrowDownLeft size={14} />
                          ) : (
                            <ArrowUpRight size={14} />
                          )}
                          <span>
                            {formatCurrency(
                              userIsCreditor ? s.amount : -s.amount,
                              group.currency,
                              { signed: true }
                            )}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onQuickSettle(s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-slate-100 dark:bg-[#171e2b] hover:bg-slate-200 dark:hover:bg-[#1f293a] border border-slate-200 dark:border-[#283347] text-slate-800 dark:text-[#e2e8f0] transition-colors whitespace-nowrap"
                        >
                          <Wallet size={13} className="text-slate-500 dark:text-[#94a3b8]" />
                          <span>Record</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Others in this group */}
            {otherSuggestions.length > 0 && (
              <div
                className={
                  userSuggestions.length > 0
                    ? 'pt-3.5 border-t border-slate-100 dark:border-[#1c2330]'
                    : ''
                }
              >
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-[#64748b] mb-3">
                  Others in this group
                </div>
                <div className="space-y-3.5">
                  {otherSuggestions.map((s) => {
                    const from = memberMap[s.fromId];
                    const to = memberMap[s.toId];
                    return (
                      <div key={`${s.fromId}-${s.toId}`} className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[13px] text-slate-700 dark:text-slate-200 min-w-0">
                          <Avatar member={from} size="sm" />
                          <span className="truncate font-medium">
                            {from?.name}
                          </span>
                          <ArrowRight
                            size={13}
                            className="text-slate-400 dark:text-[#64748b] shrink-0 mx-0.5"
                          />
                          <Avatar member={to} size="sm" />
                          <span className="truncate font-medium">
                            {to?.name}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pl-0.5">
                          <span className="text-[13.5px] font-semibold text-slate-900 dark:text-[#f1f5f9] font-mono-num">
                            {formatCurrency(s.amount, group.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onQuickSettle(s)}
                            className="text-[12.5px] font-medium text-slate-600 dark:text-[#94a3b8] hover:text-blue-600 dark:hover:text-[#60a5fa] transition-colors px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-[#171e2b]"
                          >
                            Settle
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Member balances Card */}
      <div className="rounded-xl bg-white dark:bg-[#11161f] border border-slate-200 dark:border-[#1e2634] p-5">
        <h3 className="text-[14.5px] font-semibold text-slate-900 dark:text-[#f1f5f9]">
          Member balances
        </h3>

        <div className="mt-4 space-y-3.5">
          {sortedBalances.map((member) => {
            const bal = summary.balances[member.id];
            const memberNet = bal?.net ?? 0;
            const isPos = memberNet > 0.005;
            const isNeg = memberNet < -0.005;
            const pct = Math.min(100, (Math.abs(memberNet) / maxAbsBalance) * 100);

            return (
              <div key={member.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar member={member} size="sm" />
                    <span className="text-[13px] font-medium text-slate-800 dark:text-slate-200 truncate">
                      {member.name}
                    </span>
                    {member.id === group.currentUserId && (
                      <span className="text-[11px] text-slate-400 dark:text-[#64748b]">
                        (You)
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[13px] font-semibold font-mono-num shrink-0 ${
                      isPos
                        ? 'text-emerald-600 dark:text-[#10b981]'
                        : isNeg
                        ? 'text-rose-600 dark:text-[#f43f5e]'
                        : 'text-slate-400 dark:text-[#64748b]'
                    }`}
                  >
                    {isPos || isNeg
                      ? formatCurrency(memberNet, group.currency, { signed: true })
                      : formatCurrency(0, group.currency)}
                  </span>
                </div>

                {/* Proportional balance bar */}
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-[#18202c] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isPos
                        ? 'bg-emerald-500 dark:bg-[#10b981]'
                        : isNeg
                        ? 'bg-rose-500 dark:bg-[#f43f5e]'
                        : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    style={{ width: `${Math.max(pct, isPos || isNeg ? 4 : 0)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-[#64748b] font-mono-num">
                  <span>Paid {formatCurrency(bal?.paid ?? 0, group.currency)}</span>
                  <span>Share {formatCurrency(bal?.share ?? 0, group.currency)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
