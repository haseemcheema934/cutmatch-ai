import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildGroomingPrompt } from '@/lib/prompts';
import { GroomingOutputSchema } from '@/lib/validators';

const DEFAULT_MODEL = 'gemini-2.5-flash';

function parseDataUri(dataUri) {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUri.trim()
  );
  if (!match) {
    throw new Error('Invalid image format. Only JPEG, PNG, and WebP base64 images are supported.');
  }
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const base64Data = match[2];
  return { mimeType, base64Data };
}

function extractJsonText(rawText) {
  const trimmed = rawText.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

/**
 * Analyzes face geometry and generates Zod-validated grooming recommendations via Gemini.
 * @param {{ imageDataUri: string, profile: object, ratios?: object | null }} params
 */
export async function analyzeFaceAndGrooming({ imageDataUri, profile, ratios = null }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured.');
  }

  const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const { mimeType, base64Data } = parseDataUri(imageDataUri);

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.4,
    },
  });

  const prompt = buildGroomingPrompt({ profile, ratios });

  const response = await model.generateContent([
    { text: prompt },
    {
      inlineData: {
        mimeType,
        data: base64Data,
      },
    },
  ]);

  const rawText = response?.response?.text?.();
  if (!rawText) {
    throw new Error('AI model returned an empty response.');
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(extractJsonText(rawText));
  } catch {
    throw new Error('AI model returned malformed JSON output.');
  }

  // Normalize confidence to integer within bounds if model returns a decimal
  if (typeof parsedJson?.confidence === 'number') {
    parsedJson.confidence = Math.round(
      Math.min(100, Math.max(0, parsedJson.confidence))
    );
  }

  const validated = GroomingOutputSchema.parse(parsedJson);

  return {
    analysis: validated,
    modelVersion: modelName,
  };
}
