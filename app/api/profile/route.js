import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { getCurrentUser, serializeUser } from '@/lib/auth';
import { ProfileUpdateSchema } from '@/lib/validators';

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    return NextResponse.json({ user: currentUser }, { status: 200 });
  } catch (error) {
    console.error('[PROFILE_GET_ERROR]', error?.message);
    return NextResponse.json(
      { error: 'Unable to load profile.' },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const parsed = ProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || 'Invalid profile settings.',
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    await connectDB();

    const updateFields = {
      gender: parsed.data.gender,
      hairType: parsed.data.hairType,
      beardPreference: parsed.data.beardPreference,
      preferredLanguage: parsed.data.preferredLanguage,
    };

    if (parsed.data.name) {
      updateFields.name = parsed.data.name;
    }

    const updatedUser = await User.findByIdAndUpdate(
      currentUser.id,
      { $set: updateFields },
      { new: true, runValidators: true }
    )
      .select('-passwordHash')
      .lean();

    if (!updatedUser) {
      return NextResponse.json(
        { error: 'User account not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: 'Profile updated successfully.',
        user: serializeUser(updatedUser),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[PROFILE_PUT_ERROR]', error?.message);
    return NextResponse.json(
      { error: 'Unable to update profile right now.' },
      { status: 500 }
    );
  }
}
