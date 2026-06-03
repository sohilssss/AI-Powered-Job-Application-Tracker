# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
from datetime import datetime
from . import models, schemas

# Job CRUD operations
def get_job(db: Session, job_id: int):
    return db.query(models.Job).filter(models.Job.id == job_id).first()

def get_jobs(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Job).order_by(models.Job.date_added.desc()).offset(skip).limit(limit).all()

def create_job(db: Session, job: schemas.JobCreate):
    db_job = models.Job(
        title=job.title,
        company=job.company,
        url=job.url,
        location=job.location,
        salary=job.salary,
        description=job.description,
        stage=job.stage,
        notes=job.notes
    )
    db.add(db_job)
    db.commit()
    db.refresh(db_job)
    return db_job

def update_job(db: Session, job_id: int, job_update: schemas.JobUpdate):
    db_job = get_job(db, job_id)
    if not db_job:
        return None
    
    update_data = job_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_job, key, value)
    
    db_job.date_modified = datetime.utcnow()
    db.commit()
    db.refresh(db_job)
    return db_job

def delete_job(db: Session, job_id: int):
    db_job = get_job(db, job_id)
    if not db_job:
        return False
    db.delete(db_job)
    db.commit()
    return True

# Resume CRUD operations
def get_latest_resume(db: Session):
    return db.query(models.Resume).order_by(models.Resume.date_uploaded.desc()).first()

def create_resume(db: Session, resume: schemas.ResumeCreate):
    db_resume = models.Resume(
        file_name=resume.file_name,
        raw_text=resume.raw_text
    )
    db.add(db_resume)
    db.commit()
    db.refresh(db_resume)
    return db_resume
