// export const aiTypeDefs = String.raw`
//   type AIResponse {
//     message: String!
//   }

//   extend type Mutation {
//     askAI(prompt: String!): AIResponse!

//     analyzeMonthlyExpenses: AIResponse!
//   }
// `;
export const aiTypeDefs = String.raw`
  type AIActionPayload {
    title: String
    amount: Float
    transactionType: String
    categoryId: ID
    transactionDate: String
    transactionId: ID
  }

  type AIAction {
    type: String!
    payload: AIActionPayload!
  }

  type AIResponse {
    message: String!
    action: AIAction
  }

  extend type Mutation {
    askAI(prompt: String!): AIResponse!
  }
`;
