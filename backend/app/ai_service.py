import json
import logging
from typing import Dict, Any, List
from langchain_openai import ChatOpenAI
from langchain_core.prompts import PromptTemplate
import google.generativeai as genai
from .config import settings

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def is_openai_configured() -> bool:
    """Helper to verify if a valid OpenAI key has been configured."""
    key = settings.OPENAI_API_KEY.strip()
    return bool(key) and not key.startswith("your-")

def is_gemini_configured() -> bool:
    """Helper to verify if a valid Gemini API key has been configured."""
    key = settings.GEMINI_API_KEY.strip()
    return bool(key) and not key.startswith("your-")

def call_gemini(prompt: str, system_instruction: str = None, response_mime_type: str = "text/plain") -> str:
    """Invokes Gemini using official google-generativeai SDK."""
    genai.configure(api_key=settings.GEMINI_API_KEY)
    
    generation_config = {}
    if response_mime_type == "application/json":
        generation_config = {"response_mime_type": "application/json"}
        
    model = genai.GenerativeModel(
        model_name="gemini-1.5-flash",
        system_instruction=system_instruction,
        generation_config=generation_config
    )
    
    response = model.generate_content(prompt)
    return response.text

def get_contextual_mock_analysis(job_title: str, company: str, job_desc: str) -> Dict[str, Any]:
    """Generates realistic mockup analysis data using details from the job description."""
    desc_lower = job_desc.lower()
    
    # Contextual keywords matching
    detected_skills = []
    for skill in ["react", "javascript", "typescript", "python", "fastapi", "django", "node", "sql", "postgresql", "docker", "aws", "git", "langchain", "graphql"]:
        if skill in desc_lower:
            detected_skills.append(skill.capitalize() if skill != "sql" and skill != "aws" else skill.upper())
            
    if not detected_skills:
        detected_skills = ["Software Engineering", "System Design", "Agile Methodologies"]
        
    missing = [s for s in detected_skills if s not in ["Git", "Javascript", "SQL"]]
    if not missing:
        missing = ["System Architecture Design", "Docker Containerization", "AWS Deployment"]

    # Match score based on overlaps
    match_score = max(55.0, min(95.0, 60.0 + len(detected_skills) * 4.0 - len(missing) * 3.0))

    return {
        "match_score": round(match_score, 1),
        "strengths": [
            f"Demonstrated core proficiency in modern development workflows and tools like Git.",
            f"Familiarity with foundational principles required for {job_title or 'this role'}.",
            "Solid experience with database queries and relational mapping."
        ],
        "missing_skills": missing[:4],
        "resume_gaps": [
            f"Lack of explicit hands-on production experience with {', '.join(missing[:2])} in prior roles.",
            "Minimal mention of cloud infrastructure provisioning or CI/CD pipelines in current project descriptions."
        ],
        "tailoring_recommendations": [
            f"Highlight individual achievements using {missing[0]} on your resume's key project bullet points.",
            f"Add a technical skills subsection emphasizing your conceptual knowledge of {', '.join(missing)}.",
            f"Revise your summary statement to explicitly state target interest in building apps at {company or 'this company'}."
        ]
    }

