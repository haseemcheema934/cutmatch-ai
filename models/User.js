import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  passwordHash: {
    type: String,
    required: [true, 'Password hash is required'],
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
    required: true,
    index: true,
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    default: 'male',
  },
  hairType: {
    type: String,
    enum: ['straight', 'wavy', 'curly', 'coily', 'thinning'],
    default: 'straight',
  },
  beardPreference: {
    type: String,
    enum: ['none', 'stubble', 'short', 'full'],
    default: 'short',
  },
  preferredLanguage: {
    type: String,
    enum: ['en', 'ur'],
    default: 'en',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const User = mongoose.models.User || mongoose.model('User', UserSchema);

export default User;
