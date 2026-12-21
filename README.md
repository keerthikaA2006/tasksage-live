# TaskSage AI
Demo protocol only: replace backend/protocol.json with the organiser's.

Needs Python 3.10+, Node 20+, and a Gemini API key from Google AI Studio.

## Backend (terminal 1)
    cd backend
    python -m venv .venv
    .venv\Scripts\activate        (Mac/Linux: source .venv/bin/activate)
    pip install -r requirements.txt
    set GEMINI_API_KEY=your_key          (Mac/Linux: export ...)
    set GEMINI_MODEL=model_name          (a current image-capable model from AI Studio)
    uvicorn main:app --reload

These commands are for Command Prompt on Windows.
SQLite is used by default. For PostgreSQL set
DATABASE_URL=postgresql+psycopg://user:password@localhost/tasksage

## Frontend (terminal 2)
    cd frontend
    npm install
    npm run dev
Open http://localhost:5173

## GitHub
    git init && git add . && git commit -m "TaskSage starter"
Create an empty repository on GitHub and follow its push commands.

## Not done yet
Login, cloud storage (photos are saved in backend/uploads), translated instructions.
Do not put this online without login: anyone could read reports and photos.
