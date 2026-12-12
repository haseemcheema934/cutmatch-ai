import mongoose from 'mongoose';

const RecommendationItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    whyItSuits: {
      type: String,
      required: true,
      trim: true,
    },
    barberInstructionsEn: {
      type: String,
      required: true,
      trim: true,
    },
    barberInstructionsUr: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const ScanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  imageUrl: {
    type: String,
    required: true,
  },
  ratios: {
    forehead: { type: Number, default: null },
    cheekbone: { type: Number, default: null },
    jaw: { type: Number, default: null },
    lengthToWidth: { type: Number, default: null },
  },
  faceShape: {
    type: String,
    enum: ['Oval', 'Square', 'Round', 'Heart', 'Diamond', 'Oblong'],
    required: true,
  },
  confidence: {
    type: Number,
    min: 0,
    max: 100,
    required: true,
  },
  proportionSummary: {
    type: String,
    required: true,
  },
  hairstyles: {
    type: [RecommendationItemSchema],
    default: [],
  },
  beardOrStyling: {
    type: [RecommendationItemSchema],
    default: [],
  },
  avoidStyles: {
    type: [String],
    default: [],
  },
  isTried: {
    type: Boolean,
    default: false,
  },
  userRating: {
    type: Number,
    min: 1,
    max: 5,
    default: null,
  },
  wasAccurate: {
    type: Boolean,
    default: null,
  },
  modelVersion: {
    type: String,
    default: 'gemini-2.5-flash',
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

ScanSchema.index({ userId: 1, createdAt: -1 });

const Scan = mongoose.models.Scan || mongoose.model('Scan', ScanSchema);

export default Scan;
