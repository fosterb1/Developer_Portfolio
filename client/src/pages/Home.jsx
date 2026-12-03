import React, { useEffect, useState } from 'react';
import Hero from '../components/Hero';
import About from '../components/About';
import Experience from '../components/Experience';
import Contact from '../components/Contact';
import ProjectExplorer from '../components/ProjectExplorer';
import WorkStory from '../components/WorkStory';
import PortfolioGuide from '../components/PortfolioGuide';
import { request } from '../services/api';

const Home = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const data = await request('/api/projects');
        setProjects(Array.isArray(data) ? data.filter((item) => item && item.id != null) : []);
      } catch (err) {
        console.error('Failed to fetch projects:', err);
        setError(err.message || 'Failed to load projects');
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  return (
    <>
      <Hero />
      <WorkStory />
      <About />
      <Experience />
      
      <section id="projects" className="projects-section">
        <div className="container">
          <div className="section-header">
            <p className="section-subtitle">Built to be explored</p>
            <h2 className="section-title">The work behind the ideas</h2>
            <div className="title-underline"></div>
          </div>
          
          {loading ? (
            <div className="text-center">
              <p role="status">Loading projects...</p>
            </div>
          ) : error ? (
            <div className="text-center">
              <p className="text-red-500" role="alert">{error}</p>
            </div>
          ) : (
            <ProjectExplorer projects={projects} />
          )}
        </div>
      </section>

      <Contact />
      <PortfolioGuide />
    </>
  );
};

export default Home;