# Evidentia

A research workspace for finding and reviewing medical literature with traceable sources. Research assistance only—not medical advice.

## Live

- Website: https://evidentia-azure.vercel.app
- Backend (Render): https://evidentia-api-komb.onrender.com
- API health: https://evidentia-api-komb.onrender.com/api/health
- website direct link : https://evidentia-azure.vercel.app/workspace

## Run locally

Set `GEMINI_API_KEY` in `backend/.env` for AI synthesis. Never commit this key.

Terminal 1 — backend:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
