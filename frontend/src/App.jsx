import React, { useState, useEffect } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import JobDetails from './components/JobDetails';
import JobForm from './components/JobForm';
import InterviewPrep from './components/InterviewPrep';
import CoverLetterGen from './components/CoverLetterGen';
import { API_URL } from './config';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  
  // Navigation states
  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard', 'interview-prep', 'cover-letter'
  const [selectedJob, setSelectedJob] = useState(null);
  
  // Resume states
  const [resume, setResume] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('my-resume.txt');

  // Form Modal states
  const [showForm, setShowForm] = useState(false);
  const [jobToEdit, setJobToEdit] = useState(null);

  // AI analysis states
  const [analyzingJobId, setAnalyzingJobId] = useState(null);

  // Fetch Jobs and Resume on mount
  useEffect(() => {
    fetchJobs();
    fetchLatestResume();
  }, []);

  const fetchJobs = () => {
    setLoadingJobs(true);
    fetch(`${API_URL}/jobs`)
      .then(res => {
        if (!res.ok) throw new Error('Network error fetching jobs');
        return res.json();
      })
      .then(data => {
        setJobs(data);
        setLoadingJobs(false);
      })
      .catch(err => {
        console.error(err);
        setLoadingJobs(false);
      });
  };

  const fetchLatestResume = () => {
    fetch(`${API_URL}/resume/latest`)
      .then(res => {
        if (!res.ok) throw new Error('Error getting resume');
        return res.json();
      })
      .then(data => {
        if (data) {
          setResume(data);
          setResumeText(data.raw_text);
          setResumeFileName(data.file_name);
        }
      })
      .catch(err => console.error(err));
  };

  // Create or Update Job
  const handleSaveJob = (jobData) => {
    const isEditing = !!jobToEdit;
    const url = isEditing ? `${API_URL}/jobs/${jobToEdit.id}` : `${API_URL}/jobs`;
    const method = isEditing ? 'PUT' : 'POST';

    fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobData)
    })
      .then(res => {
        if (!res.ok) throw new Error('Error saving opportunity');
        return res.json();
      })
      .then(savedJob => {
        if (isEditing) {
          setJobs(prev => prev.map(j => j.id === savedJob.id ? savedJob : j));
          if (selectedJob && selectedJob.id === savedJob.id) {
            setSelectedJob(savedJob);
          }
        } else {
          setJobs(prev => [savedJob, ...prev]);
        }
        setShowForm(false);
        setJobToEdit(null);
      })
      .catch(err => alert(err.message));
  };

  // Delete Job
  const handleDeleteJob = (jobId) => {
    fetch(`${API_URL}/jobs/${jobId}`, { method: 'DELETE' })
      .then(res => {
        if (!res.ok) throw new Error('Failed to delete application');
        setJobs(prev => prev.filter(j => j.id !== jobId));
        setSelectedJob(null);
      })
      .catch(err => alert(err.message));
  };

  // Update stage instantly (drag/drop advance or selector update)
  const handleStageChange = (jobId, newStage) => {
    fetch(`${API_URL}/jobs/${jobId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: newStage })
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to update stage');
        return res.json();
      })
      .then(updatedJob => {
        setJobs(prev => prev.map(j => j.id === jobId ? updatedJob : j));
        if (selectedJob && selectedJob.id === jobId) {
          setSelectedJob(updatedJob);
        }
      })
      .catch(err => alert(err.message));
  };

  // Run AI Resume Match Assessment
  const handleAnalyzeJob = (jobId) => {
    if (!resume) {
      alert('Please upload or paste your resume before analyzing!');
      return;
    }
    setAnalyzingJobId(jobId);
    fetch(`${API_URL}/jobs/${jobId}/analyze`, { method: 'POST' })
      .then(res => {
        if (!res.ok) return res.json().then(e => { throw new Error(e.detail || 'Analysis failed') });
        return res.json();
      })
      .then(() => {
        // Fetch updated job details to load fresh score and parsed analyses
        fetch(`${API_URL}/jobs/${jobId}`)
          .then(res => res.json())
          .then(updatedJob => {
            setJobs(prev => prev.map(j => j.id === jobId ? updatedJob : j));
            if (selectedJob && selectedJob.id === jobId) {
              setSelectedJob(updatedJob);
            }
            setAnalyzingJobId(null);
          });
      })
      .catch(err => {
        alert(err.message);
        setAnalyzingJobId(null);
      });
  };

  // Handle Resume Upload (.txt file)
  const handleResumeFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploadingResume(true);
    const formData = new FormData();
    formData.append('file', file);

    fetch(`${API_URL}/resume`, {
      method: 'POST',
      body: formData
    })
      .then(res => {
        if (!res.ok) throw new Error('Resume upload failed');
        return res.json();
      })
      .then(savedResume => {
        setResume(savedResume);
        setResumeText(savedResume.raw_text);
        setResumeFileName(savedResume.file_name);
        setUploadingResume(false);
        alert('Resume uploaded successfully! AI Matcher, Interview Prep, and Cover Letter Gen features are now unlocked.');
      })
      .catch(err => {
        alert(err.message);
        setUploadingResume(false);
      });
  };

  // Handle Manual Resume Pasting
  const handleSaveResumeText = (e) => {
    e.preventDefault();
    if (!resumeText.strip || !resumeText.trim()) return;

    setUploadingResume(true);
    const formData = new FormData();
    formData.append('file_name', resumeFileName);
    formData.append('raw_text', resumeText.trim());

    fetch(`${API_URL}/resume/text`, {
      method: 'POST',
      body: formData
    })
      .then(res => {
        if (!res.ok) throw new Error('Resume update failed');
        return res.json();
      })
      .then(savedResume => {
        setResume(savedResume);
        setUploadingResume(false);
        setShowResumeModal(false);
        alert('Resume text saved successfully! AI Matcher, Interview Prep, and Cover Letter Gen features are now unlocked.');
      })
      .catch(err => {
        alert(err.message);
        setUploadingResume(false);
      });
  };

  return (
    <div className="app-layout">
      {/* Sleek Glowing Header */}
      <header className="app-header glass">
        <div className="header-logo" onClick={() => { setCurrentView('dashboard'); setSelectedJob(null); }}>
          <span className="logo-spark">✨</span>
          <h1>AI Job Tracker <span className="title-suffix">Copilot</span></h1>
        </div>

        {/* Global Resume Control */}
        <div className="resume-widget">
          {resume ? (
            <div className="resume-badge-group">
              <div className="resume-badge active-resume" onClick={() => setShowResumeModal(true)}>
                <span className="badge-dot"></span>
                <span className="resume-file-name" title={resume.file_name}>
                  📄 {resume.file_name}
                </span>
              </div>
              <label className="btn-upload-sub glass-interactive">
                Change File
                <input 
                  type="file" 
                  accept=".txt" 
                  onChange={handleResumeFileUpload} 
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          ) : (
            <div className="resume-badge-group">
              <div className="resume-badge no-resume" onClick={() => setShowResumeModal(true)}>
                <span>⚠️ Upload Resume to unlock AI Features</span>
              </div>
              <label className="btn-upload-primary glass-interactive">
                Upload .txt
                <input 
                  type="file" 
                  accept=".txt" 
                  onChange={handleResumeFileUpload} 
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          )}
        </div>
      </header>

      {/* Main Body Routing Panel */}
      <main className="app-main-content">
        {currentView === 'dashboard' && (
          <>
            {loadingJobs ? (
              <div className="ai-loading">
                <div className="spinner"></div>
                <p>Loading application pipeline...</p>
              </div>
            ) : (
              <Dashboard 
                jobs={jobs}
                onJobClick={(job) => setSelectedJob(job)}
                onAddClick={() => {
                  setJobToEdit(null);
                  setShowForm(true);
                }}
                onStageChange={handleStageChange}
              />
            )}
          </>
        )}

        {currentView === 'interview-prep' && selectedJob && (
          <InterviewPrep 
            job={selectedJob}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'cover-letter' && selectedJob && (
          <CoverLetterGen 
            job={selectedJob}
            onBack={() => setCurrentView('dashboard')}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="global-footer">
        <p>AI Job Tracker Copilot &bull; Crafted using React &bull; FastAPI &bull; Python &bull; LangChain &bull; OpenAI API</p>
      </footer>

      {/* Drawer Details Modal */}
      {selectedJob && currentView === 'dashboard' && (
        <JobDetails 
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onEdit={(job) => {
            setJobToEdit(job);
            setShowForm(true);
          }}
          onDelete={handleDeleteJob}
          onStageChange={handleStageChange}
          onAnalyze={handleAnalyzeJob}
          analyzing={analyzingJobId === selectedJob.id}
          onPrepareInterviews={(job) => {
            setSelectedJob(job);
            setCurrentView('interview-prep');
          }}
          onGenerateCoverLetter={(job) => {
            setSelectedJob(job);
            setCurrentView('cover-letter');
          }}
        />
      )}

      {/* Create/Edit Form Modal */}
      {showForm && (
        <JobForm 
          job={jobToEdit}
          onSave={handleSaveJob}
          onCancel={() => {
            setShowForm(false);
            setJobToEdit(null);
          }}
        />
      )}

      {/* Resume Upload / Text-Paste Modal */}
      {showResumeModal && (
        <div className="form-overlay modal-fadeIn">
          <div className="form-modal glass">
            <div className="form-header">
              <h2>My Resume Profile</h2>
              <button className="btn-close" onClick={() => setShowResumeModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSaveResumeText} className="form-body">
              <p className="resume-modal-tip">
                You can upload a `.txt` resume file, or directly paste your resume text below (e.g. including target skills, achievements, and work experience) to let the AI analyze and match you.
              </p>
              
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label>Resume File Label / Name</label>
                <input 
                  type="text"
                  value={resumeFileName}
                  onChange={(e) => setResumeFileName(e.target.value)}
                  placeholder="e.g. Developer-Resume-2026.txt"
                  required
                />
              </div>

              <div className="form-group">
                <label>Resume Text Content</label>
                <textarea 
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste work experience, technologies, accomplishments..."
                  rows="12"
                  required
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary glass-interactive" onClick={() => setShowResumeModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary glass-interactive" disabled={uploadingResume}>
                  {uploadingResume ? 'Saving...' : 'Save Resume Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
