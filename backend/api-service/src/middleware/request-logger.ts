import type { AppInstance } from "../types/app-instance.js";

export const registerRequestLogger = async (app: AppInstance): Promise<void> => {
    app.addHook("onRequest", async (request) =>{
        request.log.info({
            method: request.method,
            url: request.url,
            headers: request.headers,
            body: request.body,
            query: request.query,
            params: request.params,
            ip: request.ip,
        }, "Request received");
    })


    app.addHook("onResponse" , async (request, reply) =>{
        request.log.info({
            method: request.method,
            url: request.url,
            headers: request.headers,
            body: request.body,
            query: request.query,
            params: request.params,
            ip: request.ip,
        }, "Request received");
    })
}