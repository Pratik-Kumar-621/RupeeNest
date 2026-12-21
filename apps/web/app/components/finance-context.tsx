"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { runGraphQLQuery } from "@/store/queries/graphql-client";
import { useAuth } from "./auth-provider";

export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER";
export type Transaction = {
  id: string;
  accountId: string;
  destinationAccountId: string | null;
  categoryId: string | null;
  type: TransactionType;
  amount: string;
  currency: string;
  description: string | null;
  notes: string | null;
  merchant: string | null;
  transactionDate: string;
};

export type Account = {
  id: string;
  name: string;
  type: "CASH" | "BANK" | "UPI" | "CREDIT_CARD" | "WALLET" | "OTHER";
  institutionName: string | null;
  accountNumberLast4: string | null;
  currency: string;
  openingBalance: string;
  creditLimit: string | null;
  color: string | null;
  icon: string | null;
  isDefault: boolean;
  isArchived: boolean;
  includeInNetWorth: boolean;
  balance: string;
  isLiability: boolean;
};

export type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  systemKey: string | null;
  description: string | null;
  icon: string | null;
  color: string | null;
  isSystem: boolean;
  isActive: boolean;
};

export type Budget = {
  id: string;
  categoryId: string | null;
  name: string;
  amount: string;
  currency: string;
  period: "WEEKLY" | "MONTHLY" | "YEARLY" | "CUSTOM";
  startDate: string;
  endDate: string | null;
  rolloverEnabled: boolean;
  isActive: boolean;
};

export type BudgetProgress = {
  budgetId: string;
  spentAmount: string;
  remainingAmount: string;
  percentageUsed: number;
  isExceeded: boolean;
};

export type UserPreference = {
  baseCurrency: string;
  timezone: string;
  locale: string;
  dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
  theme: "LIGHT" | "DARK" | "SYSTEM";
  weekStartDay: number;
  notificationsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  pushNotificationsEnabled: boolean;
  budgetAlertsEnabled: boolean;
  recurringRemindersEnabled: boolean;
  biometricEnabled: boolean;
};

export type TransactionInput = Omit<Transaction, "id">;
export type BudgetInput = Omit<Budget, "id" | "isActive">;

