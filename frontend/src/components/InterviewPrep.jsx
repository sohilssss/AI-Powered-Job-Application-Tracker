import React, { useState, useEffect, useRef } from 'react';
import './InterviewPrep.css';
import { API_URL } from '../config';

export default function InterviewPrep({ job, onBack }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [answer, setAnswer] = useState('');
  
  // Timer States
  const [timer, setTimer] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef(null);
  
  // Grading States
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);

  // Fetch mock questions on mount
  useEffect(() => {
    fetch(`${API_URL}/jobs/${job.id}/interview-prep`)
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch prep questions');
        return res.json();
      })
      .then(data => {
        setQuestions(data.questions || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [job.id]);

  // Handle question selection
  const handleSelectQuestion = (q) => {
    setSelectedQuestion(q);
    setAnswer('');
    setEvaluation(null);
    
    // Reset and start timer
    setTimer(0);
    setTimerRunning(true);
    if (timerRef.current) clearInterval(timerRef.current);
    
    timerRef.current = setInterval(() => {
      setTimer(prev => prev + 1);
    }, 1000);
  };

  const handleStopTimer = () => {
    setTimerRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  // Format timer seconds to MM:SS
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  const handleEvaluate = (e) => {
    e.preventDefault();
    if (!answer.strip || !answer.trim()) return;
    
    handleStopTimer();
    setEvaluating(true);
    setEvaluation(null);

    fetch(`${API_URL}/jobs/${job.id}/interview-evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: selectedQuestion.question,
        answer: answer.trim()
      })
    })
      .then(res => {
        if (!res.ok) throw new Error('Evaluation failed');
        return res.json();
      })
      .then(data => {
        setEvaluation(data);
        setEvaluating(false);
      })
      .catch(err => {
        console.error(err);
        setEvaluating(false);
      });
  };

  const handleResetQuestion = () => {
    setSelectedQuestion(null);
    setAnswer('');
    setEvaluation(null);
    handleStopTimer();
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <div className="prep-container">
      {/* Header */}
      <div className="prep-header border-bottom">
        <button className="btn-back" onClick={onBack}>
          &larr; Back to {job.company} details
        </button>
        <div className="prep-title-wrap">
          <span className="prep-badge">AI COPILOT</span>
          <h2>Mock Interview Coach</h2>
        </div>
      </div>

      {loading ? (
        <div className="ai-loading">
          <div className="spinner"></div>
          <p>Generating custom interview questions based on job description & your resume profile...</p>
        </div>
      ) : !selectedQuestion ? (
        /* Question List Screen */
        <div className="prep-intro">
          <div className="intro-card glass">
            <h3>Prepare for {job.title} at {job.company}</h3>
            <p>Our AI coach analyzed the requirements of this role and drafted three tailored behavioral, technical, and situational interview queries designed to test your exact skills. Select one below to begin.</p>
          </div>

          <div className="questions-grid">
            {questions.map((q) => (
              <div 
                key={q.id} 
                className="question-selector-card glass-interactive"
                onClick={() => handleSelectQuestion(q)}
              >
                <div className="q-card-head">
                  <span className={`q-category cat-${q.category.toLowerCase()}`}>{q.category}</span>
                  <span className="q-number">Question #{q.id}</span>
                </div>
                <p className="q-text">"{q.question}"</p>
                <span className="btn-start-answer">Answer Question &rarr;</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Answer Input & Evaluation Screen */
        <div className="prep-simulator">
          {/* Top Panel */}
          <div className="simulator-top glass">
            <div className="q-active-details">
              <span className={`q-category cat-${selectedQuestion.category.toLowerCase()}`}>{selectedQuestion.category}</span>
              <p className="q-active-text">"{selectedQuestion.question}"</p>
              {selectedQuestion.hint && <p className="q-hint">💡 <strong>Coach Tip:</strong> {selectedQuestion.hint}</p>}
            </div>

            <div className="timer-panel">
              <span className="timer-label">Elapse:</span>
              <span className={`timer-clock ${timerRunning ? 'active-clock' : ''}`}>
                {formatTime(timer)}
              </span>
              {timerRunning && <button className="btn-pause-timer" onClick={handleStopTimer}>Pause</button>}
            </div>
          </div>

          <div className="simulator-grid">
            {/* Input Form */}
            <form onSubmit={handleEvaluate} className="answer-form glass">
              <div className="form-header-small">
                <h4>Your Answer</h4>
                {timerRunning && <span className="typing-status">Recording response time...</span>}
              </div>
              
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your response here... (Try to structure it using the STAR framework: Situation, Task, Action, Result)"
                rows="10"
                disabled={evaluating}
                required
              />

              <div className="form-footer-actions">
                <button type="button" className="btn-cancel-sim" onClick={handleResetQuestion} disabled={evaluating}>
                  Change Question
                </button>
                <button type="submit" className="btn-submit-eval glass-interactive" disabled={evaluating || !answer.trim()}>
                  {evaluating ? 'Evaluating...' : 'Submit to AI Coach'}
                </button>
              </div>
            </form>

            {/* Assessment feedback */}
            <div className="evaluation-panel">
              {evaluating && (
                <div className="eval-loading glass">
                  <div className="spinner"></div>
                  <h4>Grading Your Answer...</h4>
                  <p>Comparing details against requirements and drafting specific suggestions...</p>
                </div>
              )}

              {evaluation && (
                <div className="eval-results glass">
                  <div className="eval-header">
                    <h3>Performance Score</h3>
                    <div className="eval-score-badge">
                      <span className="score-num">{evaluation.score}</span>
                      <span className="score-den">/ 10</span>
                    </div>
                  </div>

                  <p className="eval-summary">{evaluation.feedback}</p>

                  <div className="eval-points-grid">
                    <div className="eval-points-box">
                      <h4 className="points-title green-title">💪 Strong Points</h4>
                      <ul className="points-list green-points">
                        {evaluation.strong_points.map((p, i) => <li key={i}>{p}</li>)}
                      </ul>
                    </div>

                    <div className="eval-points-box">
                      <h4 className="points-title yellow-title">⚠️ Areas to Refine</h4>
                      <ul className="points-list yellow-points">
                        {evaluation.areas_of_improvement.map((p, i) => <li key={i}>{p}</li>)}
                      </ul>
                    </div>
                  </div>

                  <div className="eval-better-box">
                    <h4 className="better-title">💡 Recommended Response Example</h4>
                    <p className="better-content pre-wrap">{evaluation.sample_better_answer}</p>
                  </div>
                </div>
              )}

              {!evaluating && !evaluation && (
                <div className="eval-placeholder glass">
                  <div className="ph-icon">🗣️</div>
                  <h4>Ready to Grade</h4>
                  <p>Complete your written response and click "Submit to AI Coach" to get a comprehensive review and model answer blueprint.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
