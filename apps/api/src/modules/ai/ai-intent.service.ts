import { generateAIResponse } from "../../services/ai/gemini.service.js";
import type { AIAction } from "./ai.types.js";

export async function detectAIIntent(
  prompt: string,
  financialContext: unknown,
) {
  const systemPrompt = `
You are RupeeNest, an intelligent personal finance assistant.

Your job is to understand the user's financial request.

Available financial context:
${JSON.stringify(financialContext)}

Supported actions:

1. CREATE_TRANSACTION
2. UPDATE_TRANSACTION
3. DELETE_TRANSACTION
4. GENERAL_QUERY

Rules:

- Never invent transaction IDs or category IDs.
- Only use IDs present in the financial context.
- If the user has not provided enough information, ask a clarification question.
- For updates and deletions, identify the exact transaction.
- If multiple transactions match, ask the user to select one.
- Never execute any transaction operation.
- Return JSON only.

Response format:

{
  "message": "Response to the user",
  "action": null
}

For transaction creation:

{
  "message": "Transaction preview message",
  "action": {
    "type": "CREATE_TRANSACTION",
    "payload": {
      "title": "Groceries",
      "amount": 500,
      "transactionType": "EXPENSE",
      "categoryId": "valid-category-id or null if no category fits",
      "transactionDate": "2026-12-22"
    }
  }
}

For transaction update:

{
  "message": "Transaction update preview",
  "action": {
    "type": "UPDATE_TRANSACTION",
    "payload": {
      "transactionId": "valid-transaction-id",
      "amount": 600
    }
  }
}

For transaction deletion:

{
  "message": "Transaction deletion preview",
  "action": {
    "type": "DELETE_TRANSACTION",
    "payload": {
      "transactionId": "valid-transaction-id"
    }
  }
}

For general questions, action must be null.

User request:
${prompt}
`;

  const response = await generateAIResponse(systemPrompt);

  try {
    return JSON.parse(response) as {
      message: string;
      action: AIAction | null;
    };
  } catch {
    return {
      message: response,
      action: null,
    };
  }
}
