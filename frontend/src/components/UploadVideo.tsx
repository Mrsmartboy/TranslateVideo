import React, { useState, useRef } from 'react';
import { Upload, Link as LinkIcon, AlertCircle, FileVideo, CheckCircle2 } from 'lucide-react';
import { videoService } from '../services/api';

interface UploadVideoProps {
  onUploadSuccess: (video: any) => void;
}

const UploadVideo: React.FC<UploadVideoProps> = ({ onUploadSuccess }) => {
  const [activeTab, setActiveTab] = useState<'file' | 'url'>('file');
  const [language, setLanguage] = useState<string>('Telugu');
  const [voiceGender, setVoiceGender] = useState<'male' | 'female'>('male');
  const [speed, setSpeed] = useState<'slow' | 'medium' | 'fast'>('medium');
  const [pitch, setPitch] = useState<'low' | 'medium' | 'high'>('medium');
  const [keepBg, setKeepBg] = useState<boolean>(true);
  const [urlInput, setUrlInput] = useState<string>('');
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('video/')) {
        setSelectedFile(file);
        setError(null);
      } else {
        setError("Only video files (MP4, MKV, etc.) are supported.");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    try {
      const configLanguage = `${language}|${voiceGender}|${speed}|${pitch}|${keepBg}`;
      if (activeTab === 'file') {
        if (!selectedFile) {
          throw new Error("Please select a video file first.");
        }
        const video = await videoService.upload(selectedFile, configLanguage);
        setSuccess(`Successfully uploaded "${selectedFile.name}". Starting processing pipeline...`);
        setSelectedFile(null);
        onUploadSuccess(video);
      } else {
        if (!urlInput.trim()) {
          throw new Error("Please enter a video URL.");
        }
        const video = await videoService.importUrl(urlInput.trim(), configLanguage);
        setSuccess(`Video URL submitted successfully! Fetching and processing video...`);
        setUrlInput('');
        onUploadSuccess(video);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || err.message || "Failed to submit request.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="glass-card fade-in" style={{ padding: '2rem', marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        Create Dubbing Job
      </h2>

      {/* Tabs Header */}
      <div className="tabs-header">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'file' ? 'active' : ''}`}
          onClick={() => { setActiveTab('file'); setError(null); setSuccess(null); }}
        >
          <Upload size={14} style={{ marginRight: '0.4rem', verticalAlign: 'middle' }} />
          Local File Upload
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'url' ? 'active' : ''}`}
          onClick={() => { setActiveTab('url'); setError(null); setSuccess(null); }}
        >
          <LinkIcon size={14} style={{ marginRight: '0.4rem', verticalAlign: 'middle' }} />
          Import from URL
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Tab 1: File Upload */}
        {activeTab === 'file' && (
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragActive ? 'var(--color-primary)' : 'rgba(255,255,255,0.08)'}`,
              borderRadius: 'var(--border-radius-md)',
              padding: '3rem 2rem',
              textAlign: 'center',
              cursor: 'pointer',
              background: dragActive ? 'rgba(99, 102, 241, 0.03)' : 'rgba(255,255,255,0.01)',
              transition: 'all var(--transition-normal)',
              marginBottom: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem'
            }}
            onClick={handleBrowseClick}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="video/*"
              style={{ display: 'none' }}
            />
            {selectedFile ? (
              <>
                <FileVideo size={48} color="var(--color-primary)" className="pulse-glow" />
                <div>
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedFile.name}</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Click to change file
                  </p>
                </div>
              </>
            ) : (
              <>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)'
                }}>
                  <Upload size={28} />
                </div>
                <div>
                  <p style={{ fontWeight: 500, fontSize: '0.95rem' }}>
                    Drag & Drop your video file here, or <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Browse</span>
                  </p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Supports MP4, MOV, MKV, AVI, etc.
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: URL Import */}
        {activeTab === 'url' && (
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label">Video URL</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type="text"
                className="input-field"
                placeholder="Enter YouTube, Instagram, Facebook or other video links..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                disabled={isLoading}
                style={{ paddingRight: '2.5rem' }}
              />
              <LinkIcon size={16} color="var(--text-muted)" style={{ position: 'absolute', right: '1rem' }} />
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
              Compatible with YouTube videos, Instagram Reels, Facebook videos, etc.
            </p>
          </div>
        )}

        {/* Target Language Dropdown (Currently fixed to Telugu as per doc requirements, but styled beautifully) */}
        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
          <label className="form-label">Target Language</label>
          <select
            className="input-field"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={isLoading}
            style={{ appearance: 'none', background: 'rgba(255, 255, 255, 0.03)' }}
          >
            <option value="Telugu">Telugu (తెలుగు)</option>
            {/* Future Enhancements mock options as disabled */}
            <option value="Hindi" disabled>Hindi (हिन्दी) - Coming Soon</option>
            <option value="Tamil" disabled>Tamil (தமிழ்) - Coming Soon</option>
            <option value="Kannada" disabled>Kannada (ಕನ್ನಡ) - Coming Soon</option>
          </select>
        </div>

        {/* Voice Customization controls (Emotions/Feelings customization) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
          <div className="form-group">
            <label className="form-label">Voice Tone</label>
            <select
              className="input-field"
              value={voiceGender}
              onChange={(e) => setVoiceGender(e.target.value as 'male' | 'female')}
              disabled={isLoading}
              style={{ appearance: 'none', background: 'rgba(255, 255, 255, 0.03)', width: '100%' }}
            >
              <option value="male">Male (Mohan)</option>
              <option value="female">Female (Shruti)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Speech Speed</label>
            <select
              className="input-field"
              value={speed}
              onChange={(e) => setSpeed(e.target.value as 'slow' | 'medium' | 'fast')}
              disabled={isLoading}
              style={{ appearance: 'none', background: 'rgba(255, 255, 255, 0.03)', width: '100%' }}
            >
              <option value="slow">Slow (-15%)</option>
              <option value="medium">Normal (0%)</option>
              <option value="fast">Fast (+15%)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Voice Pitch</label>
            <select
              className="input-field"
              value={pitch}
              onChange={(e) => setPitch(e.target.value as 'low' | 'medium' | 'high')}
              disabled={isLoading}
              style={{ appearance: 'none', background: 'rgba(255, 255, 255, 0.03)', width: '100%' }}
            >
              <option value="low">Low (-5Hz)</option>
              <option value="medium">Normal (0Hz)</option>
              <option value="high">High (+5Hz)</option>
            </select>
          </div>
        </div>

        {/* Background Audio Checkbox */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '2rem',
          padding: '0.75rem 1rem',
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          borderRadius: 'var(--border-radius-md)',
          cursor: 'pointer'
        }} onClick={() => !isLoading && setKeepBg(!keepBg)}>
          <input
            type="checkbox"
            checked={keepBg}
            onChange={() => {}} // handled by parent div click
            disabled={isLoading}
            style={{
              width: '16px',
              height: '16px',
              accentColor: 'var(--color-primary)',
              cursor: 'pointer'
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', textAlign: 'left' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>
              Keep Original Background Audio & Effects
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Filters out original vocals while preserving music and sounds.
            </span>
          </div>
        </div>

        {/* Notification blocks */}
        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.15)',
            borderRadius: 'var(--border-radius-md)',
            padding: '0.75rem 1rem',
            color: 'var(--color-error)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
            marginBottom: '1.5rem'
          }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.15)',
            borderRadius: 'var(--border-radius-md)',
            padding: '0.75rem 1rem',
            color: 'var(--color-success)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
            marginBottom: '1.5rem'
          }}>
            <CheckCircle2 size={16} />
            <span>{success}</span>
          </div>
        )}

        {/* Submit Action */}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isLoading || (activeTab === 'file' && !selectedFile) || (activeTab === 'url' && !urlInput.trim())}
          style={{ width: '100%' }}
        >
          {isLoading ? (
            <>
              <div className="spinner" style={{
                width: '18px',
                height: '18px',
                border: '2px solid rgba(255,255,255,0.3)',
                borderTopColor: '#fff',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                marginRight: '0.5rem',
                display: 'inline-block'
              }} />
              Uploading & Initializing Job...
            </>
          ) : (
            `Start Dubbing to ${language}`
          )}
        </button>
      </form>

      {/* Inline styles for spinner rotation */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default UploadVideo;
