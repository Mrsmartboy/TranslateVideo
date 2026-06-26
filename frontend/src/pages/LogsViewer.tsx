import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import { Terminal, Shield, ExternalLink, Activity, Info } from 'lucide-react';

const LogsViewer: React.FC = () => {
  const [activeLog, setActiveLog] = useState<'gemma4' | 'ocr'>('gemma4');

  const logSources = {
    gemma4: {
      title: "Gemma4 Server Logs",
      url: "https://llm.codegnan.ai/logs?password=CGtest",
      description: "Real-time vLLM model service logs running the gemma4 model. Tracks token generation throughput, active GPU contexts, and chat completion requests.",
      metricsUrl: "https://llm.codegnan.ai/metrics"
    },
    ocr: {
      title: "OCR GLM Server Logs",
      url: "https://ocr.skillifire.com/logs?password=cgadmin2026",
      description: "Real-time OCR GLM engine logs. Tracks optical character recognition requests, document parsing tasks, and layout extraction speeds.",
      metricsUrl: "https://ocr.skillifire.com/metrics"
    }
  };

  const activeSource = logSources[activeLog];

  return (
    <div className="app-container">
      <div className="glow-bg-mesh" />
      <Navbar userName="Administrator" />

      <main className="main-content fade-in" style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ marginBottom: '2rem' }}>
          <h1 className="gradient-text glow-text" style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
            System Monitoring & AI Logs
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Monitor real-time server activity, active inference requests, and model metrics.
          </p>
        </div>

        {/* Tab Selection */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <button
            onClick={() => setActiveLog('gemma4')}
            style={{
              padding: '1.25rem',
              textAlign: 'left',
              cursor: 'pointer',
              background: activeLog === 'gemma4' ? 'rgba(99, 102, 241, 0.1)' : 'var(--bg-card)',
              borderColor: activeLog === 'gemma4' ? 'var(--color-primary)' : 'var(--border-color)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderRadius: 'var(--border-radius-lg)',
              transition: 'all var(--transition-normal)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}
          >
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: 'rgba(99, 102, 241, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-primary)'
            }}>
              <Terminal size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', fontWeight: 600 }}>Gemma4 Model Logs</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>llm.codegnan.ai</p>
            </div>
          </button>

          <button
            onClick={() => setActiveLog('ocr')}
            style={{
              padding: '1.25rem',
              textAlign: 'left',
              cursor: 'pointer',
              background: activeLog === 'ocr' ? 'rgba(236, 72, 153, 0.1)' : 'var(--bg-card)',
              borderColor: activeLog === 'ocr' ? 'var(--color-secondary)' : 'var(--border-color)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderRadius: 'var(--border-radius-lg)',
              transition: 'all var(--transition-normal)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}
          >
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: 'rgba(236, 72, 153, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-secondary)'
            }}>
              <Terminal size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', fontWeight: 600 }}>OCR GLM Model Logs</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>ocr.skillifire.com</p>
            </div>
          </button>
        </div>

        {/* Dashboard Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '2rem', alignItems: 'start' }}>
          
          {/* Main Log Embed Panel */}
          <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', height: '620px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} color="var(--color-primary)" className="pulse-glow" />
                <h2 style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{activeSource.title}</h2>
              </div>
              <a 
                href={activeSource.url} 
                target="_blank" 
                rel="noreferrer" 
                className="btn btn-secondary" 
                style={{ 
                  padding: '0.35rem 0.75rem', 
                  fontSize: '0.8rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem' 
                }}
              >
                Open full screen
                <ExternalLink size={12} />
              </a>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {activeSource.description}
            </p>

            {/* Embedded Iframe */}
            <div style={{ 
              flex: 1, 
              background: '#040711', 
              borderRadius: 'var(--border-radius-md)', 
              overflow: 'hidden',
              border: '1px solid rgba(255,255,255,0.05)',
              position: 'relative'
            }}>
              <iframe
                src={activeSource.url}
                title={activeSource.title}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  background: '#040711',
                }}
                sandbox="allow-scripts allow-same-origin allow-forms"
              />
            </div>
          </div>

          {/* Info & Metrics Help Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Security Notice */}
            <div className="glass-card" style={{ padding: '1.5rem', borderLeft: '4px solid var(--color-primary)' }}>
              <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-primary)' }}>
                <Shield size={14} color="var(--color-primary)" />
                Credential Info
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem', lineHeight: 1.4 }}>
                The server logs are protected. Authentication is handled automatically in the embedded frame.
              </p>
              <div style={{ 
                background: 'rgba(255,255,255,0.02)', 
                padding: '0.5rem', 
                borderRadius: '6px', 
                marginTop: '0.75rem',
                fontSize: '0.75rem',
                fontFamily: 'monospace',
                border: '1px solid var(--border-color)',
                wordBreak: 'break-all'
              }}>
                {activeLog === 'gemma4' ? 'Password: CGtest' : 'Password: cgadmin2026'}
              </div>
            </div>

            {/* Core Metrics Reference Card */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-primary)' }}>
                <Info size={14} />
                Metric Guide
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.4rem', marginBottom: '0.75rem', lineHeight: 1.3 }}>
                When monitoring the server output, watch for:
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.8rem' }}>
                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>Running: X reqs</span>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.15rem' }}>Active parallel execution contexts inside vLLM engine.</p>
                </div>
                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>Waiting: Y reqs</span>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.15rem' }}>Queued requests waiting for GPU scheduling.</p>
                </div>
                <div style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>KV Cache: %</span>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.15rem' }}>GPU cache allocation. High values trigger queuing.</p>
                </div>
                <div>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>Throughput: T tok/s</span>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.15rem' }}>Speed of text generation output from the server.</p>
                </div>
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
};

export default LogsViewer;
