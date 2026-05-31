import React, { useState, useEffect } from 'react';
import './CoverLetterGen.css';
import { API_URL } from '../config';

export default function CoverLetterGen({ job, onBack }) {
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState(null);
  const [activeDoc, setActiveDoc] = useState('cover-letter');
  
  // Clipboard copy states
  const [clCopied, setClCopied] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/jobs/${job.id}/generate-documents`)
      .then(res => {
        if (!res.ok) throw new Error('Failed to generate documents');
        return res.json();
      })
      .then(data => {
        setDocuments(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [job.id]);

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        if (type === 'cl') {
          setClCopied(true);
          setTimeout(() => setClCopied(false), 2000);
        } else {
          setEmailCopied(true);
          setTimeout(() => setEmailCopied(false), 2000);
        }
      })
      .catch(err => {
        console.error('Failed to copy text: ', err);
      });
  };

  return (
    <div className="doc-container">
      {/* Header */}
      <div className="doc-header border-bottom">
        <button className="btn-back" onClick={onBack}>
          &larr; Back to {job.company} details
        </button>
        <div className="doc-title-wrap">
          <span className="doc-badge">AI WRITER</span>
          <h2>Tailored Documents</h2>
        </div>
      </div>

      {loading ? (
        <div className="ai-loading">
          <div className="spinner"></div>
          <p>Analyzing job specifics against your resume to craft high-impact, custom application documents...</p>
        </div>
      ) : documents ? (
        <div className="doc-layout">
          {/* Sidebar Tabs */}
          <div className="doc-sidebar glass">
            <button 
              className={`doc-tab-btn ${activeDoc === 'cover-letter' ? 'active' : ''}`}
              onClick={() => setActiveDoc('cover-letter')}
            >
              <span className="tab-icon">✍️</span>
              <div className="tab-text">
                <h4>Cover Letter Blueprint</h4>
                <p>Tailored formal application letter</p>
              </div>
            </button>

            <button 
              className={`doc-tab-btn ${activeDoc === 'outreach' ? 'active' : ''}`}
              onClick={() => setActiveDoc('outreach')}
            >
              <span className="tab-icon">💬</span>
              <div className="tab-text">
                <h4>LinkedIn Outreach Template</h4>
                <p>Cold introductory recruiter message</p>
              </div>
            </button>
          </div>

          {/* Main Document Preview Pane */}
          <div className="doc-preview-pane">
            {activeDoc === 'cover-letter' ? (
              <div className="preview-card glass">
                <div className="preview-header border-bottom">
                  <h3>Cover Letter Blueprint</h3>
                  <button 
                    className={`btn-copy ${clCopied ? 'copied' : 'glass-interactive'}`}
                    onClick={() => handleCopy(documents.cover_letter, 'cl')}
                  >
                    {clCopied ? '✓ Copied!' : '📋 Copy to Clipboard'}
                  </button>
                </div>
                <div className="preview-body">
                  <p className="pre-wrap doc-text-field">{documents.cover_letter}</p>
                </div>
              </div>
            ) : (
              <div className="preview-card glass">
                <div className="preview-header border-bottom">
                  <h3>LinkedIn Cold Outreach</h3>
                  <button 
                    className={`btn-copy ${emailCopied ? 'copied' : 'glass-interactive'}`}
                    onClick={() => handleCopy(documents.outreach_email, 'email')}
                  >
                    {emailCopied ? '✓ Copied!' : '📋 Copy to Clipboard'}
                  </button>
                </div>
                <div className="preview-body">
                  <p className="pre-wrap doc-text-field">{documents.outreach_email}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="ai-empty glass">
          <h3>Failed to generate documents</h3>
          <p>Please make sure you have uploaded your resume profile in the main header and try again.</p>
        </div>
      )}
    </div>
  );
}
