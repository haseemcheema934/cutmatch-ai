import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { RegisterSchema } from '@/lib/validators';
import { attachAuthCookie, serializeUser, signToken } from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || 'Please check your registration details.',
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, password, gender, hairType, beardPreference, preferredLanguage } =
      parsed.data;

    await connectDB();

    const existingUser = await User.findOne({ email: email.toLowerCase() }).lean();
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'user',
      ...(gender ? { gender } : {}),
      ...(hairType ? { hairType } : {}),
      ...(beardPreference ? { beardPreference } : {}),
      ...(preferredLanguage ? { preferredLanguage } : {}),
    });

    const serialized = serializeUser(user);
    const token = await signToken({
      sub: user._id.toString(),
      email: user.email,
      role: serialized.role,
    });

    const response = NextResponse.json(
      {
        message: 'Account created successfully.',
        user: serialized,
      },
      { status: 201 }
    );

    return attachAuthCookie(response, token);
  } catch (error) {
    console.error('[REGISTER_ERROR]', error?.message);
    return NextResponse.json(
      { error: 'Unable to create account right now. Please try again.' },
      { status: 500 }
    );
  }
}
