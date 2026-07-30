import { ffmpeg, ffmpegPath } from "../config/ffmpeg.js";
import { exec } from "node:child_process";
import { resolve } from "node:path";
import { promisify } from "node:util";

const execAsync = promisify(exec);

export interface  DetectedScene {
    sceneIndex: number;
    startTime: number;
    endTime: number;
    duration: number;
}

export const sceneDetectionService = {
    async detectScenes(videoPath: string, threshold = 0.4): Promise<DetectedScene[]>{
        try{
            const filter = `select='gt(scene, ${threshold})', showinfo`;
            const {stderr} = await execAsync(
                `"${ffmpegPath}" -i "${videoPath}" -filter:v "${filter}" -f null -`
            );
            const matches = stderr.match(/pts_time:\d+(\.\d+)?/g) || [];
            const timestamps = matches.map((m) => parseFloat(m.split(":")[1])).sort((a,b) => a-b);
            const duration = await this.getVideoDuration(videoPath);
            const sceneTimes = [0, ...timestamps, duration];
            const uniqueTimes = Array.from(new Set(sceneTimes)).sort((a,b) => a-b);
            const scenes: DetectedScene[] = [];
            let index = 0;
            for(let i=0;i<uniqueTimes.length -1;i++){
                const startTime = uniqueTimes[i];
                const endTime = uniqueTimes[i+1];
                const sceneDuration = endTime - startTime;

                if(sceneDuration >=0.5){
                    scenes.push({
                        sceneIndex: index++,
                        startTime,
                        endTime,
                        duration: sceneDuration
                    })
                }
            }
               if(scenes.length === 0){
                scenes.push({
                    sceneIndex: 0,
                    startTime: 0,
                    endTime: duration,
                    duration,
                })
               }return scenes;
            

        } catch(error){
            console.error("failed to detect scenes:", error);
            throw error;
        }
    },

    async getVideoDuration(videoPath: string): Promise<number>{
        return new Promise((resolve, reject) =>{
            ffmpeg.ffprobe(videoPath, (err,metadata) =>{
                if(err) return reject (err);
                resolve(metadata.format.duration ?? 0);
            })
        })
    }
}
