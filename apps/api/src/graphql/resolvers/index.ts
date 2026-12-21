import { GraphQLError, GraphQLScalarType, Kind } from "graphql";
import { requireAuthenticatedUser, type GraphQLContext } from "../context.js";
import * as accountService from "../../modules/account/account.service.js";
import * as budgetService from "../../modules/budget/budget.service.js";
import * as categoryService from "../../modules/category/category.service.js";
import * as preferenceService from "../../modules/preference/preference.service.js";
import * as recurringService from "../../modules/recurring-transaction/recurring-transaction.service.js";
import * as tagService from "../../modules/tag/tag.service.js";
import * as transactionService from "../../modules/transaction/transaction.service.js";
import * as userService from "../../modules/user/user.service.js";
import * as aiService from "../../modules/ai/ai.service.js";

type PageInput = { limit?: number | null; cursor?: string | null };
type TransactionFilterInput = {
  accountId?: string | null;
  categoryId?: string | null;
  type?: "INCOME" | "EXPENSE" | "TRANSFER" | null;
  startDate?: Date | null;
  endDate?: Date | null;
  search?: string | null;
  minAmount?: string | null;
  maxAmount?: string | null;
  tags?: string[] | null;
  sortBy?: "transactionDate" | "amount" | "createdAt" | null;
  sortOrder?: "ASC" | "DESC" | null;
};
type RowWithId = {
  id: string;
  userId?: string;
  type?: string;
  balance?: string;
  isLiability?: boolean;
  transactionId?: string;
  tagId?: string;
};

const DateTime = new GraphQLScalarType<Date, string>({
  name: "DateTime",
  serialize(value) {
    const date = value instanceof Date ? value : new Date(String(value));
    if (Number.isNaN(date.getTime()))
      throw new GraphQLError("Invalid DateTime value");
    return date.toISOString();
  },
  parseValue(value) {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime()))
      throw new GraphQLError("DateTime must be a valid ISO date string");
    return date;
  },
  parseLiteral(ast) {
    if (ast.kind !== Kind.STRING)
      throw new GraphQLError("DateTime must be a string");
    const date = new Date(ast.value);
    if (Number.isNaN(date.getTime()))
      throw new GraphQLError("DateTime must be a valid ISO date string");
    return date;
  },
});

