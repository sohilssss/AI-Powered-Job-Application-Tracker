from sqlalchemy import Column, Integer, String, Text, DateTime, Float
from datetime import datetime
from .database import Base

class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    company = Column(String, index=True, nullable=False)
    url = Column(String, nullable=True)
    location = Column(String, nullable=True)
    salary = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    stage = Column(String, default="Wishlist")  # Wishlist, Applied, Interviewing, Offered, Rejected
    notes = Column(Text, nullable=True)
    
    # AI Report columns
    match_score = Column(Float, nullable=True)
    match_analysis = Column(Text, nullable=True)  # JSON-formatted string storing missing skills, match breakdown, and resume recommendations
    
    date_added = Column(DateTime, default=datetime.utcnow)
    date_modified = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    file_name = Column(String, nullable=False)
    raw_text = Column(Text, nullable=False)
    date_uploaded = Column(DateTime, default=datetime.utcnow)
