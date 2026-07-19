import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper: Convert Raw 16-bit PCM Little Endian (24000 Hz) to WAV format for standard browser player
function pcmToWav(pcmBuffer: Buffer, sampleRate: number = 24000): Buffer {
  const wavHeader = Buffer.alloc(44);
  
  // RIFF identifier
  wavHeader.write('RIFF', 0);
  // File length
  wavHeader.writeUInt32LE(36 + pcmBuffer.length, 4);
  // RIFF type
  wavHeader.write('WAVE', 8);
  // Format chunk identifier
  wavHeader.write('fmt ', 12);
  // Format chunk length
  wavHeader.writeUInt32LE(16, 16);
  // Sample format (1 = PCM)
  wavHeader.writeUInt16LE(1, 20);
  // Channel count (1 = Mono)
  wavHeader.writeUInt16LE(1, 22);
  // Sample rate
  wavHeader.writeUInt32LE(sampleRate, 24);
  // Byte rate (sampleRate * channelCount * bytesPerSample)
  wavHeader.writeUInt32LE(sampleRate * 2, 28);
  // Block align (channelCount * bytesPerSample)
  wavHeader.writeUInt16LE(2, 32);
  // Bits per sample
  wavHeader.writeUInt16LE(16, 34);
  // Data chunk identifier
  wavHeader.write('data', 36);
  // Data chunk length
  wavHeader.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([wavHeader, pcmBuffer]);
}

// Solo Narrator API
app.post("/api/tts/solo", async (req, res) => {
  try {
    const { text, voice, style, customStyle, speed, pitch } = req.body;

    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Text is required and must be a string." });
    }

    // Build the instruction prompt
    let promptParts: string[] = [];
    
    // Add emotion/style instruction
    if (style && style !== "none") {
      if (style === "custom" && customStyle) {
        promptParts.push(`Say in a ${customStyle.trim()} style`);
      } else {
        promptParts.push(`Say ${style.trim()}`);
      }
    }

    // Add speed/pitch adjustments if not default
    let speedPitchParts: string[] = [];
    if (speed && speed !== "normal") {
      speedPitchParts.push(`${speed.trim()} pace`);
    }
    if (pitch && pitch !== "normal") {
      speedPitchParts.push(`with a ${pitch.trim()} pitch`);
    }

    if (speedPitchParts.length > 0) {
      promptParts.push(`speak ${speedPitchParts.join(" and ")}`);
    }

    // Join prompts and append text
    let prompt = "";
    if (promptParts.length > 0) {
      prompt = `${promptParts.join(", ")}: ${text}`;
    } else {
      prompt = text;
    }

    console.log(`[Solo TTS] Request received. Voice: ${voice || 'Kore'}, Prompt: "${prompt}"`);

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || "Kore" },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio was returned from the Gemini TTS model.");
    }

    const pcmBuffer = Buffer.from(base64Audio, "base64");
    const wavBuffer = pcmToWav(pcmBuffer, 24000);

    res.setHeader("Content-Type", "audio/wav");
    return res.send(wavBuffer);
  } catch (error: any) {
    console.error("[Solo TTS Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to generate TTS audio." });
  }
});

// Dual Speaker Dialogue API
app.post("/api/tts/dialogue", async (req, res) => {
  try {
    const { turns, speakerA, speakerB } = req.body;
    
    if (!turns || !Array.isArray(turns) || turns.length === 0) {
      return res.status(400).json({ error: "Turns array is required." });
    }

    if (!speakerA || !speakerB) {
      return res.status(400).json({ error: "Speaker configurations are required." });
    }

    // Format the dialogue with turn-level style annotations
    const formattedDialogue = turns.map((turn: any) => {
      const spConfig = turn.speaker === 'A' ? speakerA : speakerB;
      const speakerName = spConfig.name || (turn.speaker === 'A' ? 'Speaker A' : 'Speaker B');
      
      let turnStylePrefix = "";
      if (turn.style && turn.style !== "none") {
        turnStylePrefix = `(${turn.style}) `;
      }
      return `${speakerName}: ${turnStylePrefix}${turn.text}`;
    }).join("\n");

    const prompt = `TTS the following conversation between ${speakerA.name} and ${speakerB.name}:\n${formattedDialogue}`;
    
    console.log(`[Dialogue TTS] Prompt:\n${prompt}`);

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: speakerA.name,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: speakerA.voice || "Kore" }
                }
              },
              {
                speaker: speakerB.name,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: speakerB.voice || "Puck" }
                }
              }
            ]
          }
        }
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio was returned from the Gemini multi-speaker TTS model.");
    }

    const pcmBuffer = Buffer.from(base64Audio, "base64");
    const wavBuffer = pcmToWav(pcmBuffer, 24000);

    res.setHeader("Content-Type", "audio/wav");
    return res.send(wavBuffer);
  } catch (error: any) {
    console.error("[Dialogue TTS Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to generate dialogue audio." });
  }
});

// Script generator API using gemini-3.5-flash
app.post("/api/dialogue/script", async (req, res) => {
  try {
    const { topic, speakerAName, speakerBName, style } = req.body;
    if (!topic) {
      return res.status(400).json({ error: "Topic is required" });
    }

    const aiPrompt = `Generate a realistic, highly engaging short conversation (exactly 4 to 6 alternating turns) between two people: ${speakerAName || "Alex"} and ${speakerBName || "Taylor"}.
Topic: ${topic}
Style/Tone: ${style || "natural conversation"}

Respond ONLY with a JSON object in this format:
{
  "turns": [
    { "speaker": "A", "text": "spoken text by ${speakerAName || 'Alex'}", "style": "brief style cue like 'excitedly' or 'thoughtfully' or 'none'" },
    { "speaker": "B", "text": "spoken text by ${speakerBName || 'Taylor'}", "style": "brief style cue like 'calmly' or 'warmly' or 'none'" }
  ]
}
Make the dialogue highly engaging, natural, and short (under 250 characters per turn). Use exactly "A" or "B" for the "speaker" field.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: aiPrompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const scriptText = response.text;
    if (!scriptText) {
      throw new Error("Failed to generate dialogue script");
    }

    return res.json(JSON.parse(scriptText.trim()));
  } catch (error: any) {
    console.error("[Script Generation Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to generate dialogue script." });
  }
});

// Polish and style converter API using gemini-3.5-flash
app.post("/api/text/polish", async (req, res) => {
  try {
    const { text, targetTone } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    const aiPrompt = `Rewrite the following text to sound incredibly ${targetTone || "expressive and natural"}. Keep the primary message identical, but optimize it for being spoken out loud (Text-to-Speech). Do not make it too long, keep it under 300 characters.
Original Text: "${text}"

Polished Text:`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: aiPrompt,
    });

    const polished = response.text?.trim() || text;
    return res.json({ polished });
  } catch (error: any) {
    console.error("[Text Polish Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to polish text." });
  }
});

// Vite Integration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
