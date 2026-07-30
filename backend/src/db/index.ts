import { sequelize } from "./sequelize.js";
import { Job } from "./models/job.model.js";
import { Scene } from "./models/scene.model.js";
import { EncodingEvent } from "./models/encoding-event.model.js";


export const initDb = async (): Promise<void> => {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });
};

export { sequelize, Job, Scene, EncodingEvent };