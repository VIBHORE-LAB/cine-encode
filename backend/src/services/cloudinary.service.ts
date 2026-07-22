import { cloudinary } from "../config/cloudinary.js";
import fs from "node:fs/promises";

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  duration?: number;
  format?: string;
  bytes?: number;
}

export const cloudinaryService = {
  async uploadVideo(localFilePath: string): Promise<CloudinaryUploadResult> {
    try {
      const folder = process.env.CLOUDINARY_FOLDER ?? "cineencode";
      const result = await cloudinary.uploader.upload(localFilePath, {
        resource_type: "video",
        folder,
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
        duration: result.duration,
        format: result.format,
        bytes: result.bytes,
      };
    } catch (error) {
      console.error("Cloudinary upload failed:", error);
      throw error;
    }
  },

  async deleteLocalFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.error(`Failed to delete temporary local file at ${filePath}:`, error);
    }
  },
};
