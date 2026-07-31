import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

function generateFallbackSvgUrl(prompt: string): string {
  const cleanPrompt = (prompt || 'Concept').trim().replace(/[&<>'"]/g, '');
  const displayPrompt = cleanPrompt.length > 30 ? cleanPrompt.substring(0, 28) + '...' : cleanPrompt;
  
  let hash = 0;
  for (let i = 0; i < cleanPrompt.length; i++) {
    hash = (hash << 5) - hash + cleanPrompt.charCodeAt(i);
    hash |= 0;
  }
  const hue1 = Math.abs(hash) % 360;
  const hue2 = (hue1 + 140) % 360;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="hsl(${hue1}, 65%, 45%)" />
        <stop offset="100%" stop-color="hsl(${hue2}, 75%, 35%)" />
      </linearGradient>
    </defs>
    <rect width="600" height="600" fill="url(#grad)" rx="24" />
    <circle cx="300" cy="250" r="110" fill="#ffffff" fill-opacity="0.12" />
    <circle cx="300" cy="250" r="60" fill="#ffffff" fill-opacity="0.18" />
    <text x="300" y="420" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="28" fill="#ffffff" text-anchor="middle">${displayPrompt}</text>
    <text x="300" y="455" font-family="sans-serif" font-weight="500" font-size="14" fill="#ffffff" opacity="0.75" text-anchor="middle">PEEK VISUALIZATION</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt } = req.body || {};
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  let explanation = `Summary and key concepts for "${prompt}".`;
  let imageUrl: string | null = null;

  // 1. Text explanation via gemini-3.6-flash
  try {
    const textResponse = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: {
        parts: [
          {
            text: `Provide a short, 2 to 3 line definition or brief explanation of "${prompt}". Return only clear plain text without markdown headers or code blocks.`,
          },
        ],
      },
    });
    if (textResponse.text) {
      explanation = textResponse.text.trim();
    }
  } catch (err) {
    console.warn('Text explanation warning:', err);
  }

  // 2. Image generation via gemini-3.1-flash-lite-image with fallback
  try {
    console.log('Generating image for prompt:', prompt);
    const imageResponse = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: '1:1',
          imageSize: '1K',
        },
      },
    });

    if (imageResponse.candidates?.[0]?.content?.parts) {
      for (const part of imageResponse.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${base64EncodeString}`;
          break;
        }
      }
    }
  } catch (imageErr: any) {
    console.warn('Image generation error or quota, using fallback:', imageErr?.message || imageErr);
  }

  if (!imageUrl) {
    imageUrl = generateFallbackSvgUrl(prompt);
  }

  return res.status(200).json({ imageUrl, explanation });
}
