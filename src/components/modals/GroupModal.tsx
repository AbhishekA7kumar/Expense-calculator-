import React, { useEffect, useState } from 'react';
import {
  Download,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { CurrencyCode, Group, Member } from '../../types';
import {
  AVATAR_PALETTE,
  CURRENCIES,
  formatCurrency,
  getInitials,
} from '../../utils/finance';
import { Avatar } from '../Avatar';

interface GroupModalProps {
  isOpen: boolean;
  mode: 'create' | 'settings';
  group: Group | null;
  canDeleteGroup: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    description: string;
    currency: CurrencyCode;
    currentUserId: string;
    members: Member[];
  }) => void;
  onDeleteGroup?: (groupId: string) => void;
  onResetDemo?: () => void;
}

export const GroupModal: React.FC<GroupModalProps> = ({
  isOpen,
  mode,
  group,
  canDeleteGroup,
  onClose,
  onSave,
  onDeleteGroup,
  onResetDemo,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [members, setMembers] = useState<Member[]>([]);
  const [currentUserId, setCurrentUserId] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setConfirmDelete(false);
    setConfirmReset(false);
    setNewMemberName('');

    if (mode === 'settings' && group) {
      setName(group.name);
      setDescription(group.description);
      setCurrency(group.currency);
      setMembers(group.members);
      setCurrentUserId(group.currentUserId);
    } else {
      const youId = `m-${Date.now()}-1`;
      const friendId = `m-${Date.now()}-2`;
      setName('');
      setDescription('');
      setCurrency('INR');
      setMembers([
        { id: youId, name: 'Alex Chen', initials: 'AC', color: AVATAR_PALETTE[0] },
        { id: friendId, name: 'Sam Rivera', initials: 'SR', color: AVATAR_PALETTE[2] },
      ]);
      setCurrentUserId(youId);
    }
  }, [isOpen, mode, group]);

  if (!isOpen) return null;

  const isMemberUsedInActivities = (memberId: string): boolean => {
    if (mode !== 'settings' || !group) return false;
    return group.activities.some((a) =>
      a.kind === 'expense'
        ? a.paidById === memberId ||
          a.splits.some((s) => s.memberId === memberId && s.amount > 0)
        : a.fromId === memberId || a.toId === memberId
    );
  };

  const handleAddMember = () => {
    const trimmed = newMemberName.trim();
    if (!trimmed) return;
    const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const color = AVATAR_PALETTE[members.length % AVATAR_PALETTE.length];
    const next: Member = {
      id,
      name: trimmed,
      initials: getInitials(trimmed),
      color,
    };
    setMembers((prev) => [...prev, next]);
    if (!currentUserId) setCurrentUserId(id);
    setNewMemberName('');
  };

  const handleRemoveMember = (id: string) => {
    if (members.length <= 2) {
      setError('A group needs at least 2 members.');
      return;
    }
    if (isMemberUsedInActivities(id)) {
      setError('Cannot remove a member who is part of existing expenses or settlements.');
      return;
    }
    const next = members.filter((m) => m.id !== id);
    setMembers(next);
    if (currentUserId === id && next[0]) {
      setCurrentUserId(next[0].id);
    }
    setError('');
  };

  const handleExportCsv = () => {
    if (!group) return;
    const memberName = (id: string) =>
      group.members.find((m) => m.id === id)?.name ?? id;

    const rows = [
      ['Date', 'Type', 'Title / Parties', 'Category', 'Paid By / From', 'Amount', 'Currency', `Base (${group.currency})`, 'Notes'],
      ...group.activities.map((a) => {
        if (a.kind === 'expense') {
          return [
            a.date,
            'Expense',
            a.title,
            a.category,
            memberName(a.paidById),
            String(a.amount),
            a.currency,
            formatCurrency(a.amount * a.exchangeRate, group.currency),
            a.notes ?? '',
          ];
        }
        return [
          a.date,
          'Settlement',
          `${memberName(a.fromId)} -> ${memberName(a.toId)}`,
          'settlement',
          memberName(a.fromId),
          String(a.amount),
          a.currency,
          formatCurrency(a.amount * a.exchangeRate, group.currency),
          a.notes ?? '',
        ];
      }),
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${group.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-expenses.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a group name.');
      return;
    }
    if (members.length < 2) {
      setError('Please add at least 2 members.');
      return;
    }
    onSave({
      name: name.trim(),
      description: description.trim(),
      currency,
      currentUserId: currentUserId || members[0].id,
      members,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#11161f] border border-slate-200 dark:border-[#222b3a] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#1c2330]">
          <h2
            id="group-modal-title"
            className="text-[16px] font-semibold text-slate-900 dark:text-[#f1f5f9]"
          >
            {mode === 'create' ? 'Create new group' : 'Group settings'}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Group name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Weekend in Lisbon"
                className="w-full px-3.5 py-2.5 text-[14px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
                Base currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2.5 text-[13.5px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {code} ({CURRENCIES[code].symbol.trim()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-slate-600 dark:text-[#94a3b8] mb-1.5">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of the trip or shared household..."
              className="w-full px-3.5 py-2 text-[13.5px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Members */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[12px] font-medium text-slate-600 dark:text-[#94a3b8]">
                Members ({members.length})
              </label>
              <span className="text-[11px] text-slate-400 dark:text-[#64748b]">
                Select who “You” are
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#1e2634] divide-y divide-slate-100 dark:divide-[#19212e] bg-slate-50/50 dark:bg-[#0d121a] max-h-48 overflow-y-auto">
              {members.map((m) => {
                const isYou = m.id === currentUserId;
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                      <input
                        type="radio"
                        name="active-user"
                        checked={isYou}
                        onChange={() => setCurrentUserId(m.id)}
                        className="accent-blue-600 cursor-pointer"
                      />
                      <Avatar member={m} size="sm" />
                      <span className="text-[13.5px] font-medium text-slate-800 dark:text-slate-200 truncate">
                        {m.name}
                      </span>
                      {isYou && (
                        <span className="text-[11px] font-medium text-blue-600 dark:text-[#60a5fa]">
                          You
                        </span>
                      )}
                    </label>

                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      aria-label={`Remove ${m.name}`}
                      className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2 mt-2.5">
              <input
                type="text"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMember();
                  }
                }}
                placeholder="Add member name..."
                className="flex-1 px-3 py-2 text-[13px] rounded-lg bg-slate-50 dark:bg-[#0b0f16] border border-slate-200 dark:border-[#232c3b] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleAddMember}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12.5px] font-medium bg-slate-100 dark:bg-[#171e2b] hover:bg-slate-200 dark:hover:bg-[#1f293a] border border-slate-200 dark:border-[#283347] text-slate-800 dark:text-slate-200 transition-colors"
              >
                <UserPlus size={14} />
                <span>Add</span>
              </button>
            </div>
          </div>

          {mode === 'settings' && group && (
            <div className="pt-3 border-t border-slate-200 dark:border-[#1c2330] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium bg-slate-100 dark:bg-[#171e2b] hover:bg-slate-200 dark:hover:bg-[#1f293a] border border-slate-200 dark:border-[#283347] text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Download size={13} />
                  <span>Export CSV</span>
                </button>

                {onResetDemo && (
                  confirmReset ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-slate-500 dark:text-slate-400">
                        Restore sample data?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onResetDemo();
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded text-[12px] font-medium bg-amber-600 text-white hover:bg-amber-500"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-2 py-1 rounded text-[12px] text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#171e2b] transition-colors"
                    >
                      <RotateCcw size={13} />
                      <span>Reset demo data</span>
                    </button>
                  )
                )}
              </div>

              {canDeleteGroup && onDeleteGroup && (
                <div className="flex items-center justify-between pt-2">
                  {confirmDelete ? (
                    <div className="w-full flex items-center justify-between gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
                      <span className="text-[12px] text-rose-700 dark:text-rose-300">
                        Delete “{group.name}” permanently?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onDeleteGroup(group.id)}
                          className="px-2.5 py-1 rounded text-[12px] font-medium bg-rose-600 text-white hover:bg-rose-500"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-2 py-1 rounded text-[12px] text-slate-600 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      <Trash2 size={13} />
                      <span>Delete group</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-medium bg-[#3b82f6] hover:bg-[#2563eb] text-white transition-colors"
            >
              {mode === 'create' ? (
                <>
                  <Plus size={15} />
                  <span>Create group</span>
                </>
              ) : (
                <span>Save settings</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
