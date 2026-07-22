import multer from "multer";
import path from "node:path";
import fs from "node:fs";

const uploadDir = path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true })
}


const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path.extname(file.originalname);
        cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    },

})

const videoFileFilter = (
    _req: unknown,
    file: Express.Multer.File,
    cb: multer.FileFilterCallback
) => {
    const allowedMimeTypes = [
        "video/mp4",
        "video/mkv",
        "video/x-matroska",
        "video/quicktime",
        "video/x-msvideo",
        "video/webm",
    ]
    if (allowedMimeTypes.includes(file.mimetype.toLowerCase())) {
        cb(null, true);
    } else {
        cb(new Error("Invalid file format. Only video files (MP4, MKV, MOV, AVI, WEBM) are allowed."));
    }
};
const maxUploadBytes = Number(process.env.MAX_UPLOAD_BYTES ?? 2_147_483_648);

export const uploadVideo = multer({
    storage,
    limits: { fileSize: maxUploadBytes },
    fileFilter: videoFileFilter,
});
