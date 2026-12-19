import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Scan from '@/models/Scan';
import { ADMIN_EMAIL, getCurrentUser, isAdminUser } from '@/lib/auth';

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

    if (!isAdminUser(currentUser)) {
      return NextResponse.json(
        { error: 'Forbidden: admin access is required.' },
        { status: 403 }
      );
    }

    await connectDB();
    const startOfToday = getUtcStartOfToday();

    const [
      totalUsers,
      adminUsers,
      totalScans,
      scansToday,
      triedLooksCount,
      faceShapeDistribution,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'admin', email: ADMIN_EMAIL }),
      Scan.countDocuments({}),
      Scan.countDocuments({ createdAt: { $gte: startOfToday } }),
      Scan.countDocuments({ isTried: true }),
      Scan.aggregate([
        { $group: { _id: '$faceShape', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      User.find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .select('name email role createdAt')
        .lean(),
    ]);

    return NextResponse.json(
      {
        stats: {
          totalUsers,
          adminUsers,
          standardUsers: Math.max(0, totalUsers - adminUsers),
          totalScans,
          scansToday,
          triedLooksCount,
          faceShapeDistribution: faceShapeDistribution.map((item) => ({
            faceShape: item._id,
            count: item.count,
          })),
          recentUsers: recentUsers.map((u) => ({
            id: u._id.toString(),
            name: u.name,
            email: u.email,
            role:
              u.role === 'admin' && u.email?.toLowerCase() === ADMIN_EMAIL
                ? 'admin'
                : 'user',
            createdAt: u.createdAt,
          })),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[ADMIN_STATS_ERROR]', error?.message);
    return NextResponse.json(
      { error: 'Unable to load admin statistics.' },
      { status: 500 }
    );
  }
}