type FinanceContextValue = {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  budgets: Budget[];
  budgetProgress: Record<string, BudgetProgress>;
  preferences: UserPreference;
  loading: boolean;
  refreshing: boolean;
  loadingMoreTransactions: boolean;
  hasMoreTransactions: boolean;
  saving: boolean;
  error: string | null;
  toast: { message: string; kind: "success" | "error" } | null;
  refresh: () => Promise<void>;
  loadMoreTransactions: () => Promise<void>;
  createTransaction: (input: TransactionInput) => Promise<void>;
  updateTransaction: (id: string, input: Partial<TransactionInput>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  createBudget: (input: BudgetInput) => Promise<void>;
  updateBudget: (id: string, input: Partial<BudgetInput>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  createAccount: (input: Record<string, unknown>) => Promise<void>;
  archiveAccount: (id: string) => Promise<void>;
  createCategory: (input: Record<string, unknown>) => Promise<void>;
  updateProfile: (input: Record<string, unknown>) => Promise<void>;
  updatePreferences: (input: Partial<UserPreference>) => Promise<void>;
};

const emptyPreferences: UserPreference = {
  baseCurrency: "INR",
  timezone: "Asia/Kolkata",
  locale: "en-IN",
  dateFormat: "DD/MM/YYYY",
  theme: "SYSTEM",
  weekStartDay: 1,
  notificationsEnabled: true,
  emailNotificationsEnabled: true,
  pushNotificationsEnabled: true,
  budgetAlertsEnabled: true,
  recurringRemindersEnabled: true,
  biometricEnabled: false,
};

const FinanceContext = createContext<FinanceContextValue | null>(null);

const workspaceQuery = `
  query RupeeNestWorkspace {
    getTransactions(pagination: { limit: 100 }, filter: { sortBy: transactionDate, sortOrder: DESC }) {
      nodes { id accountId destinationAccountId categoryId type amount currency description notes merchant transactionDate }
      pageInfo { hasNextPage endCursor }
    }
    getAccounts(pagination: { limit: 100 }) {
      nodes { id name type institutionName accountNumberLast4 currency openingBalance creditLimit color icon isDefault isArchived includeInNetWorth balance isLiability }
    }
    getCategories(pagination: { limit: 100 }) {
      nodes { id name type systemKey description icon color isSystem isActive }
    }
    getBudgets(pagination: { limit: 100 }) {
      nodes { id categoryId name amount currency period startDate endDate rolloverEnabled isActive }
    }
    getUserPreference {
      baseCurrency timezone locale dateFormat theme weekStartDay notificationsEnabled emailNotificationsEnabled
      pushNotificationsEnabled budgetAlertsEnabled recurringRemindersEnabled biometricEnabled
    }
  }
`;

const budgetProgressQuery = `
  query BudgetProgress($id: ID!) {
    getBudgetProgress(id: $id) { budget { id } spentAmount remainingAmount percentageUsed isExceeded }
  }
`;

const moreTransactionsQuery = `
  query MoreTransactions($cursor: ID!) {
    getTransactions(pagination: { limit: 100, cursor: $cursor }, filter: { sortBy: transactionDate, sortOrder: DESC }) {
      nodes { id accountId destinationAccountId categoryId type amount currency description notes merchant transactionDate }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

const mutations = {
  createTransaction: `mutation CreateTransaction($input: TransactionInput!) { createTransaction(input: $input) { id } }`,
  updateTransaction: `mutation UpdateTransaction($id: ID!, $input: TransactionUpdateInput!) { updateTransaction(id: $id, input: $input) { id } }`,
  deleteTransaction: `mutation DeleteTransaction($id: ID!) { deleteTransaction(id: $id) }`,
  createBudget: `mutation CreateBudget($input: BudgetInput!) { createBudget(input: $input) { id } }`,
  updateBudget: `mutation UpdateBudget($id: ID!, $input: BudgetUpdateInput!) { updateBudget(id: $id, input: $input) { id } }`,
  deleteBudget: `mutation DeleteBudget($id: ID!) { deleteBudget(id: $id) }`,
  createAccount: `mutation CreateAccount($input: AccountInput!) { createAccount(input: $input) { id } }`,
  archiveAccount: `mutation ArchiveAccount($id: ID!) { archiveAccount(id: $id) { id } }`,
  createCategory: `mutation CreateCategory($input: CategoryInput!) { createCategory(input: $input) { id } }`,
  updateProfile: `mutation UpdateProfile($input: ProfileUpdateInput!) { updateProfile(input: $input) { id } }`,
  updatePreferences: `mutation UpdateUserPreference($input: PreferenceUpdateInput!) { updateUserPreference(input: $input) { baseCurrency timezone locale dateFormat theme weekStartDay notificationsEnabled emailNotificationsEnabled pushNotificationsEnabled budgetAlertsEnabled recurringRemindersEnabled biometricEnabled } }`,
};

type WorkspaceData = {
  getTransactions: { nodes: Transaction[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } };
  getAccounts: { nodes: Account[] };
  getCategories: { nodes: Category[] };
  getBudgets: { nodes: Budget[] };
  getUserPreference: UserPreference;
};

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [budgetProgress, setBudgetProgress] = useState<Record<string, BudgetProgress>>({});
  const [preferences, setPreferences] = useState<UserPreference>(emptyPreferences);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMoreTransactions, setLoadingMoreTransactions] = useState(false);
  const [hasMoreTransactions, setHasMoreTransactions] = useState(false);
  const [transactionCursor, setTransactionCursor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<FinanceContextValue["toast"]>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const data = await runGraphQLQuery<WorkspaceData>(workspaceQuery);
      const nextBudgets = data.getBudgets.nodes;
      const progressRows = await Promise.all(
        nextBudgets.map(async (budget) => {
          try {
            const result = await runGraphQLQuery<{
              getBudgetProgress: {
                budget: { id: string };
                spentAmount: string;
                remainingAmount: string;
                percentageUsed: number;
                isExceeded: boolean;
              };
            }>(budgetProgressQuery, { id: budget.id });
            return {
              budgetId: budget.id,
              spentAmount: result.getBudgetProgress.spentAmount,
              remainingAmount: result.getBudgetProgress.remainingAmount,
              percentageUsed: result.getBudgetProgress.percentageUsed,
              isExceeded: result.getBudgetProgress.isExceeded,
            };
          } catch {
            return null;
          }
        }),
      );
      setTransactions(data.getTransactions.nodes);
      setHasMoreTransactions(data.getTransactions.pageInfo.hasNextPage);
      setTransactionCursor(data.getTransactions.pageInfo.endCursor);
      setAccounts(data.getAccounts.nodes);
      setCategories(data.getCategories.nodes);
      setBudgets(nextBudgets);
      setBudgetProgress(
        Object.fromEntries(
          progressRows.filter((row): row is BudgetProgress => row !== null).map((row) => [row.budgetId, row]),
        ),
      );
      setPreferences({ ...emptyPreferences, ...data.getUserPreference });
      setError(null);
    } catch (loadError) {
      setError(messageFrom(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  const loadMoreTransactions = useCallback(async () => {
    if (!user || !hasMoreTransactions || !transactionCursor || loadingMoreTransactions) return;
    setLoadingMoreTransactions(true);
    try {
      const result = await runGraphQLQuery<{
        getTransactions: {
          nodes: Transaction[];
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
        };
      }>(moreTransactionsQuery, { cursor: transactionCursor });
      setTransactions((current) => {
        const knownIds = new Set(current.map((transaction) => transaction.id));
        return [...current, ...result.getTransactions.nodes.filter((transaction) => !knownIds.has(transaction.id))];
      });
      setHasMoreTransactions(result.getTransactions.pageInfo.hasNextPage);
      setTransactionCursor(result.getTransactions.pageInfo.endCursor);
    } catch (loadError) {
      setToast({ message: messageFrom(loadError), kind: "error" });
    } finally {
      setLoadingMoreTransactions(false);
    }
  }, [user, hasMoreTransactions, transactionCursor, loadingMoreTransactions]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const mutate = useCallback(
    async (query: string, variables: Record<string, unknown>, successMessage: string) => {
      setSaving(true);
      try {
        await runGraphQLQuery(query, variables);
        await refresh();
        setToast({ message: successMessage, kind: "success" });
      } catch (mutationError) {
        const errorMessage = messageFrom(mutationError);
        setToast({ message: errorMessage, kind: "error" });
        throw mutationError;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  const value = useMemo<FinanceContextValue>(
    () => ({
      transactions,
      accounts: accounts.filter((account) => !account.isArchived),
      categories: categories.filter((category) => category.isActive),
      budgets: budgets.filter((budget) => budget.isActive),
      budgetProgress,
      preferences,
      loading,
      refreshing,
      loadingMoreTransactions,
      hasMoreTransactions,
      saving,
      error,
      toast,
      refresh,
      loadMoreTransactions,
      createTransaction: (input) => mutate(mutations.createTransaction, { input }, "Transaction saved."),
      updateTransaction: (id, input) => mutate(mutations.updateTransaction, { id, input }, "Transaction updated."),
      deleteTransaction: (id) => mutate(mutations.deleteTransaction, { id }, "Transaction deleted."),
      createBudget: (input) => mutate(mutations.createBudget, { input }, "Budget created."),
      updateBudget: (id, input) => mutate(mutations.updateBudget, { id, input }, "Budget updated."),
      deleteBudget: (id) => mutate(mutations.deleteBudget, { id }, "Budget deleted."),
      createAccount: (input) => mutate(mutations.createAccount, { input }, "Account added."),
      archiveAccount: (id) => mutate(mutations.archiveAccount, { id }, "Account archived."),
      createCategory: (input) => mutate(mutations.createCategory, { input }, "Category added."),
      updateProfile: (input) => mutate(mutations.updateProfile, { input }, "Profile updated."),
      updatePreferences: async (input) => {
        await mutate(mutations.updatePreferences, { input }, "Preferences saved.");
      },
    }),
    [
      transactions,
      accounts,
      categories,
      budgets,
      budgetProgress,
      preferences,
      loading,
      refreshing,
      loadingMoreTransactions,
      hasMoreTransactions,
      saving,
      error,
      toast,
      refresh,
      loadMoreTransactions,
      mutate,
    ],
  );

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  return (
    <FinanceContext.Provider value={value}>
      <MotionConfig reducedMotion="user">
        {children}
        <div className="toastViewport" aria-live="polite" aria-atomic="true">
          <AnimatePresence>
            {toast && (
              <motion.div
                key={`${toast.kind}-${toast.message}`}
                className={`toast toast${toast.kind === "success" ? "Success" : "Error"}`}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                role={toast.kind === "error" ? "alert" : "status"}
              >
                <span className="toastMark">{toast.kind === "success" ? "✓" : "!"}</span>
                {toast.message}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const value = useContext(FinanceContext);
  if (!value) throw new Error("useFinance must be used within FinanceProvider");
  return value;
}
