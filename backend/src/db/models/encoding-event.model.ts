import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../sequelize.js";
import { Job } from "./job.model.js";

export interface EncodingEventAttributes {
  id: string;
  jobId: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt?: Date;
}

export type EncodingEventCreationAttributes = Optional<EncodingEventAttributes, "id" | "payload">;

export class EncodingEvent extends Model<EncodingEventAttributes, EncodingEventCreationAttributes> implements EncodingEventAttributes {
  public declare id: string;
  public declare jobId: string;
  public declare eventType: string;
  public declare payload: Record<string, unknown>;
  public declare readonly createdAt: Date;
}

EncodingEvent.init(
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
    eventType: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "event_type",
    },
    payload: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },
  },
  {
    sequelize,
    tableName: "encoding_events",
    timestamps: true,
    updatedAt: false,
    underscored: true,
  }
);

Job.hasMany(EncodingEvent, { foreignKey: "jobId", as: "events", onDelete: "CASCADE" });
EncodingEvent.belongsTo(Job, { foreignKey: "jobId", as: "job" });
