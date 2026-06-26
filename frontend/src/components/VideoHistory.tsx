import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Trash2, Calendar, Link as LinkIcon, FileVideo, RefreshCw } from 'lucide-react';
import { videoService } from '../services/api';

interface VideoHistoryProps {
  videos: any[];
  onDeleteSuccess: (id: number) => void;
  onRefreshClick: () => void;
  isLoading: boolean;
}

const VideoHistory: React.FC<VideoHistoryProps> = ({ 
  videos, 
  onDeleteSuccess, 
  onRefreshClick, 
  isLoading 
}) => {
  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    if (window.confirm("Are you sure you want to delete this dubbing job? This will delete all files on disk.")) {
      try {
        await videoService.deleteVideo(id);
        onDeleteSuccess(id);
      } catch (err) {
        alert("Failed to delete video job.");
      }
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'badge-completed';
      case 'failed': return 'badge-failed';
      case 'pending': return 'badge-pending';
      default: return 'badge-processing';
    }
  };

  const formatVideoName = (video: any) => {
    if (video.source_url) {
      // Shorten the URL for display
      try {
        const urlObj = new URL(video.source_url);
        return urlObj.hostname + urlObj.pathname.substring(0, 15) + '...';
      } catch {
        return video.source_url.substring(0, 30) + '...';
      }
    }
    if (video.original_video) {
      return video.original_video.split('/').pop()?.split('\\').pop() || 'Uploaded Video';
    }
    return 'Video';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="glass-card fade-in" style={{ padding: '2rem' }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        marginBottom: '1.5rem' 
      }}>
        <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          Dubbing History
        </h2>
        <button 
          onClick={onRefreshClick} 
          className="btn btn-secondary" 
          disabled={isLoading}
          style={{ 
            padding: '0.4rem 0.8rem', 
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}
        >
          <RefreshCw size={14} className={isLoading ? 'spin-anim' : ''} />
          Refresh
        </button>
      </div>

      {videos.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '4rem 2rem', 
          color: 'var(--text-secondary)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem'
        }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.01)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)'
          }}>
            <FileVideo size={24} />
          </div>
          <div>
            <p style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' }}>No dubbing jobs yet</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Upload a local video file or enter an external URL above to begin.
            </p>
          </div>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>Source / Video Name</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>Target Lang</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>Status</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>Progress</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>Created</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {videos.map((video) => (
                <tr 
                  key={video.id} 
                  style={{ 
                    borderBottom: '1px solid var(--border-color)', 
                    fontSize: '0.9rem',
                    transition: 'background var(--transition-fast)'
                  }}
                  className="table-row-hover"
                >
                  <td style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {video.source_url ? (
                      <span title="Imported from URL" style={{ display: 'inline-flex' }}>
                        <LinkIcon size={16} color="var(--color-primary)" />
                      </span>
                    ) : (
                      <span title="Uploaded file" style={{ display: 'inline-flex' }}>
                        <FileVideo size={16} color="var(--text-secondary)" />
                      </span>
                    )}
                    <div>
                      <Link 
                        to={`/video/${video.id}`} 
                        style={{ 
                          fontWeight: 600, 
                          color: 'var(--text-primary)', 
                          textDecoration: 'none',
                        }}
                        className="hover-underline"
                      >
                        {formatVideoName(video)}
                      </Link>
                      {video.source_url && (
                        <p style={{ 
                          fontSize: '0.75rem', 
                          color: 'var(--text-muted)', 
                          wordBreak: 'break-all',
                          marginTop: '0.2rem',
                          maxWidth: '250px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {video.source_url}
                        </p>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                    {video.language}
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span className={`badge ${getStatusBadgeClass(video.status)}`}>
                      {video.status.charAt(0).toUpperCase() + video.status.slice(1)}
                    </span>
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '120px' }}>
                      <div style={{ 
                        flex: 1, 
                        height: '6px', 
                        background: 'rgba(255,255,255,0.05)', 
                        borderRadius: 'var(--border-radius-full)',
                        overflow: 'hidden'
                      }}>
                        <div style={{ 
                          width: `${video.progress}%`, 
                          height: '100%', 
                          background: video.status === 'failed' 
                            ? 'var(--color-error)' 
                            : video.status === 'completed'
                              ? 'var(--color-success)'
                              : 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))',
                          borderRadius: 'var(--border-radius-full)',
                          transition: 'width 0.4s ease'
                        }} />
                      </div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                        {video.progress}%
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-muted)', display: 'table-cell' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                      <Calendar size={12} />
                      {formatDate(video.created_at)}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                      <Link 
                        to={`/video/${video.id}`} 
                        className="btn btn-secondary" 
                        style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                      >
                        <Play size={12} style={{ fill: 'currentColor' }} />
                        Open
                      </Link>
                      <button 
                        onClick={(e) => handleDelete(video.id, e)} 
                        className="btn btn-danger" 
                        style={{ padding: '0.35rem 0.5rem' }}
                        title="Delete Job"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <style>{`
        .table-row-hover:hover {
          background: rgba(255, 255, 255, 0.015);
        }
        .hover-underline:hover {
          text-decoration: underline;
          color: var(--color-primary) !important;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .spin-anim {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default VideoHistory;
