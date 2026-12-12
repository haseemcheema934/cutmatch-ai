import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildGroomingPrompt } from '@/lib/prompts';
import { GroomingOutputSchema } from '@/lib/validators';

const DEFAULT_MODEL = 'gemini-2.5-flash';
const GROQ_VISION_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';
const GROQ_CHAT_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

function sanitizeErrorMessage(message) {
  if (!message || typeof message !== 'string') return 'Unknown AI error';
  return message
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/\bgsk_[A-Za-z0-9_-]+/g, 'gsk_[REDACTED]');
}

function parseImageData(imageDataUri) {
  if (!imageDataUri || typeof imageDataUri !== 'string') {
    throw new Error('A valid base64 image is required for analysis.');
  }

  const trimmed = imageDataUri.trim();
  const dataUriMatch = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([\s\S]+)$/i.exec(trimmed);

  if (dataUriMatch) {
    const rawMime = dataUriMatch[1].toLowerCase();
    const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    const cleanBase64 = dataUriMatch[2].replace(/\s+/g, '');
    if (!cleanBase64) {
      throw new Error('Base64 image payload is empty.');
    }
    return { mimeType, cleanBase64 };
  }

  // Fallback if caller sent raw base64 without a data URI header
  const cleanBase64 = trimmed.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!cleanBase64 || cleanBase64.length < 50) {
    throw new Error(
      'Invalid image format. Only JPEG, PNG, and WebP base64 images are supported.'
    );
  }

  return { mimeType: 'image/jpeg', cleanBase64 };
}

function extractRawJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('AI model returned an empty response.');
  }

  // Strip markdown code fences if present
  let cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Extract outermost JSON object if surrounded by extra text
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return cleaned;
}

async function generateWithVertexExpress({ apiKey, model, prompt, mimeType, cleanBase64 }) {
  const endpoint = `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    }),
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const upstreamMsg =
      payload?.error?.message ||
      payload?.message ||
      `Vertex AI Express request failed with status ${res.status}`;
    throw new Error(sanitizeErrorMessage(upstreamMsg));
  }

  const parts = payload?.candidates?.[0]?.content?.parts || [];
  const rawText =
    parts.find((p) => typeof p?.text === 'string' && p.text.trim())?.text ||
    parts.map((p) => p?.text || '').join('').trim();

  if (!rawText) {
    const finishReason = payload?.candidates?.[0]?.finishReason;
    throw new Error(
      finishReason
        ? `Vertex AI returned no text (finishReason: ${finishReason}).`
        : 'Vertex AI returned an empty response.'
    );
  }

  return rawText;
}

async function generateWithGoogleAIStudio({ apiKey, model, prompt, mimeType, cleanBase64 }) {
  const genAI = new GoogleGenerativeAI(apiKey);
  const generativeModel = genAI.getGenerativeModel({
    model,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.4,
    },
  });

  const response = await generativeModel.generateContent([
    { text: prompt },
    {
      inlineData: {
        mimeType,
        data: cleanBase64,
      },
    },
  ]);

  const rawText =
    response?.response?.candidates?.[0]?.content?.parts?.[0]?.text ||
    response?.response?.text?.();

  if (!rawText) {
    throw new Error('Google AI Studio returned an empty response.');
  }

  return rawText;
}

async function generateWithGroqVision({ apiKey, prompt, mimeType, cleanBase64 }) {
  const dataUri = `data:${mimeType};base64,${cleanBase64}`;

  const res = await fetch(GROQ_CHAT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_VISION_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: { url: dataUri },
            },
          ],
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
    }),
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const upstreamMsg =
      payload?.error?.message ||
      payload?.message ||
      `Groq Vision request failed with status ${res.status}`;
    throw new Error(sanitizeErrorMessage(upstreamMsg));
  }

  const rawText = payload?.choices?.[0]?.message?.content;
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Groq Vision returned an empty response.');
  }

  return rawText;
}

/**
 * Analyzes face geometry and generates Zod-validated grooming recommendations.
 * Supports Groq Vision (gsk_*), Google Cloud Vertex AI Express Mode (AQ.*), and Google AI Studio (AIza*).
 * @param {{ imageDataUri: string, profile: object, ratios?: object | null }} params
 */
export async function analyzeFaceAndGrooming({ imageDataUri, profile, ratios = null }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured.');
  }

  const geminiModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const { mimeType, cleanBase64 } = parseImageData(imageDataUri);
  const prompt = buildGroomingPrompt({ profile, ratios });

  let rawText;
  let usedModelVersion = geminiModel;

  if (apiKey.startsWith('gsk_')) {
    usedModelVersion = GROQ_VISION_MODEL;
    rawText = await generateWithGroqVision({
      apiKey,
      prompt,
      mimeType,
      cleanBase64,
    });
  } else if (apiKey.startsWith('AQ.')) {
    rawText = await generateWithVertexExpress({
      apiKey,
      model: geminiModel,
      prompt,
      mimeType,
      cleanBase64,
    });
  } else {
    rawText = await generateWithGoogleAIStudio({
      apiKey,
      model: geminiModel,
      prompt,
      mimeType,
      cleanBase64,
    });
  }

  const jsonString = extractRawJsonObject(rawText);

  let parsedJson;
  try {
    parsedJson = JSON.parse(jsonString);
  } catch (err) {
    throw new Error(`AI model returned malformed JSON output (${err?.message || 'parse error'}).`);
  }

  const validated = GroomingOutputSchema.parse(parsedJson);

  return {
    analysis: validated,
    modelVersion: usedModelVersion,
  };
}
