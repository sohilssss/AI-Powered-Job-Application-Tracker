import React, { useState } from 'react';
import './JobDetails.css';

export default function JobDetails({ 
  job, 
  onClose, 
  onEdit, 
  onDelete, 
  onStageChange,
  onAnalyze,
  analyzing,
  onPrepareInterviews,
  onGenerateCoverLetter
}) {
  const [activeTab, setActiveTab] = useState('details');

  // Parse AI analysis if it exists
  let aiData = null;
  if (job.match_analysis) {
    try {
      aiData = JSON.parse(job.match_analysis);
    } catch (e) {
      console.error('Error parsing match analysis JSON', e);
    }
  }

  const handleStageSelect = (e) => {
    onStageChange(job.id, e.target.value);
  };

  const getScoreColorClass = (score) => {
    if (score >= 80) return 'score-high';
    if (score >= 60) return 'score-medium';
    return 'score-low';
  };

  return (
    <div className="details-overlay modal-fadeIn">
      <div className="details-drawer glass">
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="header-meta">
            <span className="company-tag">{job.company}</span>
            <h2 className="drawer-title">{job.title}</h2>
          </div>
          <button className="drawer-close-btn" onClick={onClose}>&times;</button>
        </div>

        {/* Pipeline Quick Bar */}
        <div className="quick-bar border-bottom">
          <div className="quick-info-items">
            {job.location && <div className="info-item"><span>📍</span> {job.location}</div>}
            {job.salary && <div className="info-item"><span>💵</span> {job.salary}</div>}
            {job.url && (
              <a href={job.url} target="_blank" rel="noopener noreferrer" className="info-link">
                <span>🔗</span> View Posting
              </a>
            )}
          </div>

          <div className="stage-updater">
            <label>Stage:</label>
            <select value={job.stage} onChange={handleStageSelect} className="glass">
              {['Wishlist', 'Applied', 'Interviewing', 'Offered', 'Rejected'].map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="drawer-tabs border-bottom">
          <button 
            className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`}
            onClick={() => setActiveTab('details')}
          >
            📋 Job Specs & Notes
          </button>
          
          <button 
            className={`tab-btn ${activeTab === 'ai-match' ? 'active' : ''}`}
            onClick={() => setActiveTab('ai-match')}
          >
            ✨ AI Match Report
          </button>
          
          <button 
            className={`tab-btn ${activeTab === 'actions' ? 'active' : ''}`}
            onClick={() => setActiveTab('actions')}
          >
            ⚡ Copilot Actions
          </button>
        </div>

        {/* Drawer Content */}
        <div className="drawer-content">
          
          {/* Tab 1: Details */}
          {activeTab === 'details' && (
            <div className="tab-pane details-pane">
              {job.notes && (
                <div className="specs-section">
                  <h3>Personal Notes</h3>
                  <div className="notes-box glass">
                    <p>{job.notes}</p>
                  </div>
                </div>
              )}

              <div className="specs-section">
                <h3>Job Description</h3>
                <div className="desc-box glass">
                  {job.description ? (
                    <p className="pre-wrap">{job.description}</p>
                  ) : (
                    <p className="empty-text">No job description provided. Paste it by editing this application to unlock AI assessments!</p>
                  )}
                </div>
              </div>

              <div className="specs-actions">
                <button className="btn-edit-job glass-interactive" onClick={() => onEdit(job)}>
                  ✏️ Edit Application
                </button>
                <button className="btn-delete-job" onClick={() => {
                  if (confirm('Are you sure you want to delete this job application?')) {
                    onDelete(job.id);
                  }
                }}>
                  🗑️ Delete Entry
                </button>
              </div>
            </div>
          )}

          {/* Tab 2: AI Match */}
          {activeTab === 'ai-match' && (
            <div className="tab-pane ai-pane">
              {analyzing ? (
                <div className="ai-loading">
                  <div className="spinner"></div>
                  <p>LangChain is parsing the job parameters and comparing with your resume...</p>
                </div>
              ) : aiData ? (
                <div className="ai-report-layout">
                  {/* Circle Score Gauge */}
                  <div className="gauge-panel glass">
                    <div className={`gauge-circle ${getScoreColorClass(aiData.match_score)}`}>
                      <span className="gauge-number">{aiData.match_score}%</span>
                      <span className="gauge-label">Resume Match</span>
                    </div>
                    <div className="gauge-summary">
                      <p>This match is generated dynamically comparing your latest uploaded resume text with the job specs.</p>
                    </div>
                  </div>

                  {/* Strengths */}
                  {aiData.strengths && aiData.strengths.length > 0 && (
                    <div className="ai-section">
                      <h4 className="ai-section-title green-title">💪 Core Strengths</h4>
                      <ul className="ai-list">
                        {aiData.strengths.map((str, idx) => <li key={idx}>{str}</li>)}
                      </ul>
                    </div>
                  )}

                  {/* Missing Skills */}
                  {aiData.missing_skills && aiData.missing_skills.length > 0 && (
                    <div className="ai-section">
                      <h4 className="ai-section-title yellow-title">⚠️ Gaps / Missing Keywords</h4>
                      <div className="skills-tag-wrap">
                        {aiData.missing_skills.map((skill, idx) => (
                          <span key={idx} className="missing-skill-tag">{skill}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Resume Adjustments */}
                  {aiData.tailoring_recommendations && aiData.tailoring_recommendations.length > 0 && (
                    <div className="ai-section">
                      <h4 className="ai-section-title purple-title">💡 How to Tailor Your Resume</h4>
                      <ul className="ai-list-numeric">
                        {aiData.tailoring_recommendations.map((tip, idx) => <li key={idx}>{tip}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="ai-empty glass">
                  <div className="ai-empty-icon">✨</div>
                  <h3>Run AI Match Report</h3>
                  <p>Utilize OpenAI GPT-4o-mini & LangChain to compare your active resume text against the requirements of this role. Get a detailed match score, uncover critical missing keywords, and get tailored editing advice.</p>
                  <button className="btn-run-ai glass-interactive" onClick={() => onAnalyze(job.id)}>
                    Compare Resume & Description
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Actions */}
          {activeTab === 'actions' && (
            <div className="tab-pane actions-pane">
              <div className="action-card glass-interactive" onClick={() => onPrepareInterviews(job)}>
                <div className="action-icon">🗣️</div>
                <div className="action-details">
                  <h3>Mock Interview Practice</h3>
                  <p>AI generates 3 targeted interview questions (Technical, Behavioral, and Situational) customized for this job. Submit answers to receive granular score ratings and constructive feedback.</p>
                </div>
                <span className="arrow-icon">&rarr;</span>
              </div>

              <div className="action-card glass-interactive" onClick={() => onGenerateCoverLetter(job)}>
                <div className="action-icon">✍️</div>
                <div className="action-details">
                  <h3>Cover Letter & Outreach Generation</h3>
                  <p>Instantly craft a highly tailored Cover Letter and custom LinkedIn Recruiter Cold Outreach message written using alignment metrics from your resume and the posting description.</p>
                </div>
                <span className="arrow-icon">&rarr;</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
