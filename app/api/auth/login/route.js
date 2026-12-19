import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import User from '@/models/User';
import { LoginSchema } from '@/lib/validators';
import {
  attachAuthCookie,
  resolveEffectiveRole,
  serializeUser,
  signToken,
} from '@/lib/auth';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide a valid email and password.' },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    await connectDB();

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const expectedRole = resolveEffectiveRole(user);
    if (user.role !== expectedRole) {
      await User.updateOne({ _id: user._id }, { $set: { role: expectedRole } });
      user.role = expectedRole;
    }

    const serialized = serializeUser(user);
    const token = await signToken({
      sub: user._id.toString(),
      email: user.email,
      role: serialized.role,
    });

    const response = NextResponse.json(
      {
        message: 'Signed in successfully.',
        user: serialized,
      },
      { status: 200 }
    );

    return attachAuthCookie(response, token);
  } catch (error) {
    console.error('[LOGIN_ERROR]', error?.message);
    return NextResponse.json(
      { error: 'Unable to sign in right now. Please try again.' },
      { status: 500 }
    );
  }
}
