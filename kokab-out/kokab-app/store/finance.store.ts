// store/finance.store.ts
import { create } from 'zustand';
import { VisibilityMode } from '../shared/types/privacy';

export type TransactionType = 'expense' | 'income' | 'debt' | 'saving';
export type TransactionCategory =
  | 'food' | 'transport' | 'housing' | 'health' | 'education'
  | 'entertainment' | 'shopping' | 'salary' | 'freelance' | 'other';

export interface Transaction {
  id: string;
  type: TransactionType;
  category: TransactionCategory;
  title: string;
  amount: number;
  date: string;
  time: string;
  visibility: VisibilityMode;
  ownerId: string;
  note?: string;
}

export interface SavingGoal {
  id: string;
  title: string;
  target: number;
  current: number;
  deadline?: string;
  icon: string;
}

interface FinanceState {
  transactions: Transaction[];
  savingGoals: SavingGoal[];
  monthlyIncome: number;
  selectedTab: 'expense' | 'income' | 'debt' | 'saving' | 'goals';

  setSelectedTab: (tab: FinanceState['selectedTab']) => void;
  addTransaction: (t: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  getTotalByType: (type: TransactionType) => number;
  setTransactions: (transactions: Transaction[]) => void;
  setSavingGoals: (goals: SavingGoal[]) => void;
  clearAll: () => void;
}

export const useFinanceStore = create<FinanceState>((set, get) => ({
  transactions: [],
  savingGoals: [],
  monthlyIncome: 0,
  selectedTab: 'expense',

  setSelectedTab: (tab) => set({ selectedTab: tab }),
  setTransactions: (transactions) => set({ transactions }),
  setSavingGoals: (savingGoals) => set({ savingGoals }),
  clearAll: () => set({ transactions: [], savingGoals: [], monthlyIncome: 0 }),

  addTransaction: (t) =>
    set((state) => ({
      transactions: [{ ...t, id: Date.now().toString() }, ...state.transactions],
    })),

  deleteTransaction: (id) =>
    set((state) => ({
      transactions: state.transactions.filter((t) => t.id !== id),
    })),

  getTotalByType: (type) => {
    const { transactions } = get();
    return transactions
      .filter((t) => t.type === type)
      .reduce((sum, t) => sum + t.amount, 0);
  },
}));
