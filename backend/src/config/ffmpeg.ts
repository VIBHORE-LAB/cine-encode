import ffmpeg from "fluent-ffmpeg";
import ffmpegStaticPath from "ffmpeg-static";
import ffprobeStatic from "ffprobe-static";

const ffmpegPath =
  typeof ffmpegStaticPath === "string"
    ? ffmpegStaticPath
    : (ffmpegStaticPath as { default: string | null }).default;

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

ffmpeg.setFfprobePath(ffprobeStatic.path);

export { ffmpeg, ffmpegPath };
