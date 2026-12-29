import mongoose from 'mongoose';
const { Schema } = mongoose;
const messageSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    starred: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    delivery: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
    resendId: String,
  },
  { timestamps: true },
);
const assetSchema = new Schema(
  { url: String, publicId: String, resourceType: String, originalName: String },
  { _id: false },
);
const projectSchema = new Schema(
  {
    slug: { type: String, unique: true, required: true },
    title: { type: String, required: true },
    category: String,
    description: String,
    stack: [String],
    details: String,
    features: [String],
    github: String,
    demo: String,
    image: String,
    images: { type: [assetSchema], default: [] },
    featured: Boolean,
  },
  { timestamps: true },
);
const profileSchema = new Schema(
  {
    key: { type: String, unique: true, default: 'main' },
    data: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);
export const Message = mongoose.model('Message', messageSchema);
export const Project = mongoose.model('Project', projectSchema);
export const Profile = mongoose.model('Profile', profileSchema);

// Durable retry records; only server-validated portfolio asset identities are stored.
const assetCleanupSchema = new Schema(
  {
    _id: String,
    publicId: { type: String, required: true },
    resourceType: { type: String, enum: ['raw', 'image'], required: true },
    url: { type: String, required: true },
  },
  { timestamps: true },
);
export const AssetCleanup = mongoose.model('AssetCleanup', assetCleanupSchema);
