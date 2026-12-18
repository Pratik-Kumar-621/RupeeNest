export const tagTypeDefs = String.raw`
  type Tag { id: ID!, userId: ID!, name: String!, color: String, createdAt: DateTime! }
  type TransactionTag { id: ID!, transactionId: ID!, tagId: ID!, userId: ID!, createdAt: DateTime!, tag: Tag! }
  type TagConnection { nodes: [Tag!]!, pageInfo: PageInfo! }
  input TagInput { name: String!, color: String }
  input TagUpdateInput { name: String, color: String }
  extend type Query {
    getTags(pagination: PaginationInput): TagConnection!
    getTransactionTags(transactionId: ID!): [TransactionTag!]!
  }
  extend type Mutation {
    createTag(input: TagInput!): Tag!
    updateTag(id: ID!, input: TagUpdateInput!): Tag!
    deleteTag(id: ID!): Boolean!
    addTagToTransaction(transactionId: ID!, tagId: ID!): TransactionTag!
    removeTagFromTransaction(transactionId: ID!, tagId: ID!): Boolean!
  }
`;
