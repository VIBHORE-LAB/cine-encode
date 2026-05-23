import type { AppInstance } from "../types/app-instance.js";

export const registerHealthRoutes = async (app: AppInstance): Promise<void> => {
    app.get('/health', async (request, reply) =>{
        reply.send({
            status: "ok",
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version,
        });
    });

    app.get("/ready", async (request, reply) =>{
        reply.send({
            status: "ok",
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version,
        });
    });
}
