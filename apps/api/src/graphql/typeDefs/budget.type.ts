export const budgetTypeDefs = String.raw`
  type Budget {
    id: ID!, userId: ID!, categoryId: ID, name: String!, amount: String!, currency: String!, period: BudgetPeriod!
    startDate: DateTime!, endDate: DateTime, rolloverEnabled: Boolean!, isActive: Boolean!, createdAt: DateTime!, updatedAt: DateTime!
  }
  type BudgetProgress {
    budget: Budget!, budgetAmount: String!, spentAmount: String!, remainingAmount: String!, percentageUsed: Float!, isExceeded: Boolean!
  }
  type BudgetConnection { nodes: [Budget!]!, pageInfo: PageInfo! }
  input BudgetInput {
    categoryId: ID, name: String!, amount: String!, currency: String!, period: BudgetPeriod!, startDate: DateTime!
    endDate: DateTime, rolloverEnabled: Boolean, isActive: Boolean
  }
  input BudgetUpdateInput {
    categoryId: ID, name: String, amount: String, currency: String, period: BudgetPeriod, startDate: DateTime
    endDate: DateTime, rolloverEnabled: Boolean, isActive: Boolean
  }
  extend type Query {
    getBudget(id: ID!): Budget!
    getBudgets(pagination: PaginationInput, includeInactive: Boolean): BudgetConnection!
    getBudgetProgress(id: ID!): BudgetProgress!
  }
  extend type Mutation {
    createBudget(input: BudgetInput!): Budget!
    updateBudget(id: ID!, input: BudgetUpdateInput!): Budget!
    deleteBudget(id: ID!): Boolean!
    deactivateBudget(id: ID!): Budget!
  }
`;
