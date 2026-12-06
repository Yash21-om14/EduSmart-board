import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface AiTutorRequestBody {
  prompt?: string;
  boardTitle?: string;
  pageTitle?: string;
  boardItemsSummary?: string;
  history?: ChatMessage[];
}

interface RecognizeRepeaterBody {
  imageBase64?: string;
}

type VoiceMode = 'auto' | 'text' | 'math' | 'hindi';

interface VoiceTranscribeBody {
  audioBase64?: string;
  mimeType?: string;
  mode?: VoiceMode;
}

interface FormatVoiceTextBody {
  transcript?: string;
  mode?: VoiceMode;
}

interface TtsBody {
  text?: string;
  style?: string;
}

// Module-scope v1beta client for Gemini 3.8 TTS (required for speechMetadata & speechConfig)
const ttsAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

async function formatSpokenTranscript(
  ai: GoogleGenAI,
  rawTranscript: string,
  mode: VoiceMode
): Promise<{
  formattedText: string;
  detectedCategory: 'text' | 'formula' | 'hindi';
  suggestedElement: 'text' | 'equation';
}> {
  const modePromptMap: Record<VoiceMode, string> = {
    auto: 'Auto-detect whether the speaker spoke English prose, Hindi (output in clean Devanagari script), or a mathematical expression/formula/term (convert words like squared, root, theta, integral, pi, fraction, plus or minus into clean Unicode math symbols).',
    text: 'Format cleanly as crisp classroom English text. Preserve phrases like "count 1 to 20" or "table of 5" verbatim if spoken.',
    math: 'Convert spoken mathematics terms, equations, and formulas into crisp Unicode mathematical notation (e.g., ², ³, √, π, θ, α, β, Δ, ∑, ∫, ∞, ±, ≈, ≤, ≥, ÷, ·, °, subscripts). Set suggestedElement to "equation" for formulas/equations.',
    hindi: 'Output clean, grammatically accurate Hindi in Devanagari script (e.g., अ से अनार, दो और दो चार). Convert any Romanized Hindi words to proper Devanagari.',
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Raw spoken transcript: "${rawTranscript}"\nTarget mode: ${mode}\nInstructions: ${modePromptMap[mode]}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          formattedText: {
            type: Type.STRING,
            description: 'Clean final formatted text, math formula, or Hindi Devanagari text.',
          },
          detectedCategory: {
            type: Type.STRING,
            description: 'One of: text, formula, hindi',
          },
          suggestedElement: {
            type: Type.STRING,
            description: 'One of: text, equation',
          },
        },
        required: ['formattedText', 'detectedCategory', 'suggestedElement'],
      },
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  let parsed: {
    formattedText?: string;
    detectedCategory?: string;
    suggestedElement?: string;
  } = {};
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    parsed = { formattedText: rawTranscript, detectedCategory: 'text', suggestedElement: 'text' };
  }

  return {
    formattedText: (parsed.formattedText || rawTranscript).trim(),
    detectedCategory:
      parsed.detectedCategory === 'formula' || parsed.detectedCategory === 'hindi'
        ? parsed.detectedCategory
        : 'text',
    suggestedElement: parsed.suggestedElement === 'equation' ? 'equation' : 'text',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.post('/api/ai-tutor', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as AiTutorRequestBody;
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

      if (!prompt) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please set it in the Settings > Secrets panel.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const historyText = Array.isArray(body.history)
        ? body.history
            .slice(-6)
            .map((m) => `${m.role === 'user' ? 'Educator' : 'AI Tutor'}: ${m.text}`)
            .join('\n')
        : '';

      const systemInstruction = [
        'You are the SmartBoard Studio AI Teaching Assistant helping an educator teach STEM and technical lectures on a live digital whiteboard.',
        'Keep responses concise, clear, pedagogically sharp, and formatted cleanly in plain text with Unicode math symbols (θ, v₀, ², √, ·, Δ, π) when helpful.',
        'When the user asks to derive a formula, provide a clean step-by-step derivation AND set insertableType to "equation" with the final compact formula in insertableContent.',
        'When the user asks for a quiz, summary, or note, set insertableType to "sticky" with a concise note/quiz takeaway in insertableContent (under 180 chars).',
        'Otherwise set insertableType to "none" and insertableContent to "".',
      ].join(' ');

      const contextPrompt = [
        `Board Title: ${body.boardTitle || 'Physics 101 — Projectile Motion'}`,
        `Current Page: ${body.pageTitle || 'Page 1'}`,
        body.boardItemsSummary ? `Visible Board Elements:\n${body.boardItemsSummary}` : '',
        historyText ? `Recent Conversation:\n${historyText}` : '',
        `Educator Request: ${prompt}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contextPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Clear, helpful response for the educator.',
              },
              insertableType: {
                type: Type.STRING,
                description: 'One of: none, equation, sticky',
              },
              insertableContent: {
                type: Type.STRING,
                description: 'Concise equation or sticky note text ready to place on the whiteboard.',
              },
            },
            required: ['reply', 'insertableType', 'insertableContent'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      let parsed: { reply?: string; insertableType?: string; insertableContent?: string } = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { reply: rawText || 'No response received.', insertableType: 'none', insertableContent: '' };
      }

      res.json({
        reply: parsed.reply || 'Unable to generate a response.',
        insertableType:
          parsed.insertableType === 'equation' || parsed.insertableType === 'sticky'
            ? parsed.insertableType
            : 'none',
        insertableContent: parsed.insertableContent || '',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI request failed.';
      console.error('AI Tutor error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/recognize-repeater', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as RecognizeRepeaterBody;
      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';

      if (!imageBase64) {
        res.status(400).json({ error: 'Handwriting snapshot is required.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please set it in the Settings > Secrets panel.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/png',
                data: imageBase64,
              },
            },
            {
              text: [
                'Read the handwritten phrase on this whiteboard image.',
                'If the handwriting says a counting command like "count 1 to 20" or "counting 1 to 10", normalize commandText to "count <start> to <end>".',
                'If the handwriting says a multiplication table command like "table of 2" or "table 5" or "2 table", normalize commandText to "table of <n>".',
                'If it is neither a counting command nor a multiplication table command, set recognized to false and commandText to "".',
              ].join(' '),
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recognized: {
                type: Type.BOOLEAN,
                description: 'True only if handwriting matches a count or table command.',
              },
              commandText: {
                type: Type.STRING,
                description: 'Normalized command such as "count 1 to 20" or "table of 2".',
              },
              transcription: {
                type: Type.STRING,
                description: 'Raw handwritten words read from the image.',
              },
            },
            required: ['recognized', 'commandText', 'transcription'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      let parsed: { recognized?: boolean; commandText?: string; transcription?: string } = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { recognized: false, commandText: '', transcription: '' };
      }

      res.json({
        recognized: Boolean(parsed.recognized),
        commandText: typeof parsed.commandText === 'string' ? parsed.commandText.trim() : '',
        transcription: typeof parsed.transcription === 'string' ? parsed.transcription.trim() : '',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Handwriting recognition failed.';
      console.error('Repeater recognition error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/voice-transcribe', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as VoiceTranscribeBody;
      const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const mimeType = typeof body.mimeType === 'string' && body.mimeType.trim()
        ? body.mimeType.trim()
        : 'audio/webm';
      const mode: VoiceMode =
        body.mode === 'text' || body.mode === 'math' || body.mode === 'hindi'
          ? body.mode
          : 'auto';

      if (!audioBase64) {
        res.status(400).json({ error: 'Audio recording is required.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please set it in the Settings > Secrets panel.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const transcribeInstruction =
        mode === 'hindi'
          ? 'Transcribe this audio accurately in Hindi Devanagari script.'
          : mode === 'math'
            ? 'Transcribe this spoken mathematics expression or formula accurately.'
            : 'Transcribe this audio accurately. Support English, Hindi (Devanagari script), and mathematics terms.';

      const transcribeRes = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            { text: transcribeInstruction },
          ],
        },
      });

      const rawTranscript = (transcribeRes.text ?? '').trim();
      if (!rawTranscript) {
        res.status(422).json({ error: 'No speech detected in the recording. Please try again.' });
        return;
      }

      const formatted = await formatSpokenTranscript(ai, rawTranscript, mode);
      res.json({
        rawTranscript,
        ...formatted,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Voice transcription failed.';
      console.error('Voice transcribe error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/format-voice-text', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as FormatVoiceTextBody;
      const transcript = typeof body.transcript === 'string' ? body.transcript.trim() : '';
      const mode: VoiceMode =
        body.mode === 'text' || body.mode === 'math' || body.mode === 'hindi'
          ? body.mode
          : 'auto';

      if (!transcript) {
        res.status(400).json({ error: 'Transcript is required.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please set it in the Settings > Secrets panel.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const formatted = await formatSpokenTranscript(ai, transcript, mode);
      res.json({
        rawTranscript: transcript,
        ...formatted,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Text formatting failed.';
      console.error('Format voice text error:', err);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as TtsBody;
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      const style = typeof body.style === 'string' && body.style.trim()
        ? body.style.trim()
        : 'Warm, clear, cheerful teacher pronouncing for young students';

      if (!text) {
        res.status(400).json({ error: 'Text to speak is required.' });
        return;
      }

      const client =
        ttsAi ||
        (process.env.GEMINI_API_KEY
          ? new GoogleGenAI({
              apiKey: process.env.GEMINI_API_KEY,
              apiVersion: 'v1beta',
              httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
            })
          : null);

      if (!client) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please set it in the Settings > Secrets panel.',
        });
        return;
      }

      const response = await client.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(500).json({ error: 'Speech generation returned no audio.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Speech synthesis failed.';
      console.error('TTS error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartBoard Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
