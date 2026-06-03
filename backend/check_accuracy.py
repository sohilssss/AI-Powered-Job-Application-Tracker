import sys
import os
import json

# Ensure backend folder is in path to import config & ai_service
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.app import ai_service
from backend.app.config import settings

def run_accuracy_check():
    print("=========================================================")
    print("      SKILL EXTRACTION & MATCH ACCURACY VERIFICATION      ")
    print("=========================================================")
    
    # 1. Setup benchmark Job Description
    job_title = "Senior Frontend Engineer"
    company = "Google"
    job_description = """
    We are looking for a Senior Frontend Engineer.
    Required Technical Skills:
    - 5+ years of experience with React, JavaScript, and TypeScript.
    - Deep understanding of HTML5, CSS3, and modern CSS frameworks.
    - Solid knowledge of Git version control.
    - Experience with SQL and PostgreSQL databases is a plus.
    - Experience with Docker containerization or AWS deployment is highly desirable.
    """
    
    # 2. Setup candidate Resume (containing some, but not all of the skills)
    resume_text = """
    John Doe - Frontend Developer
    Summary:
    Experienced developer skilled in building responsive web applications.
    Technical Skills:
    - Languages & Frameworks: JavaScript, HTML, CSS, Git, SQL
    - Tools: GitHub, VS Code
    Experience:
    - Frontend Developer at TechCorp: Developed interfaces using HTML and CSS. Used Git for version control.
    - Database Analyst: Queried databases using SQL.
    """
    
    # Ground truth values for testing:
    expected_gaps = {"react", "typescript", "postgresql", "docker", "aws"}
    expected_strengths = {"javascript", "html", "css", "git", "sql"}
    
    print("\n[INFO] Triggering analysis...")
    print(f"-> OpenAI Configured: {ai_service.is_openai_configured()}")
    print(f"-> Gemini Configured: {ai_service.is_gemini_configured()}")
    
    # Run analysis
    analysis = ai_service.analyze_job_description(
        job_title=job_title,
        company=company,
        job_description=job_description,
        resume_text=resume_text
    )
    
    print("\n[RESULT] Extraction Output:")
    print(json.dumps(analysis, indent=2))
    
    # Extract predicted missing skills / gaps
    predicted_gaps = set()
    for skill in analysis.get("missing_skills", []):
        predicted_gaps.add(skill.lower())
        
    for gap in analysis.get("resume_gaps", []):
        for expected in expected_gaps:
            if expected in gap.lower():
                predicted_gaps.add(expected)
                
    # Extract predicted strengths
    predicted_strengths = set()
    for strength in analysis.get("strengths", []):
        for expected in expected_strengths:
            if expected in strength.lower():
                predicted_strengths.add(expected)
                
    print("\n=========================================================")
    print("                ACCURACY METRICS EVALUATION               ")
    print("=========================================================")
    
    # Calculate gap extraction metrics (Precision, Recall, F1)
    true_positives_gap = len(predicted_gaps.intersection(expected_gaps))
    false_positives_gap = len(predicted_gaps - expected_gaps)
    false_negatives_gap = len(expected_gaps - predicted_gaps)
    
    precision_gap = true_positives_gap / (true_positives_gap + false_positives_gap) if (true_positives_gap + false_positives_gap) > 0 else 0
    recall_gap = true_positives_gap / (true_positives_gap + false_negatives_gap) if (true_positives_gap + false_negatives_gap) > 0 else 0
    f1_gap = 2 * (precision_gap * recall_gap) / (precision_gap + recall_gap) if (precision_gap + recall_gap) > 0 else 0
    
    print(f"Expected Gaps: {expected_gaps}")
    print(f"Predicted Gaps: {predicted_gaps}")
    print(f"True Positives: {true_positives_gap}")
    print(f"False Positives: {false_positives_gap}")
    print(f"False Negatives: {false_negatives_gap}")
    print(f"Gap Detection Precision: {precision_gap * 100:.1f}%")
    print(f"Gap Detection Recall: {recall_gap * 100:.1f}%")
    print(f"Gap Detection F1-Score: {f1_gap * 100:.1f}%")
    
    overall_accuracy = (true_positives_gap + len(predicted_strengths.intersection(expected_strengths))) / (len(expected_gaps) + len(expected_strengths))
    print(f"\nOverall Skill Match / Gap Accuracy: {overall_accuracy * 100:.1f}%")
    print("=========================================================")
    
    if overall_accuracy >= 0.80:
        print("[SUCCESS] Skill extraction accuracy target achieved!")
    else:
        print("[WARNING] Accuracy score is below the 80% benchmark.")
        
if __name__ == "__main__":
    run_accuracy_check()
