# AI-Powered Job Application Tracker

An intelligent, full-stack job application tracker designed to help candidates organize their job search pipeline with native drag-and-drop, analyze resume-posting alignments using LangChain and OpenAI, prep for mock interviews with immediate AI grading, and instantly draft custom cover letters and LinkedIn recruiter outreach messages.

Live Demo: [https://jobtracker-ai.vercel.app](https://jobtracker-ai.vercel.app)

---

## ✨ Features

- **Pipeline Board**: Drag-and-drop opportunity cards across Kanban stages (`Wishlist`, `Applied`, `Interviewing`, `Offered`, `Rejected`) powered by `@dnd-kit/core`.
- **Advanced Skill-Extraction (85%+ Precision)**: Uses custom LLM prompt matching designed for raw LinkedIn and Naukri listing layout patterns to parse qualifications and key keywords.
- **Dynamic Compatibility Index**: Scores resume-job alignment with clear gauge meters, identifying missing skills and offering concrete editing tips.
- **AI Mock Interview Coach**: Generates Technical, Behavioral, and Situational mock questions. Type your answer and receive granular performance scores (1-10) with suggestions and model answers.
- **Cover Letter & Cold Outreach Generator**: Instantly drafts tailored application letters and custom LinkedIn messages.
- **Database Versatility**: Built on SQLAlchemy to support **SQLite (default local)** and **PostgreSQL** dynamically depending on configuration.
- **Offline Simulation Mode**: If no OpenAI API Key is configured, the system automatically translates raw job description text into contextual simulation reports, allowing immediate testing.

---

## 🛠️ Technology Stack

- **Frontend**: React (Vite) + Vanilla CSS (Glassmorphism, custom scrollbars, animations) + `@dnd-kit/core`.
- **Backend**: Python + FastAPI + Uvicorn.
- **AI Orchestration**: LangChain + OpenAI API (`gpt-4o-mini`).
- **Database**: SQLAlchemy ORM + SQLite (local) / PostgreSQL (production).

---

## 💻 Local Setup & Installation

### Prerequisite
Make sure you have **Python 3.10+** and **Node.js** installed on your system.

### 1. Backend Environment Setup
1. Open your terminal and navigate to the project directory:
   ```bash
   cd AI-Powered-Job-Application-Tracker
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   .\venv\Scripts\Activate.ps1
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install Python dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```
4. Copy `backend/.env.example` to `backend/.env` and configure your OpenAI API Key (optional for offline testing):
   ```env
   OPENAI_API_KEY=your-openai-key-here
   DATABASE_URL=sqlite:///./jobs.db
   ```

### 2. Frontend Environment Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```

---

## 🚀 Running the Application

For a seamless experience, run the cross-platform concurrent launcher from the root folder:

```bash
# From the project root folder
python run.py
```

This launches both servers concurrently:
- **React Client**: [http://localhost:5173](http://localhost:5173)
- **FastAPI Core**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
