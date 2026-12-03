import React from "react";
import { Link } from "react-router-dom";
import { API_BASE } from "../services/api";
import { projectTeaser } from "./projectTeaser";

const ProjectCard = ({ project }) => {
  const { id, title, repoUrl, liveUrl } = project;
  // CMS records created before tech-stack or image fields existed can be incomplete.
  const techStack = Array.isArray(project.techStack) ? project.techStack : [];
  const images = Array.isArray(project.images) ? project.images : [];
  const firstImage = images.find((image) => typeof image === "string" && image.trim());
  const imageUrl = firstImage
    ? /^(https?:)?\/\//i.test(firstImage) || firstImage.startsWith("/assets/") || firstImage.startsWith("/kasa/")
      ? firstImage
      : `${API_BASE}${firstImage.startsWith("/") ? "" : "/"}${firstImage}`
    : "/assets/project1.png";

  return (
    <article className="project-card">
      <div className="project-image">
        <img
          src={imageUrl}
          alt={title ? `Preview of ${title}` : "Project preview"}
          loading="lazy"
          decoding="async"
          onError={(event) => {
            if (!event.currentTarget.src.endsWith("/assets/project1.png")) {
              event.currentTarget.src = "/assets/project1.png";
            }
          }}
        />
        <div className="project-overlay">
          <div className="tech-stack">
            {techStack.slice(0, 3).map((tech, index) => (
              <span key={index} className="tech-tag">{tech}</span>
            ))}
            {techStack.length > 3 && (
              <span className="tech-tag">+{techStack.length - 3}</span>
            )}
          </div>
        </div>
      </div>
      <div className="project-content">
        <h3>{title}</h3>
        <p className="project-card-teaser">{projectTeaser(project)}</p>
        <div className="project-links">
          <Link to={`/project/${id}`} className="project-link">
            <i className="fas fa-info-circle" aria-hidden="true"></i> Details
          </Link>
          {repoUrl && (
            <a href={repoUrl} target="_blank" rel="noopener noreferrer" className="project-link">
              <i className="fab fa-github" aria-hidden="true"></i> Code
            </a>
          )}
          {liveUrl && (
            <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="project-link live-demo">
              <i className="fas fa-external-link-alt" aria-hidden="true"></i> Live Demo
            </a>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProjectCard;
