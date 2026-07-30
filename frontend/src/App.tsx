import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { io, Socket } from "socket.io-client";
import {
  UploadCloud,
  Film,
  Play,
  CheckCircle,
  AlertCircle,
  Clock,
  Download,
  X,
  Layers,
  RefreshCw
} from "lucide-react";

const API_BASE = "http://localhost:3001";

interface Scene {
  id: string;
  sceneIndex: number;
  startTime: number;
  endTime: number;
  duration: number;
  complexityScore: number | null;
  predictedCrf: number | null;
  status: "pending" | "processing" | "completed" | "failed";
}

interface Job {
  id: string;
  originalFilename: string;
  originalUrl: string;
  targetResolution: string;
  preset: string;
  codec: string;
  status: "pending" | "processing" | "completed" | "failed";
  finalUrl: string | null;
  totalScenes: number;
  processedScenes: number;
  errorMessage: string | null;
  createdAt: string;
  scenes?: Scene[];
  progressPercent?: number;
}

export default function App() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [file, setFile] = useState<File | null>(null);

  // Encoding configurations
  const [resolution, setResolution] = useState("1280x720");
  const [preset, setPreset] = useState("medium");
  const [codec, setCodec] = useState("libx264");

  // Selected job details modal
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const socketRefs = useRef<{ [jobId: string]: Socket }>({});

  const fetchJobs = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/v1/jobs`);
      if (response.data?.success) {
        setJobs(response.data.data.jobs);
      }
    } catch (error) {
      console.error("Failed to load jobs list:", error);
    }
  };

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 10000); // 10s fallback polling
    return () => {
      clearInterval(interval);
      // Clean up all socket connections on unmount
      Object.values(socketRefs.current).forEach((s) => s.disconnect());
    };
  }, []);

  // Set up socket listeners for processing jobs
  useEffect(() => {
    jobs.forEach((job) => {
      if (job.status === "processing" || job.status === "pending") {
        if (!socketRefs.current[job.id]) {
          const socket = io(API_BASE, {
            query: { jobId: job.id },
          });

          socket.on("progress", (data: any) => {
            setJobs((prevJobs) =>
              prevJobs.map((j) => {
                if (j.id === data.jobId) {
                  return {
                    ...j,
                    status: data.status,
                    progressPercent: data.progressPercent,
                    processedScenes: data.currentScene || j.processedScenes,
                    totalScenes: data.totalScenes || j.totalScenes,
                    finalUrl: data.finalUrl || j.finalUrl,
                    errorMessage: data.errorMessage || j.errorMessage,
                  };
                }
                return j;
              })
            );

            // Also update modal in real-time if open
            setSelectedJob((currentSelected) => {
              if (currentSelected && currentSelected.id === data.jobId) {
                return {
                  ...currentSelected,
                  status: data.status,
                  progressPercent: data.progressPercent,
                  processedScenes: data.currentScene || currentSelected.processedScenes,
                  totalScenes: data.totalScenes || currentSelected.totalScenes,
                  finalUrl: data.finalUrl || currentSelected.finalUrl,
                  errorMessage: data.errorMessage || currentSelected.errorMessage,
                };
              }
              return currentSelected;
            });
          });

          socketRefs.current[job.id] = socket;
        }
      } else {
        // Clean up socket if job transitions to completed/failed
        if (socketRefs.current[job.id]) {
          socketRefs.current[job.id].disconnect();
          delete socketRefs.current[job.id];
        }
      }
    });
  }, [jobs]);

  const selectJobDetails = async (job: Job) => {
    try {
      const response = await axios.get(`${API_BASE}/api/v1/jobs/${job.id}`);
      if (response.data?.success) {
        setSelectedJob(response.data.data);
      }
    } catch (error) {
      console.error("Failed to load job details:", error);
      setSelectedJob(job); // fallback to list state
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("file", file);

    try {
      // 1. Upload video asset to server
      const uploadRes = await axios.post(`${API_BASE}/api/v1/uploads`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          const percent = Math.round(
            (progressEvent.loaded * 100) / (progressEvent.total || 1)
          );
          setUploadProgress(percent);
        },
      });

      if (!uploadRes.data?.success) throw new Error("Upload failed");

      const { originalFilename, originalUrl } = uploadRes.data.data;

      // 2. Dispatch transcode job request
      await axios.post(`${API_BASE}/api/v1/jobs`, {
        originalFilename,
        originalUrl,
        targetResolution: resolution,
        preset,
        codec,
      });

      setFile(null);
      fetchJobs();
    } catch (err) {
      alert("Failed to submit transcode job. Verify server connections.");
      console.error(err);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const renderStatusBadge = (status: Job["status"]) => {
    switch (status) {
      case "completed":
        return (
          <span className="badge badge-completed">
            <CheckCircle size={12} style={{ marginRight: 4 }} /> Completed
          </span>
        );
      case "processing":
        return (
          <span className="badge badge-processing">
            <RefreshCw size={12} className="logo-icon" style={{ marginRight: 4, animation: "spin 2s linear infinite" }} /> Processing
          </span>
        );
      case "failed":
        return (
          <span className="badge badge-failed">
            <AlertCircle size={12} style={{ marginRight: 4 }} /> Failed
          </span>
        );
      default:
        return (
          <span className="badge badge-pending">
            <Clock size={12} style={{ marginRight: 4 }} /> Pending
          </span>
        );
    }
  };

  return (
    <div className="dashboard">
      <header>
        <div className="logo">
          <Film className="logo-icon" />
          <h1>Cine<span>Encode</span></h1>
        </div>
        <div style={{ fontSize: "0.875rem", color: "var(--text-muted)", fontWeight: 500 }}>
          Content-Aware Video Transcoder
        </div>
      </header>

      <div className="main-grid">
        {/* Left Side: Upload Panel */}
        <section>
          <div className="card">
            <h2 className="card-title">New Encoding Job</h2>
            <form onSubmit={handleSubmit}>
              <div
                className="dropzone"
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <input
                  type="file"
                  id="file-input"
                  style={{ display: "none" }}
                  accept="video/*"
                  onChange={handleFileChange}
                  disabled={uploading}
                />
                <UploadCloud className="dropzone-icon" />
                <div className="dropzone-text">
                  {file ? file.name : "Select video file to transcode"}
                </div>
                <div className="dropzone-subtext">
                  Supports MP4, MKV, MOV up to 2GB
                </div>
              </div>

              {uploading && (
                <div style={{ marginTop: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: "0.25rem" }}>
                    <span style={{ color: "var(--text-muted)" }}>Uploading to Cloudinary...</span>
                    <span style={{ fontWeight: 600 }}>{uploadProgress}%</span>
                  </div>
                  <div className="progress-container">
                    <div className="progress-bar" style={{ width: `${uploadProgress}%` }}></div>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Target Resolution</label>
                <select
                  className="form-select"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  disabled={uploading}
                >
                  <option value="1920x1080">Full HD (1080p)</option>
                  <option value="1280x720">HD (720p)</option>
                  <option value="854x480">SD (480p)</option>
                  <option value="640x360">Low (360p)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Encoding Speed Preset</label>
                <select
                  className="form-select"
                  value={preset}
                  onChange={(e) => setPreset(e.target.value)}
                  disabled={uploading}
                >
                  <option value="fast">Fast</option>
                  <option value="medium">Medium (Recommended)</option>
                  <option value="slow">Slow (Higher Quality)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Video Codec</label>
                <select
                  className="form-select"
                  value={codec}
                  onChange={(e) => setCodec(e.target.value)}
                  disabled={uploading}
                >
                  <option value="libx264">H.264 (AVC)</option>
                  <option value="libx265">H.265 (HEVC)</option>
                </select>
              </div>

              <button
                type="submit"
                className="btn"
                disabled={!file || uploading}
              >
                <Play size={16} /> Start Encoding
              </button>
            </form>
          </div>
        </section>

        {/* Right Side: Jobs List */}
        <section>
          <div className="card" style={{ minHeight: "450px" }}>
            <h2 className="card-title">Processing queue</h2>
            {jobs.length === 0 ? (
              <div className="empty-state">
                <Film className="empty-icon" />
                <p>No transcode jobs submitted yet.</p>
              </div>
            ) : (
              <div className="jobs-list">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="job-item"
                    onClick={() => selectJobDetails(job)}
                  >
                    <div className="job-info" style={{ flex: 1 }}>
                      <div className="job-filename">{job.originalFilename}</div>
                      <div className="job-meta">
                        <span>Res: {job.targetResolution}</span>
                        <span>Codec: {job.codec}</span>
                        {job.status === "processing" && (
                          <span style={{ color: "var(--primary)", fontWeight: 600 }}>
                            Scene {job.processedScenes}/{job.totalScenes}
                          </span>
                        )}
                      </div>
                      
                      {job.status === "processing" && (
                        <div style={{ marginTop: "0.5rem", width: "90%" }}>
                          <div className="progress-container">
                            <div
                              className="progress-bar"
                              style={{ width: `${job.progressPercent || 0}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div>{renderStatusBadge(job.status)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Selected Job details Modal */}
      {selectedJob && (
        <div className="modal-overlay" onClick={() => setSelectedJob(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedJob(null)}>
              <X size={20} />
            </button>
            
            <div className="modal-header">
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                {selectedJob.originalFilename}
              </h2>
              <div className="modal-subtitle">Job ID: {selectedJob.id}</div>
              <div style={{ marginTop: "1rem" }}>
                {renderStatusBadge(selectedJob.status)}
              </div>
            </div>

            <div style={{ borderTop: "1px solid var(--border)", paddingTop: "1.25rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", fontSize: "0.875rem" }}>
                <div>
                  <span style={{ color: "var(--text-muted)" }}>Target Resolution:</span>
                  <strong style={{ display: "block", color: "var(--text-main)", marginTop: "0.125rem" }}>
                    {selectedJob.targetResolution}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)" }}>Codec / Preset:</span>
                  <strong style={{ display: "block", color: "var(--text-main)", marginTop: "0.125rem" }}>
                    {selectedJob.codec} ({selectedJob.preset})
                  </strong>
                </div>
              </div>
            </div>

            {selectedJob.status === "completed" && selectedJob.finalUrl && (
              <a
                href={selectedJob.finalUrl}
                target="_blank"
                rel="noreferrer"
                className="btn"
                style={{ marginTop: "1.5rem", textDecoration: "none" }}
              >
                <Download size={16} /> Download Transcoded Video
              </a>
            )}

            {selectedJob.status === "failed" && selectedJob.errorMessage && (
              <div style={{
                marginTop: "1.5rem",
                padding: "1rem",
                backgroundColor: "var(--danger-light)",
                border: "1px solid var(--danger)",
                borderRadius: "var(--radius-sm)",
                color: "var(--danger)",
                fontSize: "0.875rem"
              }}>
                <strong>Error: </strong> {selectedJob.errorMessage}
              </div>
            )}

            {/* Scenes Splitting and AI CRF Prediction status */}
            <div style={{ marginTop: "2rem" }}>
              <h3 style={{ fontSize: "0.9375rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Layers size={16} /> AI Scene Analysis
              </h3>
              
              {!selectedJob.scenes || selectedJob.scenes.length === 0 ? (
                <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  Scenes metadata will appear once the splitting process begins.
                </div>
              ) : (
                <div className="scenes-grid">
                  {selectedJob.scenes.map((scene) => (
                    <div key={scene.id} className="scene-card">
                      <div className="scene-left">
                        <span className="scene-title">Scene segment #{scene.sceneIndex + 1}</span>
                        <span className="scene-time">
                          {Number(scene.startTime).toFixed(2)}s to {Number(scene.endTime).toFixed(2)}s ({Number(scene.duration).toFixed(2)}s)
                        </span>
                      </div>
                      <div className="scene-right">
                        {scene.predictedCrf ? (
                          <>
                            <div className="scene-crf">CRF {scene.predictedCrf}</div>
                            <div className="scene-complexity">Complexity: {scene.complexityScore}%</div>
                          </>
                        ) : (
                          <span style={{ color: "var(--text-muted)" }}>Analyzing...</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
