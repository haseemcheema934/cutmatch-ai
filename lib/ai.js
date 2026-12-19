import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildGroomingPrompt } from '@/lib/prompts';
import { GroomingOutputSchema } from '@/lib/validators';

const DEFAULT_MODEL = 'gemini-2.5-flash';
const openRouterVisionModels = [
  'openrouter/free',
  'google/gemini-2.0-flash-exp:free',
  'meta-llama/llama-3.2-11b-vision-instruct:free',
  'qwen/qwen2.5-vl-72b-instruct:free',
  'google/gemma-3-27b-it:free',
];
const OPENROUTER_CHAT_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_REQUEST_TIMEOUT_MS = 18000;
// Overall cap across all models/retries so the heuristic fallback can still
// respond before the serverless function hits its max duration.
const OPENROUTER_TOTAL_BUDGET_MS = 40000;
const OPENROUTER_RETRY_DELAY_MS = 500;
const OPENROUTER_RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
const FALLBACK_MODEL_VERSION = 'fallback-heuristic';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function sanitizeErrorMessage(message) {
  if (!message || typeof message !== 'string') return 'Unknown AI error';
  return message
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/\b(gsk_|sk-or-v1-|sk-or-)[A-Za-z0-9_-]+/g, '$1[REDACTED]');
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

/**
 * Extracts, parses, and Zod-validates raw model text into a grooming analysis.
 */
function parseGroomingOutput(rawText) {
  const jsonString = extractRawJsonObject(rawText);

  let parsedJson;
  try {
    parsedJson = JSON.parse(jsonString);
  } catch (err) {
    throw new Error(`AI model returned malformed JSON output (${err?.message || 'parse error'}).`);
  }

  return GroomingOutputSchema.parse(parsedJson);
}

