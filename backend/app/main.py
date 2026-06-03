import json
# pyrefly: ignore [missing-import]
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, status
# pyrefly: ignore [missing-import]
from fastapi.middleware.cors import CORSMiddleware
# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional

from . import models, schemas, crud, ai_service
from .database import engine, get_db

# Initialize Database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI-Powered Job Application Tracker API")

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Welcome Endpoint
@app.get("/")
def read_root():
    return {"message": "Welcome to the AI-Powered Job Application Tracker API!", "status": "running"}

# Jobs Endpoints
@app.post("/api/jobs", response_model=schemas.Job, status_code=status.HTTP_201_CREATED)
@app.post("/api/jobs/create", response_model=schemas.Job)
def create_job_endpoint(job: schemas.JobCreate, db: Session = Depends(get_db)):
    return crud.create_job(db=db, job=job)

@app.get("/api/jobs", response_model=List[schemas.Job])
def get_jobs_endpoint(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_jobs(db=db, skip=skip, limit=limit)

@app.get("/api/jobs/{job_id}", response_model=schemas.Job)
def get_job_endpoint(job_id: int, db: Session = Depends(get_db)):
    db_job = crud.get_job(db=db, job_id=job_id)
    if not db_job:
        raise HTTPException(status_code=404, detail="Job application not found")
    return db_job

@app.put("/api/jobs/{job_id}", response_model=schemas.Job)
def update_job_endpoint(job_id: int, job_update: schemas.JobUpdate, db: Session = Depends(get_db)):
    db_job = crud.update_job(db=db, job_id=job_id, job_update=job_update)
    if not db_job:
        raise HTTPException(status_code=404, detail="Job application not found")
    return db_job

@app.delete("/api/jobs/{job_id}", status_code=status.HTTP_200_OK)
def delete_job_endpoint(job_id: int, db: Session = Depends(get_db)):
    success = crud.delete_job(db=db, job_id=job_id)
    if not success:
        raise HTTPException(status_code=404, detail="Job application not found")
    return {"message": "Job application successfully deleted"}

# Resume Upload & Parsing Endpoints
@app.post("/api/resume", response_model=schemas.Resume)
async def upload_resume_endpoint(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    try:
        content = await file.read()
        # Decode as UTF-8 (handling simple text uploads for simplicity in mock/local mode)
        # For PDF/DOCX, real parsing could be integrated here, but text decoding is bulletproof for text files
        text = content.decode("utf-8", errors="ignore")
        
        resume_in = schemas.ResumeCreate(
            file_name=file.filename,
            raw_text=text
        )
        return crud.create_resume(db=db, resume=resume_in)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process file: {str(e)}")

# Raw text upload helper if file is not directly standard
@app.post("/api/resume/text", response_model=schemas.Resume)
def upload_resume_text_endpoint(
    file_name: str = Form(...),
    raw_text: str = Form(...),
    db: Session = Depends(get_db)
):
    resume_in = schemas.ResumeCreate(
        file_name=file_name,
        raw_text=raw_text
    )
    return crud.create_resume(db=db, resume=resume_in)

@app.get("/api/resume/latest", response_model=Optional[schemas.Resume])
def get_latest_resume_endpoint(db: Session = Depends(get_db)):
    return crud.get_latest_resume(db=db)

# AI Capabilities Endpoints
@app.post("/api/jobs/{job_id}/analyze", response_model=schemas.AIAnalysisResponse)
def analyze_job_endpoint(job_id: int, db: Session = Depends(get_db)):
    # 1. Fetch Job
    job = crud.get_job(db=db, job_id=job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job application not found")
    
    # 2. Fetch Latest Resume
    resume = crud.get_latest_resume(db=db)
    if not resume:
        raise HTTPException(status_code=400, detail="Please upload your resume before performing AI analysis.")
    
    # 3. Trigger LangChain analysis
    analysis = ai_service.analyze_job_description(
        job_title=job.title,
        company=job.company,
        job_description=job.description or "",
        resume_text=resume.raw_text
    )
    
    # 4. Save analysis summary details to the database record
    job_update = schemas.JobUpdate(
        match_score=float(analysis.get("match_score", 0.0)),
        match_analysis=json.dumps(analysis)
    )
    crud.update_job(db=db, job_id=job_id, job_update=job_update)
    
    return analysis

@app.get("/api/jobs/{job_id}/interview-prep", response_model=schemas.InterviewPrepResponse)
def get_mock_questions_endpoint(job_id: int, db: Session = Depends(get_db)):
    job = crud.get_job(db=db, job_id=job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job application not found")
        
    resume = crud.get_latest_resume(db=db)
    resume_text = resume.raw_text if resume else "Standard Software Engineering Candidate Resume"
    
    questions = ai_service.generate_mock_questions(
        job_title=job.title,
        company=job.company,
        job_description=job.description or "",
        resume_text=resume_text
    )
    
    # Convert list of dicts to pydantic MockQuestion schemas
    mock_questions = [schemas.MockQuestion(**q) for q in questions]
    return schemas.InterviewPrepResponse(job_id=job_id, questions=mock_questions)

@app.post("/api/jobs/{job_id}/interview-evaluate", response_model=schemas.AnswerEvaluationResponse)
def evaluate_answer_endpoint(
    job_id: int, 
    evaluation_req: schemas.AnswerEvaluationRequest, 
    db: Session = Depends(get_db)
):
    job = crud.get_job(db=db, job_id=job_id)
    job_desc = job.description if job else "Software Engineer Position"
    
    evaluation = ai_service.evaluate_answer(
        question=evaluation_req.question,
        answer=evaluation_req.answer,
        job_description=job_desc or ""
    )
    return evaluation

@app.get("/api/jobs/{job_id}/generate-documents", response_model=schemas.DocumentGenResponse)
def generate_documents_endpoint(job_id: int, db: Session = Depends(get_db)):
    job = crud.get_job(db=db, job_id=job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job application not found")
        
    resume = crud.get_latest_resume(db=db)
    if not resume:
        raise HTTPException(status_code=400, detail="Please upload your resume before generating job application documents.")
        
    documents = ai_service.generate_documents(
        job_title=job.title,
        company=job.company,
        job_description=job.description or "",
        resume_text=resume.raw_text
    )
    return documents