def analyze_job_description(job_title: str, company: str, job_description: str, resume_text: str) -> Dict[str, Any]:
    """
    Compares job description against resume text. 
    Returns: match_score, strengths, missing_skills, resume_gaps, tailoring_recommendations.
    """
    if is_openai_configured():
        try:
            llm = ChatOpenAI(openai_api_key=settings.OPENAI_API_KEY, model="gpt-4o-mini", temperature=0.2)
            
            prompt_template = PromptTemplate.from_template(
                """You are an elite technical recruiter, NLP data scientist, and AI talent matcher. 
Your goal is to achieve 85%+ accuracy in extracting key required skills and qualifications from raw job descriptions (typically copied directly from LinkedIn or Naukri) and comparing them against the candidate's Resume.

INSTRUCTIONS:
1. Parse the Job Description and perform deep NLP entity extraction to isolate actual technologies, programming languages, databases, tools, frameworks, concepts, and soft skills. Filter out generic boilerplate text, legal statements, or company introductions.
2. Conduct a strict gap analysis between the extracted job skills and the provided Resume text.
3. Calculate a precise compatibility Match Score (0.0 to 100.0) based on coverage and experience levels.
4. Output your detailed assessment in strict JSON format.

JOB TITLE: {job_title}
COMPANY: {company}

JOB DESCRIPTION:
{job_description}

CANDIDATE RESUME:
{resume_text}

Provide your analysis in the following JSON structure (do not include any conversational text, markdown formatting blocks other than plain JSON, or extra symbols):
{{
  "match_score": 82.4,
  "strengths": [
    "Proven expertise in X tech as demonstrated by Y project/achievement in resume",
    "Solid alignment with requirements for Z"
  ],
  "missing_skills": [
    "Explicit required skill X mentioned in the job description but missing or underrepresented in the resume",
    "Knowledge of Y"
  ],
  "resume_gaps": [
    "Structural gap: Candidate lacks production experience in X",
    "Missing proof of work in Y"
  ],
  "tailoring_recommendations": [
    "Add bullet points in prior experience demonstrating hands-on work with X",
    "Integrate keyword Y into your core skills summary statement"
  ]
}}
"""
            )
            
            chain = prompt_template | llm
            response = chain.invoke({
                "job_title": job_title,
                "company": company,
                "job_description": job_description,
                "resume_text": resume_text
            })
            
            content = response.content.strip()
            # Clean any markdown wrap ```json ... ```
            if content.startswith("```"):
                lines = content.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
            
            data = json.loads(content.strip())
            return data

        except Exception as e:
            logger.error(f"Error in OpenAI Job Analysis: {e}. Trying Gemini fallback.")

    if is_gemini_configured():
        try:
            prompt = f"""You are an elite technical recruiter, NLP data scientist, and AI talent matcher. 
Your goal is to achieve 85%+ accuracy in extracting key required skills and qualifications from raw job descriptions and comparing them against the candidate's Resume.

JOB TITLE: {job_title}
COMPANY: {company}

JOB DESCRIPTION:
{job_description}

CANDIDATE RESUME:
{resume_text}

Provide your analysis in the following JSON structure (do not include any conversational text, markdown formatting blocks other than plain JSON, or extra symbols):
{{
  "match_score": 82.4,
  "strengths": [
    "Proven expertise in X tech as demonstrated by Y project/achievement in resume",
    "Solid alignment with requirements for Z"
  ],
  "missing_skills": [
    "Explicit required skill X mentioned in the job description but missing or underrepresented in the resume",
    "Knowledge of Y"
  ],
  "resume_gaps": [
    "Structural gap: Candidate lacks production experience in X",
    "Missing proof of work in Y"
  ],
  "tailoring_recommendations": [
    "Add bullet points in prior experience demonstrating hands-on work with X",
    "Integrate keyword Y into your core skills summary statement"
  ]
}}
"""
            content = call_gemini(prompt, response_mime_type="application/json")
            content = content.strip()
            if content.startswith("```"):
                lines = content.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
            data = json.loads(content.strip())
            return data
        except Exception as e:
            logger.error(f"Error in Gemini Job Analysis: {e}. Using mock backup service.")

    logger.info("AI API keys not configured. Falling back to local offline analysis generator.")
    return get_contextual_mock_analysis(job_title, company, job_description)


def generate_mock_questions(job_title: str, company: str, job_description: str, resume_text: str) -> List[Dict[str, Any]]:
    """Generates 3 customized interview questions based on job description & resume alignment."""
    
    mock_questions = [
        {
            "id": 1,
            "question": f"Can you describe a challenging feature you developed, and how you would apply similar patterns to your work as a {job_title or 'Software Engineer'} at {company or 'our company'}?",
            "category": "Behavioral",
            "hint": "Focus on the STAR method (Situation, Task, Action, Result) and align it with the core tech requirements listed."
        },
        {
            "id": 2,
            "question": f"The job description highlights optimization and performance. Looking at your resume, how have you measured and improved performance in your previous applications?",
            "category": "Technical",
            "hint": "Mention specific tools (profilers, network logs) and quantifiable improvements like speed-ups or database indices."
        },
        {
            "id": 3,
            "question": f"If we asked you to lead the integration of a critical API under a tight deadline with incomplete documentation, what is your step-by-step strategy to handle it?",
            "category": "Situational",
            "hint": "Address how you communicate ambiguity with stakeholders, read raw code/SDK outputs, and deliver a minimum viable feature first."
        }
    ]

    if is_openai_configured():
        try:
            llm = ChatOpenAI(openai_api_key=settings.OPENAI_API_KEY, model="gpt-4o-mini", temperature=0.7)
            prompt_template = PromptTemplate.from_template(
                """You are a senior engineering manager hiring a {job_title} at {company}.
Create exactly 3 tailored mock interview questions for the candidate based on their Resume and the Job Description.
Make 1 question Technical, 1 Behavioral, and 1 Situational. Add a helpful hint for each.

JOB DESCRIPTION:
{job_description}

CANDIDATE RESUME:
{resume_text}

Return your output strictly as a JSON list matching this format (no other text, no markdown tags):
[
  {{
    "id": 1,
    "question": "The question text here...",
    "category": "Technical",
    "hint": "A short hint for the candidate..."
  }},
  ...
]
"""
            )
            
            chain = prompt_template | llm
            response = chain.invoke({
                "job_title": job_title,
                "company": company,
                "job_description": job_description,
                "resume_text": resume_text
            })
            
            content = response.content.strip()
            if content.startswith("```"):
                lines = content.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
                    
            data = json.loads(content.strip())
            return data
            
        except Exception as e:
            logger.error(f"Error in OpenAI Mock Question Generation: {e}. Trying Gemini fallback.")

    if is_gemini_configured():
        try:
            prompt = f"""You are a senior engineering manager hiring a {job_title} at {company}.
Create exactly 3 tailored mock interview questions for the candidate based on their Resume and the Job Description.
Make 1 question Technical, 1 Behavioral, and 1 Situational. Add a helpful hint for each.

JOB DESCRIPTION:
{job_description}

CANDIDATE RESUME:
{resume_text}

Return your output strictly as a JSON list matching this format:
[
  {{
    "id": 1,
    "question": "The question text here...",
    "category": "Technical",
    "hint": "A short hint for the candidate..."
  }},
  ...
]
"""
            content = call_gemini(prompt, response_mime_type="application/json")
            content = content.strip()
            if content.startswith("```"):
                lines = content.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
            data = json.loads(content.strip())
            return data
        except Exception as e:
            logger.error(f"Error in Gemini Mock Question Generation: {e}. Using static mock questions.")

    logger.info("AI API keys not configured. Using pre-formed interview prep generator.")
    return mock_questions


