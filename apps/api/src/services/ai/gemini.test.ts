import { generateAIResponse } from "./gemini.service.js";

async function testGemini() {
  const response = await generateAIResponse(
    "You are a personal finance assistant. Explain the importance of tracking daily expenses in 3 sentences.",
  );

  console.log("Gemini Response:");
  console.log(response);
}

testGemini();
