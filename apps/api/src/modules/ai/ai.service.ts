import { detectAIIntent } from "./ai-intent.service.js";
import { getFinancialContext } from "./ai-context.service.js";

export async function askAI(userId: string, prompt: string) {
  if (!prompt.trim()) {
    throw new Error("Prompt cannot be empty");
  }

  if (prompt.length > 2000) {
    throw new Error("Prompt cannot exceed 2000 characters");
  }

  const financialContext = await getFinancialContext(userId);

  return detectAIIntent(prompt, financialContext);
}
