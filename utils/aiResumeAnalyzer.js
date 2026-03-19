const { GoogleGenerativeAI } = require("@google/generative-ai");
const pdf = require('pdf-parse');
require('dotenv').config();


const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);


async function callGemini(prompt) {
    const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
        generationConfig: {
            responseMimeType: "application/json",
        },
    });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const jsonText = response.text();
    return JSON.parse(jsonText);
}



const analyzeResume = async (fileBuffer, userProfile) => {
    try {
        const data = await pdf(fileBuffer);
        const resumeText = data.text;
        if (!resumeText) {
            throw new Error("Could not extract text from PDF.");
        }

        const prompt = `
            Analyze the following resume for a college student based on their profile.

            **Student Profile:**
            - Branch: ${userProfile.branch}
            - CGPA: ${userProfile.cgpa}
            - Declared Skills: ${userProfile.skills?.join(', ') || 'None'}

            **Resume Content:**
            ---
            ${resumeText}
            ---

            **Instructions:**
            Based on the resume content and the student's profile, provide a JSON object with the following schema:
            {
              "score": "An integer score from 0 to 100 for overall quality.",
              "summary": "A brief, one-sentence constructive feedback.",
              "matchedSkills": "An array of skills from the profile found in the resume.",
              "missingSkills": "An array of skills from the profile NOT found in the resume."
            }
        `;

        const analysisResult = await callGemini(prompt);

        if (typeof analysisResult.score !== 'number' || !analysisResult.summary) {
            throw new Error("AI response is not in the expected format.");
        }

        return analysisResult;

    } catch (error) {
        console.error("Error in Gemini analysis:", error);
        throw new Error("Failed to analyze resume with AI service.");
    }
};



const evaluateResumeForJob = async (resumeText, jobDetails) => {
    try {
        const prompt = `
            You are an expert HR technical recruiter. Evaluate a student's resume against the specific requirements for a job.

            **Job Requirements:**
            - Title: ${jobDetails.title}
            - Required Skills: ${jobDetails.skillsRequired.join(', ')}

            **Resume Content:**
            ---
            ${resumeText}
            ---

            **Instructions:**
            Based *only* on the provided resume content, determine if the candidate is a good match.
            Return a single JSON object with the following schema:
            {
              "isMatch": "A boolean value. Set to true ONLY if the resume explicitly mentions **at least one** of the required skills.",
              "reason": "A brief, one-sentence explanation for your decision. Mention which skill was matched if any."
            }
        `;

        const evaluationResult = await callGemini(prompt);

        if (typeof evaluationResult.isMatch !== 'boolean' || !evaluationResult.reason) {
            throw new Error("AI evaluation response is not in the expected format.");
        }

        return evaluationResult;

    } catch (error) {
        console.error("Error in Gemini job evaluation:", error);
        throw new Error("Failed to evaluate resume against job with AI service.");
    }
};

module.exports = { analyzeResume, evaluateResumeForJob };