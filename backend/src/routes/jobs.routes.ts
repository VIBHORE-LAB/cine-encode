import { Router } from "express";
import { createJob, getJob, listJobs } from "../controllers/jobs.controller.js";

export const router = Router();

router.post("/", createJob);
router.get("/", listJobs);
router.get("/:id", getJob);
