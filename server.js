const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const { Groq } = require('groq-sdk');
const { SYSTEM_PROMPTS, buildPrompt } = require('./prompts');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const DB_PATH = path.join(__dirname, 'profile-db.json');

// --- Helper: Call Groq API ---
async function callGroq(systemPrompt, userPrompt) {
    if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY is missing in .env file.");
    
    const completion = await groq.chat.completions.create({
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
        ],
        model: "llama-3.3-70b-versatile", // Updated to the current supported model
        temperature: 0.3, 
        max_tokens: 4000,
    });
    
    // Clean up potential markdown code block artifacts
    let output = completion.choices[0].message.content.trim();
    if (output.startsWith('```')) {
        output = output.replace(/^```[a-z]*\n/, '').replace(/\n```$/, '');
    }
    return output;
}
// --- Endpoints ---
app.get('/api/profile', (req, res) => {
    try {
        const data = fs.readFileSync(DB_PATH, 'utf8');
        res.json(JSON.parse(data));
    } catch (err) {
        res.status(500).json({ error: "Failed to read profile database." });
    }
});

app.post('/api/profile', (req, res) => {
    try {
        fs.writeFileSync(DB_PATH, JSON.stringify(req.body, null, 2));
        res.json({ success: true, message: "Profile saved successfully." });
    } catch (err) {
        res.status(500).json({ error: "Failed to save profile." });
    }
});

app.post('/api/generate-resume', async (req, res) => {
    try {
        const { profile, jobDescription, baseLatex } = req.body;
        if (!jobDescription || !baseLatex) return res.status(400).json({ error: "Job Description and Base LaTeX are required." });

        const userPrompt = buildPrompt(profile, jobDescription, baseLatex);
        const result = await callGroq(SYSTEM_PROMPTS.RESUME, userPrompt);
        res.json({ result });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message || "Failed to generate resume." });
    }
});

app.post('/api/generate-cover-letter', async (req, res) => {
    try {
        const { profile, jobDescription } = req.body;
        if (!jobDescription) return res.status(400).json({ error: "Job Description is required." });

        const userPrompt = buildPrompt(profile, jobDescription);
        const result = await callGroq(SYSTEM_PROMPTS.COVER_LETTER, userPrompt);
        res.json({ result });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message || "Failed to generate cover letter." });
    }
});

app.post('/api/generate-email', async (req, res) => {
    try {
        const { profile, jobDescription } = req.body;
        if (!jobDescription) return res.status(400).json({ error: "Job Description is required." });

        const userPrompt = buildPrompt(profile, jobDescription);
        const result = await callGroq(SYSTEM_PROMPTS.EMAIL, userPrompt);
        res.json({ result });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message || "Failed to generate email." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));