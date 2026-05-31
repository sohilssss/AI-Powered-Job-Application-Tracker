import React from 'react';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import './Dashboard.css';

const STAGES = ['Wishlist', 'Applied', 'Interviewing', 'Offered', 'Rejected'];

function DraggableJobCard({ job, onClick }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: String(job.id),
    data: { job }
  });

  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 999 : undefined,
    boxShadow: isDragging ? '0 15px 30px rgba(139, 92, 246, 0.4)' : undefined,
    borderColor: isDragging ? 'var(--accent-purple)' : undefined,
    cursor: 'grab',
  };

  const formatSalary = (salary) => {
    if (!salary) return 'Salary not specified';
    return salary;
  };

  // Prevent event bubbling on standard mouse click vs drag initiation
  const handleCardClick = (e) => {
    // If the element has been dragged significantly, let dnd-kit handle it, otherwise click
    if (transform && (Math.abs(transform.x) > 3 || Math.abs(transform.y) > 3)) {
      return;
    }
    onClick();
  };

  return (
    <div 
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="job-card glass-interactive"
      onClick={handleCardClick}
    >
      <div className="job-card-header">
        <span className="job-company">{job.company}</span>
        {job.match_score && (
          <span className="job-score-badge">
            ✨ {Math.round(job.match_score)}%
          </span>
        )}
      </div>
      <h4 className="job-title">{job.title}</h4>
      <div className="job-meta">
        {job.location && (
          <div className="job-meta-item">
            <span>📍</span> {job.location}
          </div>
        )}
        <div className="job-meta-item">
          <span>💵</span> {formatSalary(job.salary)}
        </div>
      </div>
    </div>
  );
}

function DroppableColumn({ stage, count, children }) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage
  });

  const getStageClass = (stage) => {
    return `stage-dot stage-${stage.toLowerCase()}`;
  };

  const columnStyle = {
    backgroundColor: isOver ? 'rgba(139, 92, 246, 0.08)' : undefined,
    borderColor: isOver ? 'rgba(139, 92, 246, 0.4)' : undefined,
    boxShadow: isOver ? '0 0 15px rgba(139, 92, 246, 0.15)' : undefined,
    transition: 'all 0.2s ease',
  };

  return (
    <div 
      ref={setNodeRef}
      style={columnStyle}
      className="kanban-column glass"
    >
      <div className="column-header">
        <div className="column-title-wrap">
          <span className={getStageClass(stage)}></span>
          <h3>{stage}</h3>
        </div>
        <span className="column-count">{count}</span>
      </div>

      <div className="column-body">
        {count === 0 ? (
          <div className="column-empty">
            <p>No applications</p>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

export default function Dashboard({ jobs, onJobClick, onAddClick, onStageChange }) {
  // Compute aggregate stats
  const total = jobs.length;
  const interviewing = jobs.filter(j => j.stage === 'Interviewing').length;
  const offers = jobs.filter(j => j.stage === 'Offered').length;
  const successRate = total > 0 ? Math.round((offers / total) * 100) : 0;

  // Group jobs by stage
  const groupedJobs = STAGES.reduce((acc, stage) => {
    acc[stage] = jobs.filter(job => job.stage === stage);
    return acc;
  }, {});

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active) {
      const jobId = Number(active.id);
      const newStage = over.id;
      const job = active.data.current?.job;
      
      if (job && job.stage !== newStage) {
        onStageChange(jobId, newStage);
      }
    }
  };

  return (
    <div className="dashboard-container">
      {/* Metrics Row */}
      <div className="metrics-grid">
        <div className="metric-card glass">
          <div className="metric-icon total-icon">💼</div>
          <div className="metric-info">
            <span className="metric-label">Total Tracked</span>
            <h3 className="metric-value">{total}</h3>
          </div>
        </div>
        
        <div className="metric-card glass">
          <div className="metric-icon interview-icon">🗣️</div>
          <div className="metric-info">
            <span className="metric-label">Interviewing</span>
            <h3 className="metric-value">{interviewing}</h3>
          </div>
        </div>

        <div className="metric-card glass">
          <div className="metric-icon offer-icon">🎉</div>
          <div className="metric-info">
            <span className="metric-label">Offers Secured</span>
            <h3 className="metric-value">{offers}</h3>
          </div>
        </div>

        <div className="metric-card glass">
          <div className="metric-icon success-icon">📈</div>
          <div className="metric-info">
            <span className="metric-label">Success Rate</span>
            <h3 className="metric-value">{successRate}%</h3>
          </div>
        </div>
      </div>

      {/* Kanban Header */}
      <div className="board-header">
        <div className="board-title-group">
          <h2 className="section-title">Application Pipeline</h2>
          <p className="section-subtitle-small">Drag and drop cards across columns to advance their status</p>
        </div>
        <button className="btn-add glass-interactive" onClick={onAddClick}>
          <span>+</span> Add Opportunity
        </button>
      </div>

      {/* Kanban Board Grid wrapped with DndContext */}
      <DndContext onDragEnd={handleDragEnd}>
        <div className="kanban-board">
          {STAGES.map(stage => (
            <DroppableColumn 
              key={stage} 
              stage={stage} 
              count={groupedJobs[stage].length}
            >
              {groupedJobs[stage].map(job => (
                <DraggableJobCard 
                  key={job.id} 
                  job={job} 
                  onClick={() => onJobClick(job)}
                />
              ))}
            </DroppableColumn>
          ))}
        </div>
      </DndContext>
    </div>
  );
}
