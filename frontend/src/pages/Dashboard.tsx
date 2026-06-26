import React, { useEffect, useState, useRef } from 'react';
import Navbar from '../components/Navbar';
import UploadVideo from '../components/UploadVideo';
import VideoHistory from '../components/VideoHistory';
import { videoService } from '../services/api';

const Dashboard: React.FC = () => {
  const [videos, setVideos] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const pollingInterval = useRef<any>(null);

  const fetchVideos = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const data = await videoService.getHistory();
      setVideos(data);
    } catch (err) {
      console.error("Failed to fetch video history:", err);
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchVideos();

    pollingInterval.current = setInterval(() => {
      const hasActiveJobs = videos.some(
        (v) => v.status === 'pending' || v.status === 'processing' || v.status === 'downloading'
      );
      if (hasActiveJobs) {
        fetchVideos(true);
      }
    }, 5000);

    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
      }
    };
  }, [videos]); // Refresh polling reference if videos list changes

  const handleUploadSuccess = (newVideo: any) => {
    setVideos((prev) => [newVideo, ...prev]);
  };

  const handleDeleteSuccess = (id: number) => {
    setVideos((prev) => prev.filter((v) => v.id !== id));
  };

  return (
    <div className="app-container">
      <div className="glow-bg-mesh" />
      <Navbar userName="Content Creator" />
      
      <main className="main-content" style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ marginBottom: '2.5rem' }}>
          <h1 className="gradient-text glow-text" style={{ fontSize: '2.25rem', marginBottom: '0.5rem' }}>
            Video Dubbing Dashboard
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Translate and dub English videos into Telugu with cloned voices and synchronized tracks.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
          {/* Create Dubbing Job Form */}
          <UploadVideo onUploadSuccess={handleUploadSuccess} />

          {/* Past/Current Dubbing Jobs list */}
          <VideoHistory 
            videos={videos} 
            onDeleteSuccess={handleDeleteSuccess} 
            onRefreshClick={() => fetchVideos(false)}
            isLoading={isLoading}
          />
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
