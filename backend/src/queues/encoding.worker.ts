import { Worker, Job as BullMQJob } from "bullmq";
import { redisConnection } from "../config/redis.js";
import { Job as SequelizeJob, Scene as SequelizeScene } from "../db/index.js";
import { sceneDetectionService } from "../services/scene-detection.service.js";
import { aiAnalysisService } from "../services/ai-analysis.service.js";
import { encodingService } from "../services/encoding.service.js";
import { cloudinaryService } from "../services/cloudinary.service.js";
import { publishProgressEvent } from "../config/kafka.js";
import path from "node:path";
import fs from "node:fs/promises";
import { createWriteStream } from "node:fs";
import https from "node:https";

const downloadFile = (url: string, destPath: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const file = createWriteStream(destPath);
    const request = https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download original video: Status ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on("finish", () => {
        file.close();
        resolve();
      });
    });

    request.on("error", (err) => {
      fs.unlink(destPath).catch(() => {});
      reject(err);
    });

    file.on("error", (err) => {
      fs.unlink(destPath).catch(() => {});
      reject(err);
    });
  });
};

export const startEncodingWorker = (): Worker => {
  const worker = new Worker(
    "encoding",
    async (bullJob: BullMQJob) => {
      const { jobId, originalUrl } = bullJob.data;

      const dbJob = await SequelizeJob.findByPk(jobId);
      if (!dbJob) throw new Error(`Job ${jobId} not found in database.`);

      await dbJob.update({ status: "processing" });

      await publishProgressEvent(jobId, {
        status: "processing",
        progressPercent: 0,
        currentScene: 0,
        totalScenes: 0,
      });

      const workDir = path.resolve(process.cwd(), `uploads/job-${jobId}`);
      await fs.mkdir(workDir, { recursive: true });

      const localOriginalPath = path.join(workDir, "original.mp4");
      const localFinalPath = path.join(workDir, "final-composite.mp4");

      const splitPaths: string[] = [];
      const encodedPaths: string[] = [];

      try {
        await downloadFile(originalUrl, localOriginalPath);

        const threshold = Number(process.env.SCENE_THRESHOLD ?? 0.4);
        const scenes = await sceneDetectionService.detectScenes(localOriginalPath, threshold);
        await dbJob.update({ totalScenes: scenes.length });

        await publishProgressEvent(jobId, {
          status: "processing",
          progressPercent: 5,
          currentScene: 0,
          totalScenes: scenes.length,
        });

        const sceneRecords = await SequelizeScene.bulkCreate(
          scenes.map((s) => ({
            jobId,
            sceneIndex: s.sceneIndex,
            startTime: s.startTime,
            endTime: s.endTime,
            duration: s.duration,
            status: "pending" as const,
          }))
        );

        for (let i = 0; i < scenes.length; i++) {
          const scene = scenes[i];
          const record = sceneRecords[i];

          await record.update({ status: "processing" });

          const splitPath = path.join(workDir, `split-${scene.sceneIndex}.mp4`);
          const encodedPath = path.join(workDir, `encoded-${scene.sceneIndex}.mp4`);

          splitPaths.push(splitPath);
          encodedPaths.push(encodedPath);

          await encodingService.splitScene(
            localOriginalPath,
            scene.startTime,
            scene.duration,
            splitPath
          );

          const mockMotion = Math.floor(Math.random() * 50) + 20;
          const mockComplexity = Math.floor(Math.random() * 60) + 20;
          const aiResult = await aiAnalysisService.predictOptimalCrf(
            scene.sceneIndex,
            scene.duration,
            mockMotion,
            mockComplexity
          );

          await record.update({
            predictedCrf: aiResult.predictedCrf,
            complexityScore: aiResult.complexityScore,
          });

          await encodingService.encodeScene(
            splitPath,
            aiResult.predictedCrf,
            dbJob.preset,
            dbJob.codec,
            dbJob.targetResolution,
            encodedPath
          );

          await record.update({ status: "completed" });
          await dbJob.update({ processedScenes: i + 1 });

          const progressPercent = Math.round(5 + ((i + 1) / scenes.length) * 85);
          
          await publishProgressEvent(jobId, {
            status: "processing",
            progressPercent,
            currentScene: i + 1,
            totalScenes: scenes.length,
          });
        }

        await encodingService.concatScenes(encodedPaths, localFinalPath);

        const uploadResult = await cloudinaryService.uploadVideo(localFinalPath);

        await dbJob.update({
          status: "completed",
          finalUrl: uploadResult.url,
        });

        await publishProgressEvent(jobId, {
          status: "completed",
          progressPercent: 100,
          finalUrl: uploadResult.url,
        });
      } catch (error) {
        console.error(`Encoding failed for Job ${jobId}:`, error);
        const errMsg = error instanceof Error ? error.message : "Encoding pipeline failed";
        await dbJob.update({
          status: "failed",
          errorMessage: errMsg,
        });

        await publishProgressEvent(jobId, {
          status: "failed",
          errorMessage: errMsg,
        });
        throw error;
      } finally {
        await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
      }
    },
    {
      connection: redisConnection,
      concurrency: Number(process.env.ENCODER_CONCURRENCY ?? 2),
    }
  );

  worker.on("failed", (job, err) => {
    console.error(`BullMQ Job ${job?.id} failed:`, err);
  });

  return worker;
};
