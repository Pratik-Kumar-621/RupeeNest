export const recurringTransactionTypeDefs = String.raw`
  type RecurringTransaction {
    id: ID!, userId: ID!, accountId: ID!, categoryId: ID, type: RecurringTransactionType!, amount: String!, currency: String!
    description: String!, frequency: RecurringFrequency!, interval: Int!, startDate: DateTime!, endDate: DateTime
    nextDueAt: DateTime!, lastGeneratedAt: DateTime, autoCreate: Boolean!, isActive: Boolean!, createdAt: DateTime!, updatedAt: DateTime!
  }
  type RecurringTransactionConnection { nodes: [RecurringTransaction!]!, pageInfo: PageInfo! }
  input RecurringTransactionInput {
    accountId: ID!, categoryId: ID, type: RecurringTransactionType!, amount: String!, currency: String!, description: String!
    frequency: RecurringFrequency!, interval: Int!, startDate: DateTime!, endDate: DateTime, nextDueAt: DateTime!
    autoCreate: Boolean, isActive: Boolean
  }
  input RecurringTransactionUpdateInput {
    accountId: ID, categoryId: ID, type: RecurringTransactionType, amount: String, currency: String, description: String
    frequency: RecurringFrequency, interval: Int, startDate: DateTime, endDate: DateTime, nextDueAt: DateTime
    autoCreate: Boolean, isActive: Boolean
  }
  extend type Query {
    getRecurringTransaction(id: ID!): RecurringTransaction!
    getRecurringTransactions(pagination: PaginationInput, includeInactive: Boolean): RecurringTransactionConnection!
  }
  extend type Mutation {
    createRecurringTransaction(input: RecurringTransactionInput!): RecurringTransaction!
    updateRecurringTransaction(id: ID!, input: RecurringTransactionUpdateInput!): RecurringTransaction!
    deleteRecurringTransaction(id: ID!): Boolean!
    pauseRecurringTransaction(id: ID!): RecurringTransaction!
    resumeRecurringTransaction(id: ID!): RecurringTransaction!
  }
`;
