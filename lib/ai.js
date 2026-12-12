import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildGroomingPrompt } from '@/lib/prompts';
import { GroomingOutputSchema } from '@/lib/validators';

const DEFAULT_MODEL = 'gemini-2.5-flash';
const groqVisionModels = [
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'llama-3.2-90b-vision-preview',
  'llama-3.2-11b-vision-preview',
];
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

  let cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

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

async function callGroqChatCompletion({
  apiKey,
  model,
  prompt,
  dataUri,
  useJsonResponseFormat,
}) {
  const body = {
    model,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `${prompt}\n\nIMPORTANT: Return ONLY a single valid JSON object matching the schema above.`,
          },
          {
            type: 'image_url',
            image_url: { url: dataUri },
          },
        ],
      },
    ],
    temperature: 0.4,
  };

  if (useJsonResponseFormat) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch(GROQ_CHAT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  const payload = await res.json().catch(() => null);
  return { res, payload };
}

function isResponseFormatRejection(status, payload) {
  if (status !== 400) return false;
  const msg = String(payload?.error?.message || payload?.message || '').toLowerCase();
  return (
    msg.includes('response_format') ||
    msg.includes('json_object') ||
    msg.includes('json mode')
  );
}

function shouldFallbackToNextModel(status, payload) {
  const code = String(payload?.error?.code || '').toLowerCase();
  const msg = String(payload?.error?.message || payload?.message || '').toLowerCase();
  if (
    code === 'model_not_found' ||
    code === 'model_decommissioned' ||
    msg.includes('model_not_found') ||
    msg.includes('does not exist') ||
    msg.includes('decommissioned')
  ) {
    return true;
  }
  return status === 404 || status === 400;
}

async function generateWithGroqVision({ apiKey, prompt, mimeType, cleanBase64 }) {
  const dataUri = `data:${mimeType};base64,${cleanBase64}`;
  let lastErrorMessage = 'All Groq Vision models failed to respond.';

  for (const candidateModel of groqVisionModels) {
    let { res, payload } = await callGroqChatCompletion({
      apiKey,
      model: candidateModel,
      prompt,
      dataUri,
      useJsonResponseFormat: true,
    });

    if (!res.ok && isResponseFormatRejection(res.status, payload)) {
      console.warn(
        `[GROQ_VISION] ${candidateModel} rejected response_format; retrying without response_format.`
      );
      ({ res, payload } = await callGroqChatCompletion({
        apiKey,
        model: candidateModel,
        prompt,
        dataUri,
        useJsonResponseFormat: false,
      }));
    }

    if (!res.ok) {
      const upstreamMsg =
        payload?.error?.message ||
        payload?.message ||
        `Groq Vision request failed with status ${res.status}`;
      lastErrorMessage = sanitizeErrorMessage(upstreamMsg);

      if (shouldFallbackToNextModel(res.status, payload)) {
        console.warn(
          `[GROQ_VISION] Model ${candidateModel} unavailable (${res.status}): ${lastErrorMessage}. Trying next fallback.`
        );
        continue;
      }

      throw new Error(lastErrorMessage);
    }

    const rawText = payload?.choices?.[0]?.message?.content;
    if (!rawText || typeof rawText !== 'string') {
      lastErrorMessage = `Groq Vision model ${candidateModel} returned an empty response.`;
      continue;
    }

    return { rawText, modelVersion: candidateModel };
  }

  throw new Error(lastErrorMessage);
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
    const groqResult = await generateWithGroqVision({
      apiKey,
      prompt,
      mimeType,
      cleanBase64,
    });
    rawText = groqResult.rawText;
    usedModelVersion = groqResult.modelVersion;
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