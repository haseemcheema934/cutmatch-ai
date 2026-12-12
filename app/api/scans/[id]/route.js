import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Scan from '@/models/Scan';
import { getCurrentUser } from '@/lib/auth';
import { ScanFeedbackSchema } from '@/lib/validators';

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

async function getAuthorizedScan(id, currentUserId) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return { errorResponse: NextResponse.json({ error: 'Invalid scan ID.' }, { status: 400 }) };
  }

  await connectDB();
  const scan = await Scan.findById(id);

  if (!scan) {
    return { errorResponse: NextResponse.json({ error: 'Scan not found.' }, { status: 404 }) };
  }

  // Strict user ownership check: User A can never view or modify User B's scan
  if (scan.userId.toString() !== currentUserId) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Forbidden: you do not have access to this scan.' },
        { status: 403 }
      ),
    };
  }

  return { scan };
}

export async function GET(_request, context) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { id } = await context.params;
    const { scan, errorResponse } = await getAuthorizedScan(id, currentUser.id);
    if (errorResponse) return errorResponse;

    return NextResponse.json({ scan: serializeScan(scan) }, { status: 200 });
  } catch (error) {
    console.error('[SCAN_GET_ERROR]', error?.message);
    return NextResponse.json({ error: 'Unable to load scan.' }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { id } = await context.params;
    const { scan, errorResponse } = await getAuthorizedScan(id, currentUser.id);
    if (errorResponse) return errorResponse;

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }

    const parsed = ScanFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || 'Invalid feedback values.' },
        { status: 400 }
      );
    }

    if (parsed.data.isTried !== undefined) {
      scan.isTried = parsed.data.isTried;
    }
    if (parsed.data.userRating !== undefined) {
      scan.userRating = parsed.data.userRating;
    }
    if (parsed.data.wasAccurate !== undefined) {
      scan.wasAccurate = parsed.data.wasAccurate;
    }

    await scan.save();

    return NextResponse.json(
      {
        message: 'Scan feedback updated.',
        scan: serializeScan(scan),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[SCAN_PATCH_ERROR]', error?.message);
    return NextResponse.json({ error: 'Unable to update scan feedback.' }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { id } = await context.params;
    const { scan, errorResponse } = await getAuthorizedScan(id, currentUser.id);
    if (errorResponse) return errorResponse;

    await Scan.deleteOne({ _id: scan._id, userId: currentUser.id });

    return NextResponse.json(
      { message: 'Scan deleted successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[SCAN_DELETE_ERROR]', error?.message);
    return NextResponse.json({ error: 'Unable to delete scan.' }, { status: 500 });
  }
}
