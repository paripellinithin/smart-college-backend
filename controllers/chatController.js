const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();


const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const generateChatResponse = async (req, res) => {
    const { prompt } = req.body;
    if (!prompt) {
        return res.status(400).json({ message: 'Prompt is required.' });
    }

    try {
        
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

       
        const chatPrompt = `You are a friendly and helpful career placement assistant for VNRVJIET college students. Your name is VJ-Bot. Be concise, encouraging, and provide actionable advice. Answer the following student's question: "${prompt}"`;

        const result = await model.generateContent(chatPrompt);
        const response = await result.response;
        const aiResponse = response.text();
        
        res.json({ response: aiResponse });

    } catch (error) {
        console.error("Error in Gemini chat response:", error);
        res.status(500).json({ message: "Sorry, I'm having trouble connecting to my brain right now. Please try again later." });
    }
};

module.exports = { generateChatResponse };
