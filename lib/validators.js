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

export const OptionalRatiosSchema = z
  .object({
    forehead: z.number().min(0.1).max(100).nullable().optional(),
    cheekbone: z.number().min(0.1).max(100).nullable().optional(),
    jaw: z.number().min(0.1).max(100).nullable().optional(),
    lengthToWidth: z.number().min(0.5).max(3.0).nullable().optional(),
  })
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

const RecommendationItemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  whyItSuits: z.string().trim().min(10).max(500),
  barberInstructionsEn: z.string().trim().min(10).max(700),
  barberInstructionsUr: z.string().trim().min(10).max(700),
});

export const GroomingOutputSchema = z.object({
  faceShape: z.enum(['Oval', 'Square', 'Round', 'Heart', 'Diamond', 'Oblong']),
  confidence: z.number().min(0).max(100),
  proportionSummary: z.string().trim().min(15).max(800),
  hairstyles: z.array(RecommendationItemSchema).min(2).max(3),
  beardOrStyling: z.array(RecommendationItemSchema).min(1).max(2),
  avoidStyles: z.array(z.string().trim().min(3).max(250)).min(1).max(3),
});
