import React from 'react';
import { Languages, Clock } from 'lucide-react';

interface Segment {
  start: number;
  end: number;
  text: string;
}

interface TimelineViewProps {
  transcription?: Segment[];
  translation?: Segment[];
}

const TimelineView: React.FC<TimelineViewProps> = ({ 
  transcription = [], 
  translation = [] 
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms}`;
  };

  const hasData = transcription.length > 0 || translation.length > 0;

  return (
    <div className="glass-card fade-in" style={{ padding: '2rem' }}>
      <h3 style={{ 
        fontSize: '1.15rem', 
        marginBottom: '1.5rem', 
        display: 'flex', 
        alignItems: 'center', 
        gap: '0.5rem',
        color: 'var(--text-primary)'
      }}>
        <Languages size={18} color="var(--color-primary)" />
        Dubbing Script Timeline
      </h3>

      {!hasData ? (
        <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Timeline script is not available. Dubbing needs to complete first.
        </div>
      ) : (
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '1rem',
          maxHeight: '400px',
          overflowY: 'auto',
          paddingRight: '0.5rem'
        }}>
          {transcription.map((engSeg, idx) => {
            const telSeg = translation[idx] || { text: '...' };
            
            return (
              <div 
                key={idx} 
                style={{ 
                  display: 'grid',
                  gridTemplateColumns: '80px 1fr 1fr',
                  gap: '1.5rem',
                  padding: '1rem',
                  borderRadius: 'var(--border-radius-md)',
                  background: 'rgba(255, 255, 255, 0.01)',
                  border: '1px solid var(--border-color)',
                  alignItems: 'start'
                }}
              >
                {/* Timestamp Column */}
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column',
                  gap: '0.2rem',
                  color: 'var(--text-secondary)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  marginTop: '0.2rem'
                }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                    <Clock size={11} color="var(--color-primary)" />
                    {formatTime(engSeg.start)}
                  </span>
                  <span style={{ paddingLeft: '0.9rem', color: 'var(--text-muted)' }}>
                    to {formatTime(engSeg.end)}
                  </span>
                </div>

                {/* English Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Original English
                  </span>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>
                    {engSeg.text}
                  </p>
                </div>

                {/* Telugu Column */}
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '0.25rem',
                  borderLeft: '1px solid rgba(255, 255, 255, 0.05)',
                  paddingLeft: '1rem'
                }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Telugu Dub
                  </span>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.4, fontWeight: 500 }}>
                    {telSeg.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TimelineView;
