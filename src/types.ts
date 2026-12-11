export type CurrencyCode = 'USD' | 'JPY' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'INR' | 'CHF';

export type ExpenseCategory =
  | 'groceries'
  | 'dining'
  | 'transport'
  | 'lodging'
  | 'shopping'
  | 'entertainment'
  | 'utilities'
  | 'other';

export type SplitMethod = 'equal' | 'exact' | 'shares' | 'percentage';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Member {
  id: string;
  name: string;
  initials: string;
  color: string; // Hex color for avatar background
}

export interface ExpenseSplit {
  memberId: string;
  /** Raw input value depending on splitMethod:
   * - equal: 1 (included) or 0 (excluded)
   * - exact: amount in the expense's currency
   * - shares: number of shares (e.g. 2, 1, 1.5)
   * - percentage: percentage (0-100)
   */
  value: number;
  /** Resolved amount in the expense's currency */
  amount: number;
}

export interface Expense {
  id: string;
  kind: 'expense';
  title: string;
  amount: number; // In expense currency
  currency: CurrencyCode;
  /** Conversion multiplier to group base currency (e.g. 1 / 150 for JPY -> USD) */
  exchangeRate: number;
  category: ExpenseCategory;
  paidById: string;
  date: string; // ISO YYYY-MM-DD
  splitMethod: SplitMethod;
  splits: ExpenseSplit[];
  notes?: string;
  createdAt: number;
}

export interface Settlement {
  id: string;
  kind: 'settlement';
  fromId: string; // Payer
  toId: string;   // Recipient
  amount: number; // In settlement currency
  currency: CurrencyCode;
  exchangeRate: number; // Conversion multiplier to group base currency
  date: string; // ISO YYYY-MM-DD
  notes?: string;
  createdAt: number;
}

export type ActivityItem = Expense | Settlement;

export interface Group {
  id: string;
  name: string;
  description: string;
  currency: CurrencyCode;
  currentUserId: string;
  members: Member[];
  activities: ActivityItem[];
}

export interface SuggestedSettlement {
  fromId: string;
  toId: string;
  amount: number; // In group base currency
}

export interface MemberBalanceSummary {
  memberId: string;
  paid: number;
  share: number;
  settlementsPaid: number;
  settlementsReceived: number;
  net: number; // Positive = is owed, Negative = owes
}

export interface GroupSummary {
  totalSpent: number;
  expenseCount: number;
  settlementCount: number;
  balances: Record<string, MemberBalanceSummary>;
  suggestedSettlements: SuggestedSettlement[];
  currentUserNet: number;
  currentUserPaid: number;
  currentUserShare: number;
}
