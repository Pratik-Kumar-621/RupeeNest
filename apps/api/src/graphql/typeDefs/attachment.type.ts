export const attachmentTypeDefs = String.raw`
  type TransactionAttachment {
    id: ID!, transactionId: ID!, storagePath: String!, fileName: String!, contentType: String!, fileSize: String!, createdAt: DateTime!
  }
  input TransactionAttachmentInput { transactionId: ID!, storagePath: String!, fileName: String!, contentType: String!, fileSize: String! }
  extend type Query { getTransactionAttachments(transactionId: ID!): [TransactionAttachment!]! }
  extend type Mutation {
    addTransactionAttachment(input: TransactionAttachmentInput!): TransactionAttachment!
    deleteTransactionAttachment(id: ID!): Boolean!
  }
`;
