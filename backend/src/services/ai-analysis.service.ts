import Groq from "groq-sdk";

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});

export const aiAnalysisService = {
    async predictOptimalCrf(
        sceneIndex: number,
        duration: number,
        motionLevel: number, 
        complexityScore: number 
    ): Promise<{ predictedCrf: number; complexityScore: number }> {
        try {
            const defaultCrf = Number(process.env.DEFAULT_BASE_CRF ?? 24);

            if (!process.env.GROQ_API_KEY) {
                return { predictedCrf: defaultCrf, complexityScore };
            }

            const prompt = `
You are a content-aware video encoding assistant. Analyze visual characteristics of a video scene and determine the optimal Constant Rate Factor (CRF) for H.264 encoding.

Scene Details:
- Duration: ${duration} seconds
- Motion Level (0-100 scale, where 100 is high-speed action): ${motionLevel}
- Complexity Score (0-100 scale, where 100 is heavy texture/detail): ${complexityScore}

Rules for CRF selection:
- High motion/complexity needs a HIGHER CRF (e.g., 25-28) because human eyes cannot catch fine details during fast movement, saving significant bitrate.
- Low motion/high detail needs a LOWER CRF (e.g., 18-21) to preserve fine static textures.
- Default average base CRF is ${defaultCrf}.
- Return ONLY a JSON object formatted exactly as:
{"crf": 22, "complexity": 65}
`;

            const response = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: "You are a precise JSON assistant." },
                    { role: "user", content: prompt },
                ],
                model: process.env.GROQ_MODEL ?? "llama3-70b-8192",
                temperature: 0.1,
                response_format: { type: "json_object" },
            });

            const text = response.choices[0]?.message?.content || "{}";
            const result = JSON.parse(text);

            return {
                predictedCrf: result.crf ?? defaultCrf,
                complexityScore: result.complexity ?? complexityScore,
            };
        } catch (error) {
            console.error(`AI analysis failed for scene ${sceneIndex}, using defaults:`, error);
            return {
                predictedCrf: Number(process.env.DEFAULT_BASE_CRF ?? 24),
                complexityScore,
            };
        }
    },
};