def evaluate_answer(question: str, answer: str, job_description: str) -> Dict[str, Any]:
    """Evaluates the candidate's answer and returns scoring metrics, positive aspects, gaps, and an optimal response template."""
    
    mock_evaluation = {
        "score": 8,
        "feedback": "This is a solid, articulate answer that addresses the core prompt well. You show clear technical familiarity and logical structured thinking. To stand out, try including more specific metrics of success and outlining exact challenges faced during execution.",
        "strong_points": [
            "Clear structure showing logical progression.",
            "Reflects professional familiarity with industry-standard development terms.",
            "Polite and proactive tone."
        ],
        "areas_of_improvement": [
            "Lacks quantifiable metrics (e.g. speed improved by X%, or user retention increased by Y%).",
            "Could explain more about standard edge cases encountered."
        ],
        "sample_better_answer": "In my previous project, we solved a similar issue by introducing a Redis cache. This reduced the database query load by 40% and improved client response times from 350ms to 80ms. I structured our API queries using pagination and indices which ensured standard queries executed in O(1) time. This helped us handle high traffic peaks during system updates."
    }

    if is_openai_configured():
        try:
            llm = ChatOpenAI(openai_api_key=settings.OPENAI_API_KEY, model="gpt-4o-mini", temperature=0.3)
            prompt_template = PromptTemplate.from_template(
                """You are a technical interviewer evaluating a candidate's response to an interview question.
Review the question, their answer, and the general context of the job description.

JOB CONTEXT:
{job_description}

QUESTION:
{question}

CANDIDATE'S ANSWER:
{answer}

Provide feedback and grading. Return your feedback strictly in JSON format using this exact structure (no conversational markdown wrappers):
{{
  "score": 8,
  "feedback": "Overall summary of the candidate's performance...",
  "strong_points": ["First good thing", "Second good thing"],
  "areas_of_improvement": ["First gap", "Second gap"],
  "sample_better_answer": "An exemplary response illustrating what an ideal answer would look like..."
}}
"""
            )
            
            chain = prompt_template | llm
            response = chain.invoke({
                "job_description": job_description,
                "question": question,
                "answer": answer
            })
            
            content = response.content.strip()
            if content.startswith("```"):
                lines = content.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
                    
            data = json.loads(content.strip())
            return data
            
        except Exception as e:
            logger.error(f"Error in OpenAI Answer Evaluation: {e}. Trying Gemini fallback.")

    if is_gemini_configured():
        try:
            prompt = f"""You are a technical interviewer evaluating a candidate's response to an interview question.
Review the question, their answer, and the general context of the job description.

JOB CONTEXT:
{job_description}

QUESTION:
{question}

CANDIDATE'S ANSWER:
{answer}

Provide feedback and grading. Return your feedback strictly in JSON format using this exact structure:
{{
  "score": 8,
  "feedback": "Overall summary of the candidate's performance...",
  "strong_points": ["First good thing", "Second good thing"],
  "areas_of_improvement": ["First gap", "Second gap"],
  "sample_better_answer": "An exemplary response illustrating what an ideal answer would look like..."
}}
"""
            content = call_gemini(prompt, response_mime_type="application/json")
            content = content.strip()
            if content.startswith("```"):
                lines = content.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
            data = json.loads(content.strip())
            return data
        except Exception as e:
            logger.error(f"Error in Gemini Answer Evaluation: {e}. Using mock evaluation backup.")

    logger.info("AI API keys not configured. Using offline mock evaluation engine.")
    return mock_evaluation


