export const accountTypeDefs = String.raw`
  type Account {
    id: ID!, userId: ID!, name: String!, type: AccountType!, institutionName: String, accountNumberLast4: String
    currency: String!, openingBalance: String!, creditLimit: String, color: String, icon: String, isDefault: Boolean!
    isArchived: Boolean!, includeInNetWorth: Boolean!, balance: String!, isLiability: Boolean!, createdAt: DateTime!, updatedAt: DateTime!
  }
  type AccountConnection { nodes: [Account!]!, pageInfo: PageInfo! }
  input AccountInput {
    name: String!, type: AccountType!, institutionName: String, accountNumberLast4: String, currency: String!, openingBalance: String!
    creditLimit: String, color: String, icon: String, isDefault: Boolean, includeInNetWorth: Boolean
  }
  input AccountUpdateInput {
    name: String, type: AccountType, institutionName: String, accountNumberLast4: String, currency: String, openingBalance: String
    creditLimit: String, color: String, icon: String, isDefault: Boolean, includeInNetWorth: Boolean
  }
  extend type Query {
    getAccount(id: ID!): Account!
    getAccounts(pagination: PaginationInput, includeArchived: Boolean): AccountConnection!
  }
  extend type Mutation {
    createAccount(input: AccountInput!): Account!
    updateAccount(id: ID!, input: AccountUpdateInput!): Account!
    archiveAccount(id: ID!): Account!
    restoreAccount(id: ID!): Account!
    deleteAccount(id: ID!): Boolean!
  }
`;
