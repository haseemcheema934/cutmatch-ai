import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Scan from '@/models/Scan';
import { getCurrentUser } from '@/lib/auth';

const DAILY_SCAN_LIMIT = 10;

function getUtcStartOfToday() {
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  return now;
}

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    await connectDB();

    const userObjectId = new mongoose.Types.ObjectId(currentUser.id);
    const startOfToday = getUtcStartOfToday();

    const [
      totalScans,
      dailyScansUsed,
      triedLooksCount,
      shapeAggregation,
      ratingAggregation,
      recentScans,
    ] = await Promise.all([
      Scan.countDocuments({ userId: userObjectId }),
      Scan.countDocuments({
        userId: userObjectId,
        createdAt: { $gte: startOfToday },
      }),
      Scan.countDocuments({ userId: userObjectId, isTried: true }),
      Scan.aggregate([
        { $match: { userId: userObjectId } },
        { $group: { _id: '$faceShape', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Scan.aggregate([
        { $match: { userId: userObjectId, userRating: { $ne: null } } },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$userRating' },
            ratedCount: { $sum: 1 },
          },
        },
      ]),
      Scan.find({ userId: userObjectId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('imageUrl faceShape confidence isTried userRating wasAccurate hairstyles createdAt')
        .lean(),
    ]);

    const mostCommonFaceShape =
      shapeAggregation.length > 0 ? shapeAggregation[0]._id : null;

    const avgRaw = ratingAggregation[0]?.avgRating ?? null;
    const averageRating = avgRaw !== null ? Math.round(avgRaw * 10) / 10 : null;
    const ratedCount = ratingAggregation[0]?.ratedCount ?? 0;

    return NextResponse.json(
      {
        stats: {
          totalScans,
          dailyScansUsed,
          dailyLimit: DAILY_SCAN_LIMIT,
          mostCommonFaceShape,
          triedLooksCount,
          averageRating,
          ratedCount,
          faceShapeDistribution: shapeAggregation.map((item) => ({
            faceShape: item._id,
            count: item.count,
          })),
          recentScans: recentScans.map((doc) => ({
            id: doc._id.toString(),
            imageUrl: doc.imageUrl,
            faceShape: doc.faceShape,
            confidence: doc.confidence,
            isTried: Boolean(doc.isTried),
            userRating: doc.userRating ?? null,
            wasAccurate: doc.wasAccurate ?? null,
            topHairstyle: doc.hairstyles?.[0]?.name || null,
            createdAt: doc.createdAt,
          })),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[STATS_GET_ERROR]', error?.message);
    return NextResponse.json(
      { error: 'Unable to fetch grooming statistics.' },
      { status: 500 }
    );
  }
}
