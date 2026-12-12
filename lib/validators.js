import { z } from 'zod';

export const FACE_SHAPES = ['Oval', 'Square', 'Round', 'Heart', 'Diamond', 'Oblong'];
export const GENDERS = ['male', 'female', 'other'];
export const HAIR_TYPES = ['straight', 'wavy', 'curly', 'coily', 'thinning'];
export const BEARD_PREFERENCES = ['none', 'stubble', 'short', 'full'];
export const LANGUAGES = ['en', 'ur'];

export const RegisterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be under 80 characters'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
  gender: z.enum(GENDERS).optional(),
  hairType: z.enum(HAIR_TYPES).optional(),
  beardPreference: z.enum(BEARD_PREFERENCES).optional(),
  preferredLanguage: z.enum(LANGUAGES).optional(),
});

export const LoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const ProfileUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be under 80 characters')
    .optional(),
  gender: z.enum(GENDERS),
  hairType: z.enum(HAIR_TYPES),
  beardPreference: z.enum(BEARD_PREFERENCES),
  preferredLanguage: z.enum(LANGUAGES),
});

function toOptionalRatioNumber(val) {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

export const OptionalRatiosSchema = z
  .object({
    forehead: z.preprocess(
      toOptionalRatioNumber,
      z.number().min(0.1).max(100).nullable().optional()
    ),
    cheekbone: z.preprocess(
      toOptionalRatioNumber,
      z.number().min(0.1).max(100).nullable().optional()
    ),
    jaw: z.preprocess(
      toOptionalRatioNumber,
      z.number().min(0.1).max(100).nullable().optional()
    ),
    lengthToWidth: z.preprocess(
      toOptionalRatioNumber,
      z.number().min(0.5).max(3.0).nullable().optional()
    ),
  })
  .nullable()
  .optional();

export const ScanCreateSchema = z.object({
  image: z.string().min(50, 'A valid base64 image is required'),
  hairType: z.enum(HAIR_TYPES).optional(),
  beardPreference: z.enum(BEARD_PREFERENCES).optional(),
  gender: z.enum(GENDERS).optional(),
  ratios: OptionalRatiosSchema,
});

export const ScanFeedbackSchema = z
  .object({
    isTried: z.boolean().optional(),
    userRating: z.number().int().min(1).max(5).nullable().optional(),
    wasAccurate: z.boolean().nullable().optional(),
  })
  .refine(
    (data) =>
      data.isTried !== undefined ||
      data.userRating !== undefined ||
      data.wasAccurate !== undefined,
    { message: 'At least one feedback field must be provided' }
  );

function stringWithFallback(fallback, maxLen = 900) {
  return z.preprocess((val) => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    if (!trimmed) return fallback;
    return trimmed.slice(0, maxLen);
  }, z.string().min(1).max(maxLen));
}

function normalizeFaceShape(val) {
  if (typeof val !== 'string') return val;
  const cleaned = val.trim().toLowerCase();
  const matched = FACE_SHAPES.find((shape) => shape.toLowerCase() === cleaned);
  return matched || val.trim();
}

function normalizeConfidence(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 75;
  return Math.round(Math.min(100, Math.max(0, num)));
}

const RecommendationItemSchema = z.object({
  name: stringWithFallback('Tailored Classic Cut', 140),
  whyItSuits: stringWithFallback(
    'Balances your facial proportions and complements your natural hair texture.',
    600
  ),
  barberInstructionsEn: stringWithFallback(
    'Ask for a clean #1.5 to #2 taper on the sides blended smoothly into textured scissor work on top.',
    900
  ),
  barberInstructionsUr: stringWithFallback(
    'Bhai sides par 1.5 se 2 number ka saaf taper fade kar dein aur upar se scissor se halki layering rakhna.',
    900
  ),
});

export const GroomingOutputSchema = z.object({
  faceShape: z.preprocess(
    normalizeFaceShape,
    z.enum(['Oval', 'Square', 'Round', 'Heart', 'Diamond', 'Oblong'])
  ),
  confidence: z.preprocess(normalizeConfidence, z.number().min(0).max(100)),
  proportionSummary: stringWithFallback(
    'Facial contours were analyzed across forehead, cheekbone, and jawline proportions to tailor your grooming recommendations.',
    1000
  ),
  hairstyles: z.array(RecommendationItemSchema).min(1).max(4),
  beardOrStyling: z.array(RecommendationItemSchema).min(1).max(3),
  avoidStyles: z
    .array(stringWithFallback('Overly bulky sides that unbalance face proportions', 300))
    .min(1)
    .max(4),
});
