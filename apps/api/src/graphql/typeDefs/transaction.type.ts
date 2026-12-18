export const transactionTypeDefs = String.raw`
  type Transaction {
    id: ID!, userId: ID!, accountId: ID!, destinationAccountId: ID, categoryId: ID, type: TransactionType!, amount: String!
    currency: String!, description: String, notes: String, merchant: String, transactionDate: DateTime!, exchangeRate: String
    convertedAmount: String, convertedCurrency: String, recurringRuleId: ID, scheduledOccurrenceAt: DateTime
    createdAt: DateTime!, updatedAt: DateTime!, tags: [TransactionTag!]!, attachments: [TransactionAttachment!]!
  }
  type TransactionConnection { nodes: [Transaction!]!, pageInfo: PageInfo! }
  input TransactionInput {
    accountId: ID!, destinationAccountId: ID, categoryId: ID, type: TransactionType!, amount: String!, currency: String!
    description: String, notes: String, merchant: String, transactionDate: DateTime!, exchangeRate: String, convertedAmount: String
    convertedCurrency: String, recurringRuleId: ID, scheduledOccurrenceAt: DateTime
  }
  input TransactionUpdateInput {
    accountId: ID, destinationAccountId: ID, categoryId: ID, type: TransactionType, amount: String, currency: String
    description: String, notes: String, merchant: String, transactionDate: DateTime, exchangeRate: String, convertedAmount: String
    convertedCurrency: String, recurringRuleId: ID, scheduledOccurrenceAt: DateTime
  }
  input TransactionFilterInput {
    accountId: ID, categoryId: ID, type: TransactionType, startDate: DateTime, endDate: DateTime, search: String
    minAmount: String, maxAmount: String, tags: [ID!], sortBy: TransactionSortField, sortOrder: SortDirection
  }
  extend type Query {
    getTransaction(id: ID!): Transaction!
    getTransactions(pagination: PaginationInput, filter: TransactionFilterInput): TransactionConnection!
    getTransactionsByAccount(accountId: ID!, pagination: PaginationInput, filter: TransactionFilterInput): TransactionConnection!
    getTransactionsByCategory(categoryId: ID!, pagination: PaginationInput, filter: TransactionFilterInput): TransactionConnection!
    getTransactionsByDateRange(startDate: DateTime!, endDate: DateTime!, pagination: PaginationInput, filter: TransactionFilterInput): TransactionConnection!
  }
  extend type Mutation {
    createTransaction(input: TransactionInput!): Transaction!
    updateTransaction(id: ID!, input: TransactionUpdateInput!): Transaction!
    deleteTransaction(id: ID!): Boolean!
  }
`;
