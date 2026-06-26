import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileVideo, AlertCircle, Film, Sparkles, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import TimelineView from '../components/TimelineView';
import { videoService } from '../services/api';

const VideoDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [video, setVideo] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const pollingRef = useRef<any>(null);

  const fetchVideoStatus = async (silent = false) => {
    if (!id) return;
    if (!silent) setIsLoading(true);
    try {
      const data = await videoService.getStatus(parseInt(id));
      setVideo(data);
      
      // Stop polling if completed or failed
      if (data.status === 'completed' || data.status === 'failed') {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || "Failed to load video details.");
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVideoStatus();

    // Start polling every 3 seconds to get live status
    pollingRef.current = setInterval(() => {
      fetchVideoStatus(true);
    }, 3000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [id]);

  const getStepStatusText = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return 'Queueing job request...';
      case 'downloading': return 'Downloading video from external URL (yt-dlp)...';
      case 'processing': 
        if (video?.progress < 50) return 'Extracting original audio track...';
        if (video?.progress < 65) return 'Generating English transcript with Whisper...';
        if (video?.progress < 80) return 'Translating transcript to Telugu with Gemma4 LLM...';
        if (video?.progress < 95) return 'Synthesizing Telugu audio track with edge-tts...';
        return 'Blending video track with Telugu dubbed audio...';
      case 'completed': return 'Dubbing completed successfully!';
      case 'failed': return 'Dubbing pipeline failed.';
      default: return 'Processing...';
    }
  };

  if (isLoading && !video) {
    return (
      <div className="app-container">
        <Navbar userName="Content Creator" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <div className="spinner" style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(255,255,255,0.1)',
            borderTopColor: 'var(--color-primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="app-container">
        <Navbar userName="Content Creator" />
        <main className="main-content" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div className="glass-card" style={{ padding: '3rem 2rem', maxWidth: '500px', margin: '0 auto' }}>
            <AlertCircle size={48} color="var(--color-error)" style={{ marginBottom: '1rem' }} />
            <h2 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Error</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>{error || "Video not found."}</p>
            <Link to="/" className="btn btn-primary">
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const isCompleted = video.status === 'completed';
  const isFailed = video.status === 'failed';
  const isProcessing = !isCompleted && !isFailed;

  return (
    <div className="app-container">
      <div className="glow-bg-mesh" />
      <Navbar userName="Content Creator" />

      <main className="main-content" style={{ position: 'relative', zIndex: 1 }}>
        
        {/* Back Link */}
        <div style={{ marginBottom: '1.5rem' }}>
          <Link to="/" style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '0.4rem', 
            color: 'var(--text-secondary)', 
            textDecoration: 'none',
            fontSize: '0.9rem',
            fontWeight: 500,
            transition: 'color var(--transition-fast)'
          }} className="hover-underline">
            <ArrowLeft size={14} />
            Back to Dashboard
          </Link>
        </div>

        {/* Video Header & Meta */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'flex-start',
          gap: '1.5rem',
          flexWrap: 'wrap',
          marginBottom: '2rem'
        }}>
          <div>
            <h1 className="gradient-text glow-text" style={{ fontSize: '1.75rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Film size={24} color="var(--color-primary)" />
              {video.source_url ? 'Imported Web Video' : video.original_video?.split('/').pop()?.split('\\').pop() || 'Video Job Details'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Target Language: <strong style={{ color: 'var(--text-primary)' }}>{video.language}</strong> 
              {video.source_url && <span style={{ marginLeft: '1rem', wordBreak: 'break-all' }}>Source: <a href={video.source_url} target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary)' }}>{video.source_url}</a></span>}
            </p>
          </div>

          {isCompleted && (
            <a 
              href={videoService.getDownloadUrl(video.id)} 
              className="btn btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Download size={16} />
              Download Dubbed MP4
            </a>
          )}
        </div>

        {/* PROCESSING & STATUS CARD */}
        {isProcessing && (
          <div className="glass-card fade-in" style={{ padding: '2.5rem 2rem', textAlign: 'center', marginBottom: '2rem' }}>
            <div className="spinner" style={{
              width: '48px',
              height: '48px',
              border: '3px solid rgba(255,255,255,0.03)',
              borderTopColor: 'var(--color-primary)',
              borderRadius: '50%',
              animation: 'spin 1.2s linear infinite',
              margin: '0 auto 1.5rem auto'
            }} />
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
              {getStepStatusText(video.status)}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              We are processing your video. This page will update automatically.
            </p>

            <div style={{ maxWidth: '480px', margin: '0 auto' }}>
              <div style={{ 
                height: '8px', 
                background: 'rgba(255,255,255,0.05)', 
                borderRadius: 'var(--border-radius-full)',
                overflow: 'hidden',
                marginBottom: '0.5rem'
              }}>
                <div style={{ 
                  width: `${video.progress}%`, 
                  height: '100%', 
                  background: 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))',
                  borderRadius: 'var(--border-radius-full)',
                  transition: 'width 0.4s ease'
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>Phase Progress</span>
                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{video.progress}%</span>
              </div>
            </div>
          </div>
        )}

        {/* FAILED JOB SCREEN */}
        {isFailed && (
          <div className="glass-card fade-in" style={{ padding: '2.5rem 2rem', textAlign: 'center', marginBottom: '2rem', borderLeft: '4px solid var(--color-error)' }}>
            <AlertCircle size={40} color="var(--color-error)" style={{ margin: '0 auto 1rem auto' }} />
            <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Dubbing Job Failed</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: '500px', margin: '0 auto 1.5rem auto', lineHeight: 1.4 }}>
              The pipeline encountered an error during execution. This could be due to an unreachable video URL, incompatible audio track structure, or API rate limits.
            </p>
            <Link to="/" className="btn btn-secondary">
              Try a Different Video
            </Link>
          </div>
        )}

        {/* COMPLETED: DUAL PLAYERS GRID */}
        {isCompleted && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            <div className="players-grid">
              
              {/* Original Video Player */}
              <div className="glass-card fade-in" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', padding: '0.25rem 0.5rem' }}>
                  <Film size={14} />
                  Original English Video
                </h3>
                <div style={{
                  position: 'relative',
                  width: '100%',
                  paddingTop: '56.25%', // 16:9 Aspect Ratio
                  background: '#040711',
                  borderRadius: 'var(--border-radius-md)',
                  overflow: 'hidden',
                  border: '1px solid rgba(255,255,255,0.03)'
                }}>
                  <video
                    src={videoService.getVideoFileUrl(video.original_video)}
                    controls
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain'
                    }}
                  />
                </div>
              </div>

              {/* Dubbed Video Player */}
              <div className="glass-card fade-in" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderColor: 'rgba(99,102,241,0.2)' }}>
                <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-primary)', padding: '0.25rem 0.5rem' }}>
                  <Sparkles size={14} />
                  Telugu Dubbed Video
                </h3>
                <div style={{
                  position: 'relative',
                  width: '100%',
                  paddingTop: '56.25%', // 16:9 Aspect Ratio
                  background: '#040711',
                  borderRadius: 'var(--border-radius-md)',
                  overflow: 'hidden',
                  border: '1px solid rgba(99,102,241,0.1)'
                }}>
                  <video
                    src={videoService.getVideoFileUrl(video.dubbed_video)}
                    controls
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain'
                    }}
                  />
                </div>
              </div>

            </div>

            {/* Timeline Script View */}
            <TimelineView 
              transcription={video.transcription} 
              translation={video.translation} 
            />

          </div>
        )}

      </main>
      
      {/* Media query grid styling wrapper */}
      <style>{`
        @media (max-width: 800px) {
          .players-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default VideoDetail;
