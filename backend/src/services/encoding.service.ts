import { ffmpegPath } from "../config/ffmpeg.js";
import path from "node:path";
import fs from "node:fs/promises";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

export const encodingService = {
    async splitScene(
        videoPath: string,
        startTime: number,
        duration: number,
        outputPath: string
    ): Promise<void> {
        const cmd = `"${ffmpegPath}" -y -ss ${startTime} -i "${videoPath}" -t ${duration} -c copy "${outputPath}"`;
        await execAsync(cmd);
    },

    async encodeScene(
        scenePath: string,
        crf: number,
        preset: string,
        codec: string,
        resolution: string,
        outputPath: string
    ): Promise<void> {
        const cmd = `"${ffmpegPath}" -y -i "${scenePath}" -c:v ${codec} -crf ${crf} -preset ${preset} -vf scale=${resolution.replace("x", ":")} -c:a aac "${outputPath}"`;
        await execAsync(cmd);
    },

    async concatScenes(scenePaths: string[], outputPath: string): Promise<void> {
        const listFilePath = path.join(path.dirname(outputPath), `concat-list-${Date.now()}.txt`);

        const listContent = scenePaths
            .map((p) => `file '${path.resolve(p).replace(/\\/g, "/")}'`)
            .join("\n");

        await fs.writeFile(listFilePath, listContent, "utf8");

        try {
            const cmd = `"${ffmpegPath}" -y -f concat -safe 0 -i "${listFilePath}" -c copy "${outputPath}"`;
            await execAsync(cmd);
        } finally {
            await fs.unlink(listFilePath).catch(() => { });
        }
    },
};
