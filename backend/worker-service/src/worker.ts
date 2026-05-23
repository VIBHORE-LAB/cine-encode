import { logger } from "../../shared/logger.js";


export type WorkerRunTime = {
    start: () => Promise<void>;
    stop:() => Promise<void>;
}

export const createWorkerRuntime = () :WorkerRunTime =>{
    let running = false;
    return {
        async start() {
            if(running) return;
          running = true;
          logger.info("Worker runtime started");
        
        },

        async stop() {
            if(!running) return;
            running = false;
            logger.info("Worker runtime stopped");
        }
    }
}