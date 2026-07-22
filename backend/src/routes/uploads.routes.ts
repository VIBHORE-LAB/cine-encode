import { Router } from "express";
import { uploadVideo } from "../middleware/upload.middleware.js";
import { handleUpload } from "../controllers/uploads.controller.js";

export const router = Router()
router.post("/", uploadVideo.single("file"), handleUpload)