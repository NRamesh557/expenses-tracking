# SmartSpend // AI-Powered Expense Tracking Agent

SmartSpend is an elegant, privacy-first, serverless Expense Tracker that uses a client-side AI Financial Agent (powered by Google Gemini) to parse natural language spending inputs (e.g., *"Dinner with family last night was $85 and $12 for parking"*) and instantly organize them into a structured budget dashboard.

## 🚀 Key Features

- **Natural Language Parsing:** Type like you speak. The AI automatically separates multiple purchases, categorizes them, extracts exact amounts, and dates.
- **Privacy First (Local Persistence):** All transaction data is stored inside your browser's `localStorage`. No databases, external user accounts, or cloud tracking.
- **Client-Side AI Connection:** Connects directly from your browser to Google Gemini API (your API key is stored securely in your local browser storage and never touches external servers).
- **Gorgeous Glassmorphism UI:** Built with custom Vanilla CSS featuring glowing accents, deep space themes, and micro-interactions.
- **Budgets & Analytics:** Define budget limits per category, track progress with dynamic progress bars, and view your spending breakdown via interactive SVG charts.
- **CSV Data Export:** One-click download of all transaction history for spreadsheets.

---

## 🛠️ Getting Started

### 1. Run Locally
Because this project has no external backend compile steps:
1. Simply double-click **`index.html`** to open the app directly in any modern browser!
2. Alternately, use any light server extension (e.g., Live Server in VS Code).

### 2. Retrieve a Gemini API Key
To enable the AI agent text parser:
1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Log in with your Google account and click **Get API Key**.
3. Copy your API Key.
4. In SmartSpend, click the **Configure** button at the top-right, paste the API Key, and save.

---

## ⚡ Vercel Deployment

Deploying this project to Vercel is extremely straightforward because it is a static web application:

### Option A: Vercel GitHub Integration (Recommended)
1. Initialize a Git repository in the project folder and push it to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   # Create a repository on GitHub and push:
   git remote add origin <your-github-repo-url>
   git branch -M main
   git push -u origin main
   ```
2. Log in to [Vercel](https://vercel.com).
3. Click **Add New** > **Project** and import your GitHub repository.
4. Keep the default settings (Vercel automatically detects it as a Static project with no build commands).
5. Click **Deploy**. Your app will be live on a secure HTTPS URL in seconds!

### Option B: Drag and Drop (Zero CLI)
1. Go to [Vercel Dashboard](https://vercel.com/dashboard).
2. Drag and drop the folder containing these files directly into the Vercel import interface.
3. Vercel will instantly host it.

### Option C: Vercel CLI
If you have Vercel CLI installed:
```bash
npm install -g vercel
vercel
```
Follow the interactive prompts to deploy.
