# Evidentia

Clinical research assistance with traceable public evidence. Not medical advice.

[Deploy backend to Render](https://render.com/deploy?repo=https://github.com/Shreshtha12080/evidentia) · [Deploy frontend to Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FShreshtha12080%2Fevidentia&project-name=evidentia&root-directory=frontend)

## Local setup

Start the backend from the project root:

```powershell
python -m pip install -r backend\requirements.txt
Set-Location backend
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

In another terminal:

```powershell
Set-Location frontend
npm install
npm run dev
```

Set `GEMINI_API_KEY` on Render and `EVIDENTIA_API_URL` on Vercel (the Render API's public URL). Public literature search works without a Gemini key. Never commit secrets.
