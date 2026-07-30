import type { Request, Response } from "express";
import { jobsService } from "../services/jobs.service.js";

export const createJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const { originalFilename, originalUrl, targetResolution, preset, codec } = req.body;

    if (!originalFilename || !originalUrl) {
      res.status(400).json({
        error: {
          code: "BAD_REQUEST",
          message: "originalFilename and originalUrl are required fields.",
        },
      });
      return;
    }

    const job = await jobsService.createJob({
      originalFilename,
      originalUrl,
      targetResolution,
      preset,
      codec,
    });

    res.status(201).json({
      success: true,
      data: job,
    });
  } catch (error) {
    console.error("Create job controller error:", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Failed to create encoding job.",
      },
    });
  }
};

export const getJob = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const job = await jobsService.getJobById(id);

    if (!job) {
      res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: `Job with ID ${id} was not found.`,
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: job,
    });
  } catch (error) {
    console.error("Get job controller error:", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Failed to retrieve job details.",
      },
    });
  }
};

export const listJobs = async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = Number(req.query.limit ?? 50);
    const offset = Number(req.query.offset ?? 0);

    const { rows, count } = await jobsService.listJobs(limit, offset);

    res.status(200).json({
      success: true,
      data: {
        jobs: rows,
        total: count,
        limit,
        offset,
      },
    });
  } catch (error) {
    console.error("List jobs controller error:", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Failed to list jobs.",
      },
    });
  }
};
