export const commonTypeDefs = String.raw`
  scalar DateTime
  enum AccountType { CASH BANK UPI CREDIT_CARD WALLET OTHER }
  enum CategoryType { INCOME EXPENSE }
  enum TransactionType { INCOME EXPENSE TRANSFER }
  enum RecurringTransactionType { INCOME EXPENSE }
  enum BudgetPeriod { WEEKLY MONTHLY YEARLY CUSTOM }
  enum RecurringFrequency { DAILY WEEKLY MONTHLY YEARLY }
  enum Theme { LIGHT DARK SYSTEM }
  enum SortDirection { ASC DESC }
  enum TransactionSortField { transactionDate amount createdAt }
  type PageInfo { hasNextPage: Boolean!, endCursor: ID }
  input PaginationInput { limit: Int, cursor: ID }
`;
