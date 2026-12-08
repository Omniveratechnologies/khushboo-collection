import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    requirement: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

leadSchema.index({ createdAt: -1 });

export default mongoose.model("Lead", leadSchema);
