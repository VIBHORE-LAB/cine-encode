import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../sequelize.js";
export interface JobAttributes {
    id: string;
    originalFilename: string;
    originalUrl: string;
    targetResolution: string;
    preset: string;
    codec: string;
    status: "pending" | "processing" | "completed" | "failed";
    finalUrl?: string | null;
    totalScenes: number;
    processedScenes: number;
    errorMessage?: string | null;
    createdAt?: Date;
    updatedAt?: Date;
}

export type JobCreationAttributes = Optional<
  JobAttributes,
  "id" | "targetResolution" | "preset" | "codec" | "status" | "totalScenes" | "processedScenes"
>;
export class Job extends Model<JobAttributes, JobCreationAttributes> implements JobAttributes {
  public declare id: string;
  public declare originalFilename: string;
  public declare originalUrl: string;
  public declare targetResolution: string;
  public declare preset: string;
  public declare codec: string;
  public declare status: "pending" | "processing" | "completed" | "failed";
  public declare finalUrl: string | null;
  public declare totalScenes: number;
  public declare processedScenes: number;
  public declare errorMessage: string | null;
  public declare readonly createdAt: Date;
  public declare readonly updatedAt: Date;
}

Job.init({
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
    },
    originalFilename: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    originalUrl: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    targetResolution: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "4K",
    },
    preset: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "default",
    },
    codec: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "h264",
    },
    status: {
        type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
        allowNull: false,
        defaultValue: "pending",
    },
    finalUrl: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    totalScenes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
    },
    processedScenes: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
    },
    errorMessage: {
        type: DataTypes.STRING,
        allowNull: true,
    },
  }, {
    sequelize,
    tableName: "jobs",
  });
