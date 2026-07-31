# Peek-A-Word 🔍🎨

A interactive, minimalist word & topic explorer powered by Google Gemini AI.

## Features
- **Dynamic Scramble Visualizer**: Search topics and watch AI-generated articles un-scramble on screen.
- **Peek Hover Tooltips**: Hover over key terms to instantly generate definitions and AI visuals.
- **Top-Left Color Palette**: Custom background palette picker with 16 presets and custom HEX input.
- **Search History**: Instant search history with localStorage persistence and quick replay.

## Deploying to Vercel

### 1. Push to GitHub
1. Create a new public or private repository on [GitHub](https://github.com/new).
2. Push your project code to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git push -u origin main
   ```

### 2. Import into Vercel
1. Go to your [Vercel Dashboard](https://vercel.com/dashboard) and click **Add New > Project**.
2. Select your GitHub repository.
3. In the **Environment Variables** section, add your Gemini API Key:
   - **Key**: `GEMINI_API_KEY`
   - **Value**: `YOUR_ACTUAL_GEMINI_API_KEY` (Get one from [Google AI Studio](https://aistudio.google.com/app/apikey))

4. Click **Deploy**. Vercel will automatically build the Vite React frontend and host the serverless AI endpoints in `/api`.

## Environment Variables
- `GEMINI_API_KEY`: Required for generating AI summaries, articles, and images.
