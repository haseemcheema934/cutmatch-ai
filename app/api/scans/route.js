import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Scan from '@/models/Scan';
import { getCurrentUser } from '@/lib/auth';
import { ScanCreateSchema, FACE_SHAPES } from '@/lib/validators';
import { uploadScanImage } from '@/lib/cloudinary';
import { analyzeFaceAndGrooming } from '@/lib/ai';

const DAILY_SCAN_LIMIT = 10;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_REGEX = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

function getUtcStartOfToday() {
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  return now;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeScan(doc) {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    imageUrl: doc.imageUrl,
    ratios: doc.ratios || {
      forehead: null,
      cheekbone: null,
      jaw: null,
      lengthToWidth: null,
    },
    faceShape: doc.faceShape,
    confidence: doc.confidence,
    proportionSummary: doc.proportionSummary,
    hairstyles: doc.hairstyles || [],
    beardOrStyling: doc.beardOrStyling || [],
    avoidStyles: doc.avoidStyles || [],
    isTried: Boolean(doc.isTried),
    userRating: doc.userRating ?? null,
    wasAccurate: doc.wasAccurate ?? null,
    modelVersion: doc.modelVersion,
    createdAt: doc.createdAt,
  };
}

export async function GET(request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get('limit') || '9', 10) || 9)
    );
    const search = (searchParams.get('search') || '').trim();
    const faceShape = (searchParams.get('faceShape') || '').trim();
    const tried = searchParams.get('tried');

    await connectDB();

    const filter = { userId: currentUser.id };

    if (faceShape && FACE_SHAPES.includes(faceShape)) {
      filter.faceShape = faceShape;
    }

    if (tried === 'true') {
      filter.isTried = true;
    } else if (tried === 'false') {
      filter.isTried = false;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { faceShape: regex },
        { proportionSummary: regex },
        { 'hairstyles.name': regex },
        { 'beardOrStyling.name': regex },
      ];
    }

    const skip = (page - 1) * limit;

    const [scans, total] = await Promise.all([
      Scan.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Scan.countDocuments(filter),
    ]);

    return NextResponse.json(
      {
        scans: scans.map(serializeScan),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[SCANS_GET_ERROR]', error?.message);
    return NextResponse.json(
      { error: 'Unable to fetch scan history.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    // Step 1: Verify authentication
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required. Please sign in to run a scan.' },
        { status: 401 }
      );
    }

    await connectDB();

    // Step 2: Enforce daily rate limit (10 scans/day per user)
    const startOfToday = getUtcStartOfToday();
    const todayScanCount = await Scan.countDocuments({
      userId: currentUser.id,
      createdAt: { $gte: startOfToday },
    });

    if (todayScanCount >= DAILY_SCAN_LIMIT) {
      return NextResponse.json(
        {
          error: `Daily scan quota reached (${DAILY_SCAN_LIMIT}/${DAILY_SCAN_LIMIT}). Your quota resets at 00:00 UTC.`,
          dailyScansUsed: todayScanCount,
          dailyLimit: DAILY_SCAN_LIMIT,
        },
        { status: 429 }
      );
    }

    // Step 3: Parse & validate payload + image type/size
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const parsed = ScanCreateSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || 'Invalid scan request payload.' },
        { status: 400 }
      );
    }

    const { image, hairType, beardPreference, gender, ratios } = parsed.data;
    const imageMatch = ALLOWED_MIME_REGEX.exec(image.trim());
    if (!imageMatch) {
      return NextResponse.json(
        { error: 'Unsupported image format. Please upload a JPEG, PNG, or WebP photo.' },
        { status: 400 }
      );
    }

    const base64Payload = imageMatch[2];
    const estimatedBytes = Math.ceil((base64Payload.length * 3) / 4);
    if (estimatedBytes > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'Image exceeds the 5 MB size limit. Please upload a smaller photo.' },
        { status: 400 }
      );
    }

    // Step 4: Upload image to Cloudinary (never write to local disk)
    const { secureUrl } = await uploadScanImage(image);

    // Step 5: Run AI facial-geometry & grooming analysis with Zod validation
    const effectiveProfile = {
      gender: gender || currentUser.gender,
      hairType: hairType || currentUser.hairType,
      beardPreference: beardPreference || currentUser.beardPreference,
      preferredLanguage: currentUser.preferredLanguage,
    };

    const normalizedRatios = {
      forehead: ratios?.forehead ?? null,
      cheekbone: ratios?.cheekbone ?? null,
      jaw: ratios?.jaw ?? null,
      lengthToWidth: ratios?.lengthToWidth ?? null,
    };

    const { analysis, modelVersion } = await analyzeFaceAndGrooming({
      imageDataUri: image,
      profile: effectiveProfile,
      ratios: normalizedRatios,
    });

    // Step 6: Persist scan in MongoDB strictly bound to currentUser.id
    const savedScan = await Scan.create({
      userId: currentUser.id,
      imageUrl: secureUrl,
      ratios: normalizedRatios,
      faceShape: analysis.faceShape,
      confidence: analysis.confidence,
      proportionSummary: analysis.proportionSummary,
      hairstyles: analysis.hairstyles,
      beardOrStyling: analysis.beardOrStyling,
      avoidStyles: analysis.avoidStyles,
      modelVersion,
    });

    // Step 7: Return 201 Created with full diagnostic output
    return NextResponse.json(
      {
        message: 'Face scan analysis completed.',
        scan: serializeScan(savedScan),
        quota: {
          used: todayScanCount + 1,
          limit: DAILY_SCAN_LIMIT,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[SCANS_POST_ERROR]', error?.message);

    if (error?.name === 'ZodError') {
      return NextResponse.json(
        { error: 'AI analysis returned an unexpected format. Please try scanning again.' },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: 'Face scan analysis failed. Please check your photo and try again.' },
      { status: 500 }
    );
  }
}
