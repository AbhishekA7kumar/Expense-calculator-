import React from 'react';
import {
  Building2,
  Handshake,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Ticket,
  TrainFront,
  Utensils,
  Zap,
} from 'lucide-react';
import { ExpenseCategory } from '../types';

export const CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; bgClass: string; iconClass: string }
> = {
  groceries: {
    label: 'Groceries',
    bgClass: 'bg-teal-50 dark:bg-[#102624]',
    iconClass: 'text-teal-600 dark:text-[#2dd4bf]',
  },
  dining: {
    label: 'Dining',
    bgClass: 'bg-orange-50 dark:bg-[#271911]',
    iconClass: 'text-orange-600 dark:text-[#fb923c]',
  },
  transport: {
    label: 'Transport',
    bgClass: 'bg-blue-50 dark:bg-[#111f35]',
    iconClass: 'text-blue-600 dark:text-[#60a5fa]',
  },
  lodging: {
    label: 'Lodging',
    bgClass: 'bg-indigo-50 dark:bg-[#171b33]',
    iconClass: 'text-indigo-600 dark:text-[#818cf8]',
  },
  shopping: {
    label: 'Shopping',
    bgClass: 'bg-amber-50 dark:bg-[#251f10]',
    iconClass: 'text-amber-600 dark:text-[#fbbf24]',
  },
  entertainment: {
    label: 'Entertainment',
    bgClass: 'bg-pink-50 dark:bg-[#281524]',
    iconClass: 'text-pink-600 dark:text-[#f472b6]',
  },
  utilities: {
    label: 'Utilities',
    bgClass: 'bg-cyan-50 dark:bg-[#0f232b]',
    iconClass: 'text-cyan-600 dark:text-[#22d3ee]',
  },
  other: {
    label: 'Other',
    bgClass: 'bg-slate-100 dark:bg-[#18202c]',
    iconClass: 'text-slate-600 dark:text-slate-400',
  },
};

export const CategoryIcon: React.FC<{
  category: ExpenseCategory | 'settlement';
  size?: 'sm' | 'md';
}> = ({ category, size = 'md' }) => {
  const boxClass = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-9 h-9 rounded-lg';
  const iconSize = size === 'sm' ? 15 : 16;

  if (category === 'settlement') {
    return (
      <div
        className={`${boxClass} shrink-0 flex items-center justify-center bg-emerald-100 dark:bg-[#103226] text-emerald-600 dark:text-[#10b981]`}
      >
        <Handshake size={iconSize} strokeWidth={2} />
      </div>
    );
  }

  const meta = CATEGORY_META[category] ?? CATEGORY_META.other;

  const renderIcon = () => {
    switch (category) {
      case 'groceries':
        return <ShoppingCart size={iconSize} strokeWidth={1.9} />;
      case 'dining':
        return <Utensils size={iconSize} strokeWidth={1.9} />;
      case 'transport':
        return <TrainFront size={iconSize} strokeWidth={1.9} />;
      case 'lodging':
        return <Building2 size={iconSize} strokeWidth={1.9} />;
      case 'shopping':
        return <ShoppingBag size={iconSize} strokeWidth={1.9} />;
      case 'entertainment':
        return <Ticket size={iconSize} strokeWidth={1.9} />;
      case 'utilities':
        return <Zap size={iconSize} strokeWidth={1.9} />;
      default:
        return <Receipt size={iconSize} strokeWidth={1.9} />;
    }
  };

  return (
    <div
      className={`${boxClass} shrink-0 flex items-center justify-center ${meta.bgClass} ${meta.iconClass}`}
    >
      {renderIcon()}
    </div>
  );
};
