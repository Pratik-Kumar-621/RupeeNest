import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is not configured");
}

const ai = new GoogleGenAI({ apiKey });

const MODELS = (process.env.GEMINI_MODELS || "")
  .split(",")
  .map((model) => model.trim())
  .filter(Boolean);

export async function generateAIResponse(prompt: string): Promise<string> {
  if (!prompt.trim()) {
    throw new Error("Prompt cannot be empty");
  }

  const errors: string[] = [];

  for (const model of MODELS) {
    try {
      console.log(`[AI] Trying: ${model}`);

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      });

      const result = response.text;

      if (!result?.trim()) {
        throw new Error("Empty response");
      }

      console.log(`[AI] Success: ${model}`);

      return result;
    } catch (error: any) {
      const status = Number(error?.status || error?.code);

      const message = String(error?.message || "").toLowerCase();

      console.error(`[AI] Failed: ${model}`, status, error?.message);

      errors.push(`${model}: ${error?.message}`);

      const shouldRetry =
        status === 429 ||
        status === 404 ||
        [500, 502, 503, 504].includes(status) ||
        (status === 403 &&
          (message.includes("quota") ||
            message.includes("rate limit") ||
            message.includes("resource exhausted")));

      if (!shouldRetry) {
        throw error;
      }

      console.log(`[AI] Falling back from ${model}`);
    }
  }

  throw new Error(
    `All Gemini models exhausted or unavailable: ${errors.join("; ")}`,
  );
}
