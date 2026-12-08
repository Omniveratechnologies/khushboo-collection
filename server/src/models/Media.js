import mongoose from "mongoose";

const mediaSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 100, default: "" },
    mediaType: { type: String, enum: ["image", "video"], default: "image", index: true },
    category: {
      type: String,
      enum: [
        "hero",
        "festive",
        "sarees",
        "celebration",
        "campaign",
        "craft",
        "showcase",
        "outfits",
        "story-portfolio",
        "story-establishment",
        "story-weaving-network",
      ],
      required: true,
      index: true,
    },
    url: { type: String, required: true },
    publicId: { type: String, required: true, unique: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
  },
  { timestamps: true },
);

mediaSchema.index({ createdAt: -1 });
mediaSchema.index({ category: 1, mediaType: 1 });

export default mongoose.model("Media", mediaSchema);
