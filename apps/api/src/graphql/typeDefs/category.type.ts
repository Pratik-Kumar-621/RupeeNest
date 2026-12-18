export const categoryTypeDefs = String.raw`
  type Category {
    id: ID!, userId: ID, name: String!, type: CategoryType!, systemKey: String, description: String, icon: String, color: String
    parentId: ID, isSystem: Boolean!, isActive: Boolean!, createdAt: DateTime!, updatedAt: DateTime!
  }
  type CategoryConnection { nodes: [Category!]!, pageInfo: PageInfo! }
  input CategoryInput { name: String!, type: CategoryType!, description: String, icon: String, color: String, parentId: ID }
  input CategoryUpdateInput { name: String, type: CategoryType, description: String, icon: String, color: String, parentId: ID }
  extend type Query {
    getCategory(id: ID!): Category!
    getCategories(pagination: PaginationInput, type: CategoryType, includeInactive: Boolean): CategoryConnection!
  }
  extend type Mutation {
    createCategory(input: CategoryInput!): Category!
    updateCategory(id: ID!, input: CategoryUpdateInput!): Category!
    deactivateCategory(id: ID!): Category!
    activateCategory(id: ID!): Category!
    deleteCategory(id: ID!): Boolean!
  }
`;