export const resolvers = {
  DateTime,
  Query: {
    getCurrentUser: (_: unknown, __: unknown, context: GraphQLContext) =>
      userService.getCurrentUser(requireAuthenticatedUser(context).id),
    getUserProfile: (
      _: unknown,
      args: { userId?: string | null },
      context: GraphQLContext,
    ) =>
      userService.getUserProfile(
        requireAuthenticatedUser(context).id,
        args.userId,
      ),
    getUserPreference: (_: unknown, __: unknown, context: GraphQLContext) =>
      preferenceService.getUserPreference(requireAuthenticatedUser(context).id),
    getAccount: (_: unknown, args: { id: string }, context: GraphQLContext) =>
      accountService.accountWithBalance(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    getAccounts: (
      _: unknown,
      args: { pagination?: PageInput | null; includeArchived?: boolean | null },
      context: GraphQLContext,
    ) =>
      accountService.getAccounts(requireAuthenticatedUser(context).id, {
        ...args.pagination,
        includeArchived: args.includeArchived,
      }),
    getCategory: (_: unknown, args: { id: string }, context: GraphQLContext) =>
      categoryService.getCategory(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    getCategories: (
      _: unknown,
      args: {
        pagination?: PageInput | null;
        type?: "INCOME" | "EXPENSE" | null;
        includeInactive?: boolean | null;
      },
      context: GraphQLContext,
    ) =>
      categoryService.getCategories(requireAuthenticatedUser(context).id, {
        ...args.pagination,
        type: args.type,
        includeInactive: args.includeInactive,
      }),
    getTransaction: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      transactionService.getTransaction(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    getTransactions: (
      _: unknown,
      args: {
        pagination?: PageInput | null;
        filter?: TransactionFilterInput | null;
      },
      context: GraphQLContext,
    ) =>
      transactionService.getTransactions(requireAuthenticatedUser(context).id, {
        ...args.filter,
        ...args.pagination,
      }),
    getTransactionsByAccount: (
      _: unknown,
      args: {
        accountId: string;
        pagination?: PageInput | null;
        filter?: TransactionFilterInput | null;
      },
      context: GraphQLContext,
    ) =>
      transactionService.getTransactionsByAccount(
        requireAuthenticatedUser(context).id,
        args.accountId,
        { ...args.filter, ...args.pagination },
      ),
    getTransactionsByCategory: (
      _: unknown,
      args: {
        categoryId: string;
        pagination?: PageInput | null;
        filter?: TransactionFilterInput | null;
      },
      context: GraphQLContext,
    ) =>
      transactionService.getTransactionsByCategory(
        requireAuthenticatedUser(context).id,
        args.categoryId,
        { ...args.filter, ...args.pagination },
      ),
    getTransactionsByDateRange: (
      _: unknown,
      args: {
        startDate: Date;
        endDate: Date;
        pagination?: PageInput | null;
        filter?: TransactionFilterInput | null;
      },
      context: GraphQLContext,
    ) =>
      transactionService.getTransactionsByDateRange(
        requireAuthenticatedUser(context).id,
        args.startDate,
        args.endDate,
        { ...args.filter, ...args.pagination },
      ),
    getTransactionAttachments: (
      _: unknown,
      args: { transactionId: string },
      context: GraphQLContext,
    ) =>
      transactionService.getTransactionAttachments(
        requireAuthenticatedUser(context).id,
        args.transactionId,
      ),
    getTransactionTags: (
      _: unknown,
      args: { transactionId: string },
      context: GraphQLContext,
    ) =>
      transactionService.getTransactionTags(
        requireAuthenticatedUser(context).id,
        args.transactionId,
      ),
    getBudget: (_: unknown, args: { id: string }, context: GraphQLContext) =>
      budgetService.getBudget(requireAuthenticatedUser(context).id, args.id),
    getBudgets: (
      _: unknown,
      args: { pagination?: PageInput | null; includeInactive?: boolean | null },
      context: GraphQLContext,
    ) =>
      budgetService.getBudgets(requireAuthenticatedUser(context).id, {
        ...args.pagination,
        includeInactive: args.includeInactive,
      }),
    getBudgetProgress: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      budgetService.getBudgetProgress(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    getRecurringTransaction: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      recurringService.getRecurringTransaction(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    getRecurringTransactions: (
      _: unknown,
      args: { pagination?: PageInput | null; includeInactive?: boolean | null },
      context: GraphQLContext,
    ) =>
      recurringService.getRecurringTransactions(
        requireAuthenticatedUser(context).id,
        { ...args.pagination, includeInactive: args.includeInactive },
      ),
    getTags: (
      _: unknown,
      args: { pagination?: PageInput | null },
      context: GraphQLContext,
    ) =>
      tagService.getTags(
        requireAuthenticatedUser(context).id,
        args.pagination ?? {},
      ),
  },
  Mutation: {
    updateProfile: (
      _: unknown,
      args: {
        input: {
          displayName?: string | null;
          photoUrl?: string | null;
          phoneNumber?: string | null;
        };
      },
      context: GraphQLContext,
    ) =>
      userService.updateProfile(requireAuthenticatedUser(context), args.input),
    deactivateAccount: (_: unknown, __: unknown, context: GraphQLContext) =>
      userService.deactivateAccount(requireAuthenticatedUser(context).id),
    updateUserPreference: (
      _: unknown,
      args: { input: unknown },
      context: GraphQLContext,
    ) =>
      preferenceService.updateUserPreference(
        requireAuthenticatedUser(context).id,
        args.input,
      ),
    createAccount: (
      _: unknown,
      args: { input: unknown },
      context: GraphQLContext,
    ) =>
      accountService.createAccount(
        requireAuthenticatedUser(context).id,
        args.input,
      ),
    updateAccount: (
      _: unknown,
      args: { id: string; input: unknown },
      context: GraphQLContext,
    ) =>
      accountService.updateAccount(
        requireAuthenticatedUser(context).id,
        args.id,
        args.input,
      ),
    archiveAccount: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      accountService.archiveAccount(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    restoreAccount: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      accountService.restoreAccount(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    deleteAccount: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      accountService.deleteAccount(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    createCategory: (
      _: unknown,
      args: { input: unknown },
      context: GraphQLContext,
    ) =>
      categoryService.createCategory(
        requireAuthenticatedUser(context).id,
        args.input,
      ),
    updateCategory: (
      _: unknown,
      args: { id: string; input: unknown },
      context: GraphQLContext,
    ) =>
      categoryService.updateCategory(
        requireAuthenticatedUser(context).id,
        args.id,
        args.input,
      ),
    deactivateCategory: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      categoryService.deactivateCategory(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    activateCategory: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      categoryService.activateCategory(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    deleteCategory: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      categoryService.deleteCategory(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    createTransaction: (
      _: unknown,
      args: { input: unknown },
      context: GraphQLContext,
    ) =>
      transactionService.createTransaction(
        requireAuthenticatedUser(context).id,
        args.input,
      ),
    updateTransaction: (
      _: unknown,
      args: { id: string; input: unknown },
      context: GraphQLContext,
    ) =>
      transactionService.updateTransaction(
        requireAuthenticatedUser(context).id,
        args.id,
        args.input,
      ),
    deleteTransaction: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      transactionService.deleteTransaction(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    addTransactionAttachment: (
      _: unknown,
      args: { input: unknown },
      context: GraphQLContext,
    ) =>
      transactionService.addTransactionAttachment(
        requireAuthenticatedUser(context).id,
        args.input,
      ),
    deleteTransactionAttachment: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      transactionService.deleteTransactionAttachment(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    addTagToTransaction: (
      _: unknown,
      args: { transactionId: string; tagId: string },
      context: GraphQLContext,
    ) =>
      transactionService.addTagToTransaction(
        requireAuthenticatedUser(context).id,
        args.transactionId,
        args.tagId,
      ),
    removeTagFromTransaction: (
      _: unknown,
      args: { transactionId: string; tagId: string },
      context: GraphQLContext,
    ) =>
      transactionService.removeTagFromTransaction(
        requireAuthenticatedUser(context).id,
        args.transactionId,
        args.tagId,
      ),
    createBudget: (
      _: unknown,
      args: { input: unknown },
      context: GraphQLContext,
    ) =>
      budgetService.createBudget(
        requireAuthenticatedUser(context).id,
        args.input,
      ),
    updateBudget: (
      _: unknown,
      args: { id: string; input: unknown },
      context: GraphQLContext,
    ) =>
      budgetService.updateBudget(
        requireAuthenticatedUser(context).id,
        args.id,
        args.input,
      ),
    deleteBudget: (_: unknown, args: { id: string }, context: GraphQLContext) =>
      budgetService.deleteBudget(requireAuthenticatedUser(context).id, args.id),
    deactivateBudget: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      budgetService.deactivateBudget(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    createRecurringTransaction: (
      _: unknown,
      args: { input: unknown },
      context: GraphQLContext,
    ) =>
      recurringService.createRecurringTransaction(
        requireAuthenticatedUser(context).id,
        args.input,
      ),
    updateRecurringTransaction: (
      _: unknown,
      args: { id: string; input: unknown },
      context: GraphQLContext,
    ) =>
      recurringService.updateRecurringTransaction(
        requireAuthenticatedUser(context).id,
        args.id,
        args.input,
      ),
    deleteRecurringTransaction: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      recurringService.deleteRecurringTransaction(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    pauseRecurringTransaction: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      recurringService.pauseRecurringTransaction(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    resumeRecurringTransaction: (
      _: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) =>
      recurringService.resumeRecurringTransaction(
        requireAuthenticatedUser(context).id,
        args.id,
      ),
    createTag: (
      _: unknown,
      args: { input: unknown },
      context: GraphQLContext,
    ) => tagService.createTag(requireAuthenticatedUser(context).id, args.input),
    updateTag: (
      _: unknown,
      args: { id: string; input: unknown },
      context: GraphQLContext,
    ) =>
      tagService.updateTag(
        requireAuthenticatedUser(context).id,
        args.id,
        args.input,
      ),
    deleteTag: (_: unknown, args: { id: string }, context: GraphQLContext) =>
      tagService.deleteTag(requireAuthenticatedUser(context).id, args.id),
    askAI: async (
      _: unknown,
      args: { prompt: string },
      context: GraphQLContext,
    ) => {
      const user = requireAuthenticatedUser(context);
      return aiService.askAI(user.id, args.prompt);
    },
  },
  Account: {
    balance: async (
      account: RowWithId & { balance?: string },
      _: unknown,
      context: GraphQLContext,
    ) => {
      if (account.balance) return account.balance;
      return getAccountBalanceForContext(account.id, context).then(
        (balance) => balance.balance,
      );
    },
    isLiability: async (
      account: RowWithId & { isLiability?: boolean },
      _: unknown,
      context: GraphQLContext,
    ) => {
      if (account.isLiability !== undefined) return account.isLiability;
      return getAccountBalanceForContext(account.id, context).then(
        (balance) => balance.isLiability,
      );
    },
  },
  User: {
    preference: (user: RowWithId) =>
      preferenceService.getUserPreference(user.id),
  },
  Transaction: {
    tags: (transaction: RowWithId, _: unknown, context: GraphQLContext) =>
      transactionService.getTransactionTags(
        requireAuthenticatedUser(context).id,
        transaction.id,
      ),
    attachments: (
      transaction: RowWithId,
      _: unknown,
      context: GraphQLContext,
    ) =>
      transactionService.getTransactionAttachments(
        requireAuthenticatedUser(context).id,
        transaction.id,
      ),
  },
  TransactionTag: {
    tag: async (row: RowWithId, _: unknown, context: GraphQLContext) => {
      return tagService.getOwnedTag(
        requireAuthenticatedUser(context).id,
        row.tagId!,
      );
    },
  },
  TransactionAttachment: {
    fileSize: (attachment: { fileSize: bigint | number | string }) =>
      String(attachment.fileSize),
  },
};

function getAccountBalanceForContext(
  accountId: string,
  context: GraphQLContext,
) {
  let balance = context.accountBalances.get(accountId);
  if (!balance) {
    balance = accountService.balanceForAccount(
      requireAuthenticatedUser(context).id,
      accountId,
    );
    context.accountBalances.set(accountId, balance);
  }
  return balance;
}
