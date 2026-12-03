import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { request, API_BASE } from '../services/api';

const Project = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchProject = async () => {
      setLoading(true);
      setError(null);
      setProject(null);
      setActiveImage(0);
      try {
        const data = await request(`/api/projects/${encodeURIComponent(id)}`);
        if (active) setProject(data);
      } catch {
        if (active) setError('Failed to load project details');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProject();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '120px', minHeight: '60vh', textAlign: 'center' }}>
        <h2>Loading...</h2>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="container" style={{ paddingTop: '120px', minHeight: '60vh', textAlign: 'center' }}>
        <h2>Project not found</h2>
        <Link to="/#projects" className="btn btn-primary mt-2">Back to Projects</Link>
      </div>
    );
  }

  const techStack = Array.isArray(project.techStack) ? project.techStack : [];
  const images = Array.isArray(project.images)
    ? project.images.filter((image) => typeof image === 'string' && image.trim())
    : [];
  const getImageUrl = (path) => {
    if (!path) return '';
    if (/^(https?:)?\/\//i.test(path) || path.startsWith('/assets/') || path.startsWith('/kasa/')) return path;
    return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  return (
    <div className="container" style={{ paddingTop: '120px', paddingBottom: '80px' }}>
      <Link to="/#projects" className="btn btn-secondary mb-2">
        <i className="fas fa-arrow-left"></i> Back to Projects
      </Link>

      <div className="project-detail-header">
        <h1 className="section-title" style={{ textAlign: 'left', marginBottom: '0.5rem' }}>{project.title}</h1>
        <div className="tech-stack" style={{ justifyContent: 'flex-start', marginBottom: '2rem' }}>
          {techStack.map((tech, index) => (
            <span key={index} className="tech-tag">{tech}</span>
          ))}
        </div>
      </div>

      <div className="project-detail-content" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '3rem' }}>
        <div className="project-gallery">
          {images.length > 0 ? (
            <>
              <div className="main-image" style={{ marginBottom: '1rem', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
                <img 
                  src={getImageUrl(images[activeImage] || images[0])} 
                  alt={project.title} 
                  style={{ width: '100%', height: 'auto', display: 'block' }} 
                />
              </div>
              <div className="thumbnail-list" style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px' }}>
                {images.map((img, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    aria-label={`Show project image ${idx + 1} of ${images.length}`}
                    aria-pressed={activeImage === idx}
                    style={{
                      width: '80px',
                      minWidth: '80px',
                      height: '60px',
                      padding: 0,
                      background: 'transparent',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      border: activeImage === idx ? '2px solid var(--primary-color)' : '2px solid transparent',
                      opacity: activeImage === idx ? 1 : 0.7
                    }}
                  >
                    <img 
                      src={getImageUrl(img)} 
                      alt={`${project.title || 'Project'} preview ${idx + 1}`} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="no-image" style={{ padding: '2rem', borderRadius: '12px', textAlign: 'center' }}>
              No images available
            </div>
          )}
        </div>

        <div className="project-info">
          <div className="project-actions" style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
                <i className="fab fa-github"></i> View Code
              </a>
            )}
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
                <i className="fas fa-external-link-alt"></i> Live Demo
              </a>
            )}
          </div>

          <div className="project-description" style={{ color: 'inherit' }}>
            <h3 style={{ marginBottom: '1rem' }}>Overview</h3>
            <p style={{ fontSize: '1.1rem', marginBottom: '2rem' }}>{project.shortDescription || 'Project overview coming soon.'}</p>
            
            <h3 style={{ marginBottom: '1rem' }}>Detailed Description</h3>
            <div className="markdown-body" style={{ lineHeight: '1.8' }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {typeof project.fullDescription === 'string' ? project.fullDescription : ''}
              </ReactMarkdown>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Project;