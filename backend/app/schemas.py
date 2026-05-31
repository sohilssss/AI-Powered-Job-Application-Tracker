from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

# Job schemas
class JobBase(BaseModel):
    title: str
    company: str
    url: Optional[str] = None
    location: Optional[str] = None
    salary: Optional[str] = None
    description: Optional[str] = None
    stage: Optional[str] = "Wishlist"
    notes: Optional[str] = None

class JobCreate(JobBase):
    pass

class JobUpdate(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    url: Optional[str] = None
    location: Optional[str] = None
    salary: Optional[str] = None
    description: Optional[str] = None
    stage: Optional[str] = None
    notes: Optional[str] = None
    match_score: Optional[float] = None
    match_analysis: Optional[str] = None

class Job(JobBase):
    id: int
    match_score: Optional[float] = None
    match_analysis: Optional[str] = None
    date_added: datetime
    date_modified: datetime

    class Config:
        from_attributes = True

# Resume schemas
class ResumeBase(BaseModel):
    file_name: str
    raw_text: str

class ResumeCreate(ResumeBase):
    pass

class Resume(ResumeBase):
    id: int
    date_uploaded: datetime

    class Config:
        from_attributes = True

# AI Analysis schema outputs
class AIAnalysisResponse(BaseModel):
    match_score: float
    strengths: List[str]
    missing_skills: List[str]
    resume_gaps: List[str]
    tailoring_recommendations: List[str]

# Interview Prep schemas
class MockQuestion(BaseModel):
    id: int
    question: str
    category: str  # Technical, Behavioral, Situational
    hint: Optional[str] = None

class InterviewPrepResponse(BaseModel):
    job_id: int
    questions: List[MockQuestion]

class AnswerEvaluationRequest(BaseModel):
    question: str
    answer: str

class AnswerEvaluationResponse(BaseModel):
    score: int  # 1 to 10 scale
    feedback: str
    strong_points: List[str]
    areas_of_improvement: List[str]
    sample_better_answer: str

# Cover Letter schemas
class DocumentGenResponse(BaseModel):
    cover_letter: str
    outreach_email: str
