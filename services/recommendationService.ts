
import { GoogleGenAI, Type } from "@google/genai";
import { Interaction, ItemMetadata, RecommendationEngineResponse } from "../types";

export async function generateRecommendations(
  interactions: Interaction[],
  metadata: ItemMetadata[],
  targetUserId: string
): Promise<RecommendationEngineResponse> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    As an AI-powered Recommendation Engine, analyze the following user behavior and item metadata.
    
    USER INTERACTION DATA (userId, itemId, rating):
    ${JSON.stringify(interactions)}
    
    ITEM METADATA (itemId, title, category, tags):
    ${JSON.stringify(metadata)}
    
    TASK:
    1. Compute user-user similarity using cosine similarity concepts.
    2. Generate top-N recommendations for user ${targetUserId}.
    3. Use collaborative filtering (similar users' likes) and item similarity (content features).
    4. Provide meaningful, explainable scores and reasons.
    5. Summarize insights for the dashboard.
    
    RULES:
    - Do not invent user ratings.
    - Do not recommend items ${targetUserId} has already interacted with.
    - Keep insights concise and professional.
    - No marketing fluff.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                userId: { type: Type.STRING },
                itemId: { type: Type.STRING },
                score: { type: Type.NUMBER, description: "Predicted preference score 0.0 to 1.0" },
                reason: { type: Type.STRING, description: "Detailed explanation of why this item fits the user's taste" }
              },
              required: ["userId", "itemId", "score", "reason"]
            }
          },
          summary: {
            type: Type.OBJECT,
            properties: {
              popularItems: { type: Type.ARRAY, items: { type: Type.STRING } },
              topCategories: { type: Type.ARRAY, items: { type: Type.STRING } },
              trendingItems: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["popularItems", "topCategories", "trendingItems"]
          }
        },
        required: ["recommendations", "summary"]
      }
    }
  });

  const rawJson = response.text.trim();
  return JSON.parse(rawJson) as RecommendationEngineResponse;
}
