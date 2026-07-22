import type { Request, Response } from "express";
import { cloudinaryService } from "../services/cloudinary.service.js";

export const handleUpload = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        error: {
          code: "BAD_REQUEST",
          message: "No video file was provided in the request.",
        },
      });
      return;
    }

    const localPath = req.file.path;
    const originalFilename = req.file.originalname;

    // 1. Upload video asset to Cloudinary
    const cloudinaryResult = await cloudinaryService.uploadVideo(localPath);

    // 2. Cleanup temporary local file asynchronously
    await cloudinaryService.deleteLocalFile(localPath);

    // 3. Return upload details to client
    res.status(200).json({
      success: true,
      data: {
        originalFilename,
        originalUrl: cloudinaryResult.url,
        publicId: cloudinaryResult.publicId,
        bytes: cloudinaryResult.bytes,
        format: cloudinaryResult.format,
        duration: cloudinaryResult.duration,
      },
    });
  } catch (error) {
    console.error("Upload controller error:", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Failed to upload video file.",
      },
    });
  }
};
