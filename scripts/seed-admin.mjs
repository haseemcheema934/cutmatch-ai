/**
 * Safe MongoDB role-seeding script for CutMatch AI.
 *
 * Usage:
 *   MONGODB_URI="..." node scripts/seed-admin.mjs
 *   # Optional (only needed if the admin account does not exist yet):
 *   MONGODB_URI="..." ADMIN_EMAIL="haseemcheema934@gmail.com" ADMIN_PASSWORD="..." node scripts/seed-admin.mjs
 *
 * Equivalent mongosh commands:
 *   db.users.updateMany({ email: { $ne: "haseemcheema934@gmail.com" } }, { $set: { role: "user" } });
 *   db.users.updateOne({ email: "haseemcheema934@gmail.com" }, { $set: { role: "admin" } });
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'haseemcheema934@gmail.com')
  .trim()
  .toLowerCase();
const MONGODB_URI = process.env.MONGODB_URI?.trim();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_NAME = (process.env.ADMIN_NAME || 'CutMatch Admin').trim();

if (!MONGODB_URI) {
  console.error('Error: MONGODB_URI environment variable is required.');
  process.exit(1);
}

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.models.User || mongoose.model('User', UserSchema);

async function run() {
  try {
    await mongoose.connect(MONGODB_URI, { bufferCommands: false });

    // 1. Demote every account other than ADMIN_EMAIL to standard user
    const demoteResult = await User.updateMany(
      { email: { $ne: ADMIN_EMAIL } },
      { $set: { role: 'user' } }
    );

    // 2. Promote ADMIN_EMAIL if it exists, or create it only when ADMIN_PASSWORD is supplied
    const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });

    if (existingAdmin) {
      const update = { role: 'admin' };
      if (ADMIN_PASSWORD) {
        if (ADMIN_PASSWORD.length < 8) {
          throw new Error('ADMIN_PASSWORD must be at least 8 characters.');
        }
        update.passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
      }
      await User.updateOne({ _id: existingAdmin._id }, { $set: update });
      console.log(
        `Updated admin role for ${ADMIN_EMAIL} (password ${ADMIN_PASSWORD ? 'rotated' : 'unchanged'}).`
      );
    } else if (ADMIN_PASSWORD) {
      if (ADMIN_PASSWORD.length < 8) {
        throw new Error('ADMIN_PASSWORD must be at least 8 characters.');
      }
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        passwordHash,
        role: 'admin',
      });
      console.log(`Created admin account for ${ADMIN_EMAIL}.`);
    } else {
      console.log(
        `Warning: ${ADMIN_EMAIL} does not exist yet. Sign up via the app first or re-run with ADMIN_PASSWORD set.`
      );
    }

    console.log(
      `Ensured standard role ('user') for other accounts (matched: ${demoteResult.matchedCount}, modified: ${demoteResult.modifiedCount}).`
    );
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('Seed failed:', err?.message || err);
  process.exit(1);
});
