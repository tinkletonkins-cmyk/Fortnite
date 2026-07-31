import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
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

function generateFallbackArticle(query: string) {
  const cleanQuery = query.trim() || 'Topic Overview';
  const capitalized = cleanQuery.charAt(0).toUpperCase() + cleanQuery.slice(1);
  return {
    title: `Understanding ${capitalized}: Core Concepts & Insights`,
    paragraphs: [
      `${capitalized} is a multifaceted topic encompassing core principles, real-world applications, and evolving perspectives across various disciplines. Understanding its foundations provides valuable clarity on how it functions and why it holds significance today.`,
      `At its core, ${cleanQuery} relies on systematic mechanisms and structural frameworks. Experts and practitioners continuously refine these methodologies to improve analytical accuracy, practical efficiency, and conceptual depth.`,
      `When examining ${cleanQuery} in practical scenarios, key patterns and operational strategies emerge. Integrating these insights allows for adaptable implementation and problem-solving across diverse environments.`,
      `As innovation and research in this field continue to advance, the study of ${cleanQuery} opens new possibilities for growth and discovery. Building a strong conceptual foundation ensures a well-rounded and future-focused perspective.`,
    ],
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  app.post('/api/generate-image', async (req, res) => {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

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
      console.warn('Text explanation call warning:', err);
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
      console.warn('Image generation unavailable or quota limit reached, using stylized graphic fallback:', imageErr?.message || imageErr);
    }

    if (!imageUrl) {
      imageUrl = generateFallbackSvgUrl(prompt);
    }

    return res.json({ imageUrl, explanation });
  });

  app.post('/api/generate-content', async (req, res) => {
    try {
      const { query } = req.body;
      if (!query) {
        return res.status(400).json({ error: 'Query is required' });
      }

      console.log('Generating article content for:', query);
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: {
            parts: [
              {
                text: `Write a detailed article about "${query}". Return the response as a JSON object with two fields: "title" (a suitable title string) and "paragraphs" (an array of strings, where each string is a paragraph of the article, at least 4 paragraphs). Do not include any markdown formatting outside the JSON object.`,
              },
            ],
          },
          config: {
            responseMimeType: 'application/json',
          },
        });

        const text = response.text;
        if (text) {
          const cleanedText = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
          const parsed = JSON.parse(cleanedText);
          return res.json(parsed);
        }
      } catch (aiError: any) {
        console.warn('Gemini content generation API rate limit or error, using fallback article:', aiError?.message || aiError);
      }

      return res.json(generateFallbackArticle(query));
    } catch (error: any) {
      console.error('Content generation endpoint error:', error);
      return res.json(generateFallbackArticle(req.body?.query || 'Overview'));
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
