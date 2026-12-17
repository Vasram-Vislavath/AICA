# AICA Beginner-Friendly Deployment Guide (Free-Tier Friendly)

This guide explains how to host AICA on a free-tier Node.js hosting platform without enabling unnecessary paid billing.

> **Important Note on Native Cloud Run Billing**: Some Google Cloud deployment options require attaching a billing account (even when within free-tier limits). If you want zero-card free-tier hosting, use a free Node.js web service host such as **Render** (free web service tier) or **Railway** / **Fly.io** free credits paired with **Supabase Free Tier**.

## Step-by-Step Deployment

1. **Export Project**: Download or clone the AICA source folder to your computer.
2. **Create a GitHub Repository**: Go to GitHub -> New Repository (`aica-concept-academy`) -> keep `.env` ignored (`.gitignore` already excludes `.env`).
3. **Upload Source Code**:
   ```bash
   git init
   git add .
   git commit -m "Initial AICA release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/aica-concept-academy.git
   git push -u origin main
   ```
4. **Obtain Your Gemini API Key**: Create a free-tier key in Google AI Studio. Never paste it into frontend code or GitHub.
5. **Configure Environment Variables**: In your hosting dashboard's **Environment Variables** section, add:
   - `GEMINI_API_KEY` = your Gemini API key
   - `GEMINI_MODEL` = `gemini-4-hydrogen`
   - `AI_RATE_LIMIT_PER_MINUTE` = `30`
   - `NODE_ENV` = `production`
6. **(Optional) Create Supabase Project (Passwordless Email OTP)**:
   - Create a free project on `supabase.com`.
   - Open **SQL Editor** and run the schema + RLS policies from `DATABASE.md`.
   - Enable the **Email** provider under **Authentication -> Providers**.
   - Customize **Authentication -> Email Templates -> Magic Link** to display `{{ .Token }}` so users receive a 6-digit OTP code in their email.
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to your hosting environment variables and rebuild.
7. **Connect Hosting Service**:
   - Connect your GitHub repository to Render (New Web Service).
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
8. **Verify Public URL**: Open your assigned URL and verify `/api/health`, Learn a Concept, Bomma AI, Visual Lab, and mobile responsiveness.
9. **Updating After Changes**: Commit and push to `main` on GitHub—your hosting provider automatically rebuilds and redeploys.
