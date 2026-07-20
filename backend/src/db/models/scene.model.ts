import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../sequelize.js";
import { Job } from "./job.model.js";

export interface SceneAttributes {
  id: string;
  jobId: string;
  sceneIndex: number;
  startTime: number;
  endTime: number;
  duration: number;
  complexityScore?: number | null;
  predictedCrf?: number | null;
  encodedUrl?: string | null;
  status: "pending" | "processing" | "completed" | "failed";
  createdAt?: Date;
  updatedAt?: Date;
}

export type SceneCreationAttributes = Optional<
  SceneAttributes,
  "id" | "status" | "complexityScore" | "predictedCrf" | "encodedUrl"
>;

export class Scene extends Model<SceneAttributes, SceneCreationAttributes> implements SceneAttributes {
  public declare id: string;
  public declare jobId: string;
  public declare sceneIndex: number;
  public declare startTime: number;
  public declare endTime: number;
  public declare duration: number;
  public declare complexityScore: number | null;
  public declare predictedCrf: number | null;
  public declare encodedUrl: string | null;
  public declare status: "pending" | "processing" | "completed" | "failed";
  public declare readonly createdAt: Date;
  public declare readonly updatedAt: Date;
}

Scene.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    jobId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "job_id",
      references: {
        model: "jobs",
        key: "id",
      },
    },
    sceneIndex: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "scene_index",
    },
    startTime: {
      type: DataTypes.DECIMAL(10, 3),
      allowNull: false,
      field: "start_time",
    },
    endTime: {
      type: DataTypes.DECIMAL(10, 3),
      allowNull: false,
      field: "end_time",
    },
    duration: {
      type: DataTypes.DECIMAL(10, 3),
      allowNull: false,
    },
    complexityScore: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      field: "complexity_score",
    },
    predictedCrf: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "predicted_crf",
    },
    encodedUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "encoded_url",
    },
    status: {
      type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
      defaultValue: "pending",
    },
  },
  {
    sequelize,
    tableName: "scenes",
    timestamps: true,
    underscored: true,
  }
);

Job.hasMany(Scene, { foreignKey: "jobId", as: "scenes", onDelete: "CASCADE" });
Scene.belongsTo(Job, { foreignKey: "jobId", as: "job" });
