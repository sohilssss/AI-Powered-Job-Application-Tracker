import React, { useState } from 'react';
import './JobForm.css';

export default function JobForm({ job, onSave, onCancel }) {
  const [title, setTitle] = useState(job ? job.title : '');
  const [company, setCompany] = useState(job ? job.company : '');
  const [salary, setSalary] = useState(job ? job.salary : '');
  const [location, setLocation] = useState(job ? job.location : '');
  const [url, setUrl] = useState(job ? job.url : '');
  const [stage, setStage] = useState(job ? job.stage : 'Wishlist');
  const [description, setDescription] = useState(job ? job.description : '');
  const [notes, setNotes] = useState(job ? job.notes : '');

  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.strip || !title.trim()) {
      setError('Job Title is required');
      return;
    }
    if (!company.strip || !company.trim()) {
      setError('Company Name is required');
      return;
    }

    setError('');
    onSave({
      title: title.trim(),
      company: company.trim(),
      salary: salary.trim(),
      location: location.trim(),
      url: url.trim(),
      stage,
      description: description.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <div className="form-overlay modal-fadeIn">
      <div className="form-modal glass">
        <div className="form-header">
          <h2>{job ? 'Edit Opportunity' : 'Add New Opportunity'}</h2>
          <button className="btn-close" onClick={onCancel}>&times;</button>
        </div>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-body">
          <div className="form-grid">
            <div className="form-group">
              <label>Job Title <span className="req">*</span></label>
              <input 
                type="text" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                placeholder="e.g. Senior Frontend Engineer"
                required
              />
            </div>

            <div className="form-group">
              <label>Company Name <span className="req">*</span></label>
              <input 
                type="text" 
                value={company} 
                onChange={(e) => setCompany(e.target.value)} 
                placeholder="e.g. Google"
                required
              />
            </div>

            <div className="form-group">
              <label>Salary Range</label>
              <input 
                type="text" 
                value={salary} 
                onChange={(e) => setSalary(e.target.value)} 
                placeholder="e.g. $120,000 - $140,000"
              />
            </div>

            <div className="form-group">
              <label>Location</label>
              <input 
                type="text" 
                value={location} 
                onChange={(e) => setLocation(e.target.value)} 
                placeholder="e.g. Remote, San Francisco"
              />
            </div>

            <div className="form-group full-width">
              <label>Job URL</label>
              <input 
                type="url" 
                value={url} 
                onChange={(e) => setUrl(e.target.value)} 
                placeholder="https://careers.company.com/job-post"
              />
            </div>

            <div className="form-group full-width">
              <label>Pipeline Stage</label>
              <div className="stage-selector">
                {['Wishlist', 'Applied', 'Interviewing', 'Offered', 'Rejected'].map(s => (
                  <button
                    key={s}
                    type="button"
                    className={`stage-select-btn stage-${s.toLowerCase()} ${stage === s ? 'active' : ''}`}
                    onClick={() => setStage(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group full-width">
              <label>Job Description</label>
              <textarea 
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                placeholder="Paste the full job description here..."
                rows="6"
              />
            </div>

            <div className="form-group full-width">
              <label>Personal Notes</label>
              <textarea 
                value={notes} 
                onChange={(e) => setNotes(e.target.value)} 
                placeholder="Add referral name, resume version used, notes about follow-up timeline..."
                rows="3"
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn-secondary glass-interactive" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary glass-interactive">
              {job ? 'Save Changes' : 'Add to Board'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
