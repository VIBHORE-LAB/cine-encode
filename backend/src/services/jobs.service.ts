import { Job } from "../db/models/job.model.js";
import { Scene } from "../db/models/scene.model.js";
import { addEncodingJob } from "../queues/encoding.queue.js";

export interface CreateJobInput {
  originalFilename: string;
  originalUrl: string;
  targetResolution?: string;
  preset?: string;
  codec?: string;
}

export const jobsService = {
  async createJob(input: CreateJobInput): Promise<Job> {
    const job = await Job.create({
      originalFilename: input.originalFilename,
      originalUrl: input.originalUrl,
      targetResolution: input.targetResolution ?? "1280x720",
      preset: input.preset ?? "medium",
      codec: input.codec ?? "libx264",
      status: "pending",
      totalScenes: 0,
      processedScenes: 0,
    });

    await addEncodingJob(job.id, job.originalUrl);

    return job;
  },

  async getJobById(id: string): Promise<Job | null> {
    return Job.findByPk(id, {
      include: [
        {
          model: Scene,
          as: "scenes",
        },
      ],
    });
  },

  async listJobs(limit = 50, offset = 0): Promise<{ rows: Job[]; count: number }> {
    return Job.findAndCountAll({
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });
  },
};
