# ChartMind AI

An educational chart-literacy web app. The current version includes local image preview, a sample chart, and an AI-powered visual study report served through a secure Netlify Function.

## Deploy
Connect this repository to Netlify. The production branch is `main`; Netlify publishes the `public` directory and discovers functions in `netlify/functions`.

## Enable AI analysis
In the Netlify project, add an environment variable named `OPENAI_API_KEY` with an API key that the site owner is authorized to use. Make sure its scope includes **Functions**, then trigger a new production deploy. The key is read only by the server function and is never placed in browser code.

## Current features
- Upload PNG, JPG, or WEBP chart images (maximum 4 MB).
- Image preview and illustrative sample chart.
- AI-generated educational observations about visible chart details, structure, concepts, and uncertainty.
- Browser-local list of recent study sessions.

## Safety and limitations
ChartMind AI is a chart-literacy tutor, not a financial decision tool. It does not provide buy/sell/hold recommendations, trading signals, forecasts, price targets, broker connections, or trade execution. AI can misread labels or visual patterns; always treat output as uncertain educational explanation, not financial advice.

Images are sent to the AI service only after the user presses **Analyze image with AI**. ChartMind does not persist uploaded images on its own server.