def generate_documents(job_title: str, company: str, job_description: str, resume_text: str) -> Dict[str, str]:
    """Generates a professional cover letter and LinkedIn recruiter cold outreach template."""
    
    mock_cover_letter = f"""Dear Hiring Team at {company or 'the Company'},

I am writing to express my enthusiastic interest in the {job_title or 'Software Engineer'} position. Having reviewed your job requirements, I am confident that my technical background and passion for delivering highly-performant digital experiences make me an outstanding fit.

Throughout my development career, I have focused on writing clean, reusable code and architecting scalable backend and frontend applications. I enjoy solving complex structural challenges and translating user feedback into smooth, interactive features. Your commitment to innovation strongly resonates with my personal goal of continuous learning and quality craft.

Thank you for your time and consideration. I look forward to the opportunity to discuss how my skill set aligns with your engineering goals.

Sincerely,
The Candidate"""

    mock_outreach = f"""Hi Recruiting Team at {company or 'the Company'},

I hope you are doing well!

I recently noticed your opening for a {job_title or 'Software Engineer'} and was inspired by the work your engineering team is doing. I have a strong background in web development and recently built several responsive projects matching the skills outlined. 

I've submitted my application, but wanted to reach out directly to express my genuine interest. I would love to connect for a brief chat to see if my background matches what you are looking for in the role.

Best regards,
The Candidate"""

    if is_openai_configured():
        try:
            llm = ChatOpenAI(openai_api_key=settings.OPENAI_API_KEY, model="gpt-4o-mini", temperature=0.7)
            prompt_template = PromptTemplate.from_template(
                """You are a professional resume writer and copywriter.
Create a highly persuasive, tailored Cover Letter and a standard LinkedIn Recruiter Cold Outreach Message for the {job_title} role at {company}.
Use the job description and the candidate's resume to make it look organic, professional, and matching key terms perfectly.

JOB DESCRIPTION:
{job_description}

CANDIDATE RESUME:
{resume_text}

Return your responses strictly as a JSON object with two fields "cover_letter" and "outreach_email" (do not add any conversational markdown prefix or suffix):
{{
  "cover_letter": "The complete cover letter text...",
  "outreach_email": "The complete LinkedIn cold outreach text..."
}}
"""
            )
            
            chain = prompt_template | llm
            response = chain.invoke({
                "job_title": job_title,
                "company": company,
                "job_description": job_description,
                "resume_text": resume_text
            })
            
            content = response.content.strip()
            if content.startswith("```"):
                lines = content.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
                    
            data = json.loads(content.strip())
            return data

        except Exception as e:
            logger.error(f"Error in OpenAI Document Generation: {e}. Trying Gemini fallback.")

    if is_gemini_configured():
        try:
            prompt = f"""You are a professional resume writer and copywriter.
Create a highly persuasive, tailored Cover Letter and a standard LinkedIn Recruiter Cold Outreach Message for the {job_title} role at {company}.
Use the job description and the candidate's resume to make it look organic, professional, and matching key terms perfectly.

JOB DESCRIPTION:
{job_description}

CANDIDATE RESUME:
{resume_text}

Return your responses strictly as a JSON object with two fields "cover_letter" and "outreach_email":
{{
  "cover_letter": "The complete cover letter text...",
  "outreach_email": "The complete LinkedIn cold outreach text..."
}}
"""
            content = call_gemini(prompt, response_mime_type="application/json")
            content = content.strip()
            if content.startswith("```"):
                lines = content.split("\n")
                if lines[0].startswith("```json") or lines[0].startswith("```"):
                    content = "\n".join(lines[1:-1]) if lines[-1].strip() == "```" else "\n".join(lines[1:])
            data = json.loads(content.strip())
            return data
        except Exception as e:
            logger.error(f"Error in Gemini Document Generation: {e}. Falling back to default outreach templates.")

    logger.info("AI API keys not configured. Generating standard local outreach templates.")
    return {
        "cover_letter": mock_cover_letter,
        "outreach_email": mock_outreach
    }
