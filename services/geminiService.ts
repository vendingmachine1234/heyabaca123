import { GoogleGenAI, Type } from "@google/genai";
import type { AbacaDetails } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const schema = {
  type: Type.OBJECT,
  properties: {
    description: {
      type: Type.STRING,
      description: 'A brief, one-paragraph description of this fiber grade.',
    },
    price: {
      type: Type.STRING,
      description: 'A typical market price range per kilogram in USD, formatted like "$X.XX - $Y.YY". For Piña, it can be per meter.',
    },
    uses: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: 'A list of 3-5 primary commercial uses for this grade.',
    },
  },
  required: ['description', 'price', 'uses'],
};

export const getFiberDetails = async (fiberType: string, grade: string): Promise<AbacaDetails> => {
  if (!process.env.API_KEY) {
    console.error("API_KEY environment variable not set.");
    throw new Error("API key is not configured.");
  }
  
  if (grade === 'Unknown') {
      return {
          description: "The grade of the fiber could not be determined. Please try again with a clearer picture.",
          price: "N/A",
          uses: ["N/A"]
      };
  }

  const prompt = `You are an agricultural expert specializing in ${fiberType} fiber. For the ${fiberType} fiber grade "${grade}", provide a concise description, a typical market price range per kilogram in USD (or per meter if applicable for ${fiberType}), and a list of its primary commercial uses. Be specific to ${fiberType} fiber characteristics.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const jsonText = response.text.trim();
    const parsedData = JSON.parse(jsonText) as AbacaDetails;
    return parsedData;
  } catch (error) {
    console.error(`Error fetching details from Gemini API for ${fiberType} grade ${grade}:`, error);
    throw new Error(`Failed to fetch ${fiberType} details.`);
  }
};