async function generateWithVertexExpress({ apiKey, model, prompt, mimeType, cleanBase64 }) {
  const endpoint = `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: cleanBase64 } },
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
    throw new Error('Vertex AI returned an empty response.');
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
    { inlineData: { mimeType, data: cleanBase64 } },
  ]);

  const rawText =
    response?.response?.candidates?.[0]?.content?.parts?.[0]?.text ||
    response?.response?.text?.();

  if (!rawText) {
    throw new Error('Google AI Studio returned an empty response.');
  }

  return rawText;
}

const HAIR_TYPE_TIPS = {
  straight: {
    label: 'straight',
    en: 'Ask for point-cutting through the top to add movement and avoid a flat finish.',
    ur: 'Upar se point-cutting karwa lein taake texture aaye aur baal bilkul flat na lagein.',
  },
  wavy: {
    label: 'wavy',
    en: 'Keep the top slightly longer and layer lightly so natural waves sit cleanly.',
    ur: 'Upar ki length thori zyada rakhein aur halki layering karwayein taake natural waves ache se set hon.',
  },
  curly: {
    label: 'curly',
    en: 'Shape the curls with dry cutting or light scissor-over-comb rather than heavy thinning.',
    ur: 'Curls ko zyada thin na karwayein, balke halka scissor se shape dein taake volume balance rahe.',
  },
  coily: {
    label: 'coily',
    en: 'Keep the outline crisp with a clean temple taper and sponge/twist-friendly top length.',
    ur: 'Sides aur hairline ko sharp taper rakhein aur upar ki length natural curl pattern ke mutabiq set karwayein.',
  },
  thinning: {
    label: 'thinning',
    en: 'Keep the sides tighter and use shorter, textured layers on top to maximize fullness.',
    ur: 'Sides thori tight rakhein aur upar se chhoti textured layers karwayein taake baal zyada ghane lagein.',
  },
};

const FACE_SHAPE_PRESETS = {
  Oval: {
    summary:
      'Forehead, cheekbone, and jawline widths read as balanced with a softly tapered chin.',
    hairstyles: [
      {
        name: 'Textured Crop with Low Taper Fade',
        whyItSuits:
          'Highlights balanced oval symmetry while keeping the silhouette clean and modern.',
        barberInstructionsEn:
          'Low taper fade from #1.5 (4.5 mm) to #3 on the sides, natural neckline, and 2 inches on top.',
        barberInstructionsUr:
          'Bhai sides par 1.5 number se low taper fade 3 number tak blend kar dein, neckline natural rakhein aur upar 2 inch length.',
      },
      {
        name: 'Classic Side Part Taper',
        whyItSuits:
          'Adds crisp temple definition without over-elongating your proportions.',
        barberInstructionsEn:
          'Scissor-tapered sides blended to a #2 guard at the temples with 2.5–3 inches brushed neatly to one side.',
        barberInstructionsUr:
          'Sides par 2 number se clean scissor taper aur upar se 2.5 se 3 inch rakh kar ek side par natural part bana dein.',
      },
      {
        name: 'Modern Textured Quiff',
        whyItSuits:
          'Introduces light upward volume at the front that complements balanced cheekbones.',
        barberInstructionsEn:
          'Mid taper fade (#1 to #2.5) blended up to 3 inches at the front hairline tapering to 2 inches at the crown.',
        barberInstructionsUr:
          'Mid taper 1 se 2.5 number tak rakhein, front par taqreeban 3 inch aur peeche crown par 2 inch length rakh kar texture dein.',
      },
    ],
    avoidStyles: [
      'Overly heavy, flat fringe that hides your forehead balance and shortens the face.',
      'Extreme volume piled high on top with buzzed sides that elongates an already balanced frame.',
    ],
  },
  Square: {
    summary:
      'Forehead, cheekbones, and jawline align closely in width with a strong, angular lower frame.',
    hairstyles: [
      {
        name: 'Side-Swept Textured Quiff',
        whyItSuits:
          'Softens a strong jawline while keeping the masculine angularity intact.',
        barberInstructionsEn:
          'Gradual #2 (6 mm) to #3 scissor taper on the sides with 2.5–3 inches layered on top and brushed diagonally.',
        barberInstructionsUr:
          'Sides par 2 se 3 number ka soft scissor taper aur upar se 2.5 se 3 inch length halki side-sweep ke saath set kar dein.',
      },
      {
        name: 'Classic Tapered Crew Cut',
        whyItSuits:
          'Echoes crisp square symmetry cleanly while requiring minimal daily styling.',
        barberInstructionsEn:
          'Clean #1.5 to #2 taper around the ears and nape, leaving 1.5–2 inches textured at the front hairline.',
        barberInstructionsUr:
          'Sides par 1.5 se 2 number ka saaf taper fade aur upar front par 1.5 se 2 inch textured crew cut rakh dein.',
      },
    ],
    avoidStyles: [
      'Boxy flat-top cuts that exaggerate square corners around the temples.',
      'Severely blunt middle parts that widen the appearance of the jawline.',
    ],
  },
  Round: {
    summary:
      'Cheekbones form the widest point with softer chin contours and a compact length-to-width ratio.',
    hairstyles: [
      {
        name: 'High Fade with Angular Fringe',
        whyItSuits:
          'Creates vertical height and sharper side angles to visually lengthen the face.',
        barberInstructionsEn:
          'High fade from #0.5 to #2 on the sides kept tight through the temples, with 2.5–3 inches lifted at the front.',
        barberInstructionsUr:
          'Sides par 0.5 se 2 number high fade tight rakhein aur upar front par 2.5 se 3 inch height ke saath halka angular fringe dein.',
      },
      {
        name: 'Structured Pompadour Taper',
        whyItSuits:
          'Adds upward volume at the crown while trimming excess fullness from the sides.',
        barberInstructionsEn:
          'Mid-to-high fade starting at #1 blended into tight upper sides, leaving 3+ inches up front for lift.',
        barberInstructionsUr:
          'Sides 1 number se high fade karke slim rakhein aur upar aage se 3 inch length rakh kar volume de dein.',
      },
    ],
    avoidStyles: [
      'Rounded bowl cuts or bushy sides that add horizontal width at cheek level.',
      'Slicked-flat center parts that emphasize cheek roundness.',
    ],
  },
  Heart: {
    summary:
      'Forehead sits noticeably wider than the jawline, tapering gently toward a narrower chin.',
    hairstyles: [
      {
        name: 'Medium Textured Side Sweep',
        whyItSuits:
          'Softly breaks up forehead width while preserving light fullness around the temples and ears.',
        barberInstructionsEn:
          'Scissor-over-comb sides (equivalent to #3–#4) with 3 inches on top layered to drape lightly across the forehead.',
        barberInstructionsUr:
          'Sides machine se zyada bareek na karein, scissor se medium rakhein aur upar 3 inch layers se forehead ko soft frame dein.',
      },
      {
        name: 'Soft Fringe with Low Taper',
        whyItSuits:
          'Draws attention toward the eyes and cheekbones for a more balanced triangle.',
        barberInstructionsEn:
          'Low taper (#2 at nape and temples only) leaving fuller sides and 2.5 inches softly textured in front.',
        barberInstructionsUr:
          'Sirf kanon aur peeche 2 number ka low taper dein, sides bhari rakhein aur aage 2.5 inch soft textured fringe bana dein.',
      },
    ],
    avoidStyles: [
      'High skin fades that strip away side width and make the forehead look broader.',
      'Slicked-back styles with tight temples that highlight forehead-to-chin contrast.',
    ],
  },
  Diamond: {
    summary:
      'Cheekbones stand out as the widest feature with a comparatively narrower forehead and chin.',
    hairstyles: [
      {
        name: 'Layered Curtain Fringe',
        whyItSuits:
          'Adds gentle width across the forehead and softens prominent cheekbones.',
        barberInstructionsEn:
          'Scissor-cut sides keeping light volume around the temples (#3–#4 eq.) with 3.5–4 inches parted softly off-center.',
        barberInstructionsUr:
          'Sides scissor se medium volume ke saath rakhein aur upar 3.5 se 4 inch rakh kar halka off-center curtain style set karein.',
      },
      {
        name: 'Textured Brush-Up with Full Sides',
        whyItSuits:
          'Balances narrow upper and lower thirds by keeping volume distributed evenly.',
        barberInstructionsEn:
          'Low scissor taper at the neckline (#2.5), fuller upper sides, and 2.5 inches textured gently upward on top.',
        barberInstructionsUr:
          'Sirf neckline par 2.5 number taper rakhein, upar sides bhari chhor dein aur top par 2.5 inch natural textured brush-up karein.',
      },
    ],
    avoidStyles: [
      'Ultra-tight high fades that make cheekbones protrude even further.',
      'Severe slicked-down sides with pointy front spikes.',
    ],
  },
  Oblong: {
    summary:
      'Facial length is noticeably greater than width with relatively straight forehead, cheek, and jaw lines.',
    hairstyles: [
      {
        name: 'Textured Fringe with Scissor Sides',
        whyItSuits:
          'Breaks up vertical length across the forehead while retaining balanced side fullness.',
        barberInstructionsEn:
          'Keep sides fuller with scissor work (#3–#4 eq.) and leave 2.5 inches on top brushed slightly forward into a light fringe.',
        barberInstructionsUr:
          'Sides zyada short na karein, scissor se medium volume rakhein aur upar 2.5 inch aage ki taraf light fringe set kar dein.',
      },
      {
        name: 'Classic Side Part with Full Taper',
        whyItSuits:
          'Adds horizontal structure without stacking extra height on the crown.',
        barberInstructionsEn:
          'Low taper around edges only, keeping uniform side fullness and 2–2.5 inches styled flat across with natural part.',
        barberInstructionsUr:
          'Sirf edges par low taper dein, sides balanced rakhein aur upar 2 se 2.5 inch zyada height ke baghair side part bana dein.',
      },
    ],
    avoidStyles: [
      'High pompadours or tall spiky tops that further elongate the face.',
      'Skin-tight high fades combined with long top length.',
    ],
  },
};

function inferFaceShapeFromRatios(ratios) {
  const forehead = Number(ratios?.forehead);
  const cheekbone = Number(ratios?.cheekbone);
  const jaw = Number(ratios?.jaw);
  const lengthToWidth = Number(ratios?.lengthToWidth);

  const hasWidthTriple =
    Number.isFinite(forehead) &&
    forehead > 0 &&
    Number.isFinite(cheekbone) &&
    cheekbone > 0 &&
    Number.isFinite(jaw) &&
    jaw > 0;
  const hasLw = Number.isFinite(lengthToWidth) && lengthToWidth > 0;

  if (hasLw && lengthToWidth >= 1.55) return { faceShape: 'Oblong', usedRatios: true };

  if (hasWidthTriple) {
    if (cheekbone > forehead * 1.08 && cheekbone > jaw * 1.08) {
      return { faceShape: 'Diamond', usedRatios: true };
    }
    if (forehead > jaw * 1.12 && forehead >= cheekbone * 0.95) {
      return { faceShape: 'Heart', usedRatios: true };
    }
    const maxW = Math.max(forehead, cheekbone, jaw);
    const minW = Math.min(forehead, cheekbone, jaw);
    if ((maxW - minW) / maxW <= 0.1) {
      return {
        faceShape: hasLw && lengthToWidth > 1.35 ? 'Oval' : 'Square',
        usedRatios: true,
      };
    }
    if (hasLw && lengthToWidth <= 1.15) {
      return { faceShape: 'Round', usedRatios: true };
    }
    return { faceShape: 'Oval', usedRatios: true };
  }

  if (hasLw) {
    if (lengthToWidth <= 1.15) return { faceShape: 'Round', usedRatios: true };
    return { faceShape: 'Oval', usedRatios: true };
  }

  return { faceShape: 'Oval', usedRatios: false };
}

function buildFallbackBeardOrStyling({ gender, beardPreference, faceShape }) {
  if (gender === 'female' || beardPreference === 'none') {
    return [
      {
        name: 'Clean Brow & Hairline Framing',
        whyItSuits: `Clean facial framing highlights your ${faceShape} contours without adding unnecessary weight around the jaw.`,
        barberInstructionsEn:
          'Keep brows neatly groomed with a soft natural arch and leave the sideburn/hairline edges clean and crisp.',
        barberInstructionsUr:
          'Brows ko natural soft arch ke saath neat rakhein aur sideburns ya hairline edges ko bilkul saaf finish dein.',
      },
    ];
  }

  if (beardPreference === 'stubble') {
    return [
      {
        name: 'Defined Designer Stubble (3 mm)',
        whyItSuits: `Adds subtle shadow and jawline definition that complements a ${faceShape} profile.`,
        barberInstructionsEn:
          'Clip evenly to #1 (3 mm) across cheeks and chin, clean the upper cheek line naturally, and trim the neckline two fingers above the Adam’s apple.',
        barberInstructionsUr:
          'Poori beard 1 number (3 mm) par barabar rakhein, cheek line natural saaf karein aur gale ki line Adams apple se 2 ungli upar set karein.',
      },
    ];
  }

  if (beardPreference === 'full') {
    return [
      {
        name: 'Tapered Full Beard',
        whyItSuits: `Adds lower-face balance and sculpted depth tailored for a ${faceShape} silhouette.`,
        barberInstructionsEn:
          'Blend sideburns smoothly from the haircut taper into #2–#3 on the cheeks, leaving fuller sculpted length along the jaw and chin.',
        barberInstructionsUr:
          'Sideburns ko haircut ke taper ke saath blend karein, cheeks par 2–3 number aur thori (chin) par thori length zyada rakh kar clean shape dein.',
      },
    ];
  }

  return [
    {
      name: 'Short Boxed Beard (5 mm)',
      whyItSuits: `Creates crisp, structured jaw definition that pairs cleanly with a ${faceShape} face shape.`,
      barberInstructionsEn:
        'Trim cheeks to 4–5 mm blended into 6 mm at the chin, crisp cheek line, and neckline two fingers above the Adam’s apple.',
      barberInstructionsUr:
        'Cheeks par 4–5 mm aur chin par 6 mm length rakhein, cheek line sharp rakhein aur gale ki line saaf set karwa lein.',
    },
  ];
}

/**
 * Builds a schema-valid grooming analysis using user profile preferences and optional
 * facial ratios when live OpenRouter vision providers are unavailable.
 */
export function buildFallbackAnalysis({ profile = {}, ratios = null } = {}) {
  const { faceShape, usedRatios } = inferFaceShapeFromRatios(ratios);
  const preset = FACE_SHAPE_PRESETS[faceShape] || FACE_SHAPE_PRESETS.Oval;
  const hairTip = HAIR_TYPE_TIPS[profile?.hairType] || HAIR_TYPE_TIPS.straight;
  const gender = profile?.gender || 'male';
  const beardPreference = profile?.beardPreference || 'short';

  const ratioNote = usedRatios
    ? 'Estimated from your provided facial proportion measurements'
    : 'Defaulted to a balanced Oval profile';

  const rawCandidate = {
    faceShape,
    confidence: usedRatios ? 68 : 58,
    proportionSummary: `${preset.summary} (${ratioNote} and tailored to ${hairTip.label} hair while live vision AI was temporarily unavailable.)`,
    hairstyles: preset.hairstyles.map((style) => ({
      name: style.name,
      whyItSuits: `${style.whyItSuits} Tuned for ${hairTip.label} hair texture.`,
      barberInstructionsEn: `${style.barberInstructionsEn} ${hairTip.en}`,
      barberInstructionsUr: `${style.barberInstructionsUr} ${hairTip.ur}`,
    })),
    beardOrStyling: buildFallbackBeardOrStyling({
      gender,
      beardPreference,
      faceShape,
    }),
    avoidStyles: preset.avoidStyles,
  };

  return {
    analysis: GroomingOutputSchema.parse(rawCandidate),
    modelVersion: FALLBACK_MODEL_VERSION,
  };
}

async function generateWithOpenRouterVision({ apiKey, prompt, mimeType, cleanBase64 }) {
  const dataUri = `data:${mimeType};base64,${cleanBase64}`;
  const deadline = Date.now() + OPENROUTER_TOTAL_BUDGET_MS;
  let lastErrorMessage = 'All OpenRouter Vision models failed to respond.';

  const requestBodyBase = {
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `${prompt}\n\nIMPORTANT: Return ONLY a single valid JSON object matching the schema above. Do not include markdown fences or extra text.`,
          },
          {
            type: 'image_url',
            image_url: { url: dataUri },
          },
        ],
      },
    ],
    max_tokens: 1500,
    temperature: 0.4,
  };

  for (const candidateModel of openRouterVisionModels) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (Date.now() >= deadline) {
        console.warn('[OPENROUTER_VISION] Total time budget exceeded before next attempt.');
        throw new Error(lastErrorMessage);
      }

      try {
        const res = await fetch(OPENROUTER_CHAT_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'HTTP-Referer': 'https://cutmatch-ai-hxct.vercel.app',
            'X-Title': 'CutMatch AI',
          },
          body: JSON.stringify({
            model: candidateModel,
            ...requestBodyBase,
          }),
          signal: AbortSignal.timeout(OPENROUTER_REQUEST_TIMEOUT_MS),
        });

        const payload = await res.json().catch(() => null);

        if (!res.ok) {
          const upstreamMsg =
            payload?.error?.message ||
            payload?.message ||
            `OpenRouter request failed with status ${res.status}`;
          lastErrorMessage = sanitizeErrorMessage(upstreamMsg);
          console.warn(
            `[OPENROUTER_VISION] ${candidateModel} attempt ${attempt + 1} failed (${res.status}): ${lastErrorMessage}`
          );

          if (attempt === 0 && OPENROUTER_RETRYABLE_STATUSES.has(res.status)) {
            await sleep(OPENROUTER_RETRY_DELAY_MS);
            continue;
          }
          break;
        }

        const rawText = payload?.choices?.[0]?.message?.content;
        if (!rawText || typeof rawText !== 'string') {
          lastErrorMessage = `OpenRouter model ${candidateModel} returned an empty response.`;
          console.warn(`[OPENROUTER_VISION] ${lastErrorMessage}`);
          break;
        }

        return { rawText, modelVersion: candidateModel };
      } catch (err) {
        lastErrorMessage = sanitizeErrorMessage(
          err?.name === 'TimeoutError'
            ? `OpenRouter model ${candidateModel} timed out after ${OPENROUTER_REQUEST_TIMEOUT_MS}ms.`
            : err?.message || `Network error calling ${candidateModel}.`
        );
        console.warn(
          `[OPENROUTER_VISION] ${candidateModel} attempt ${attempt + 1} error: ${lastErrorMessage}`
        );
        break;
      }
    }
  }

  throw new Error(lastErrorMessage);
}

/**
 * Analyzes face geometry and generates Zod-validated grooming recommendations.
 * Supports OpenRouter Free Vision (sk-or-*), Vertex AI Express (AQ.*), and Google AI Studio (AIza*).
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

  if (apiKey.startsWith('sk-or-')) {
    try {
      const orResult = await generateWithOpenRouterVision({
        apiKey,
        prompt,
        mimeType,
        cleanBase64,
      });
      const validated = parseGroomingOutput(orResult.rawText);
      return {
        analysis: validated,
        modelVersion: orResult.modelVersion,
      };
    } catch (err) {
      console.warn(
        '[OPENROUTER_VISION] All OpenRouter models failed; returning heuristic fallback:',
        sanitizeErrorMessage(err?.message)
      );
      return buildFallbackAnalysis({ profile, ratios });
    }
  }

  let rawText;
  if (apiKey.startsWith('AQ.')) {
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

  const validated = parseGroomingOutput(rawText);

  return {
    analysis: validated,
    modelVersion: geminiModel,
  };
}
