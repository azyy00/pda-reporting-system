import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './styles/Home.css'; // Updated import path

const Home = () => {
  const [stats, setStats] = useState({
    pendingReports: 0,
    approvedReports: 0,
    totalLocations: 0
  });

  const [recentActivities] = useState([
    {
      id: 1,
      type: 'New Report',
      location: 'San Vicente',
      timestamp: '2 hours ago',
      status: 'pending',
      description: 'Infrastructure development report submitted'
    },
    {
      id: 2,
      type: 'Approved Report',
      location: 'Caramoan',
      timestamp: '5 hours ago',
      status: 'approved',
      description: 'Road maintenance project approved'
    },
    {
      id: 3,
      type: 'Updated Location',
      location: 'Goa',
      timestamp: '1 day ago',
      status: 'updated',
      description: 'Project coordinates updated'
    }
  ]);

  useEffect(() => {
    // In a real app, you would fetch these stats from your backend
    setStats({
      pendingReports: 12,
      approvedReports: 45,
      totalLocations: 25
    });
  }, []);

  return (
    <div className="home-container" role="main">
      {/* Hero Section */}
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-content">
          <h1 id="hero-title" tabIndex="0">Welcome to PDA Reporting System</h1>
          <p tabIndex="0">Efficiently manage and track development projects across Partido District</p>
          <div className="hero-actions">
            <Link to="/report" className="primary-button" aria-label="Create new report">
              <i className="bi bi-plus-circle"></i>
              Get Started
            </Link>
            <Link to="/map" className="secondary-button" aria-label="View project map">
              <i className="bi bi-map"></i>
              View Map
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Cards */}
      <section className="stats-section" aria-labelledby="stats-title">
        <h2 id="stats-title" className="section-title">System Overview</h2>
        <div className="stats-grid" role="group" aria-label="Statistics overview">
          <div className="stat-card" tabIndex="0" aria-label="Pending reports statistics">
            <i className="bi bi-hourglass-split" aria-hidden="true"></i>
            <h3>{stats.pendingReports}</h3>
            <p>Pending Reports</p>
            <div className="stat-trend positive">
              <i className="bi bi-arrow-up"></i>
              <span>12% this week</span>
            </div>
          </div>
          <div className="stat-card" tabIndex="0" aria-label="Approved reports statistics">
            <i className="bi bi-check-circle" aria-hidden="true"></i>
            <h3>{stats.approvedReports}</h3>
            <p>Approved Reports</p>
            <div className="stat-trend positive">
              <i className="bi bi-arrow-up"></i>
              <span>8% this week</span>
            </div>
          </div>
          <div className="stat-card" tabIndex="0" aria-label="Total locations statistics">
            <i className="bi bi-geo-alt" aria-hidden="true"></i>
            <h3>{stats.totalLocations}</h3>
            <p>Tracked Locations</p>
            <div className="stat-trend neutral">
              <i className="bi bi-dash"></i>
              <span>Stable</span>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="quick-actions-section" aria-labelledby="actions-title">
        <h2 id="actions-title" className="section-title">Quick Actions</h2>
        <div className="actions-grid" role="group" aria-label="Quick action buttons">
          <Link to="/report" className="action-card" aria-label="Create new report">
            <div className="action-icon">
              <i className="bi bi-plus-circle" aria-hidden="true"></i>
            </div>
            <span>Create New Report</span>
            <small className="action-description">Submit a new development report</small>
          </Link>
          <Link to="/map" className="action-card" aria-label="View interactive map">
            <div className="action-icon">
              <i className="bi bi-map" aria-hidden="true"></i>
            </div>
            <span>View Map</span>
            <small className="action-description">Explore project locations</small>
          </Link>
          <Link to="/reporting-list" className="action-card" aria-label="View all reports">
            <div className="action-icon">
              <i className="bi bi-list-check" aria-hidden="true"></i>
            </div>
            <span>View Reports</span>
            <small className="action-description">Manage existing reports</small>
          </Link>
        </div>
      </section>

      {/* Recent Activity */}
      <section className="recent-activity-section" aria-labelledby="activity-title">
        <h2 id="activity-title" className="section-title">Recent Activity</h2>
        <div className="activity-list" role="list">
          {recentActivities.map(activity => (
            <div 
              key={activity.id} 
              className={`activity-card ${activity.status}`} 
              role="listitem"
              tabIndex="0"
            >
              <div className="activity-icon" aria-hidden="true">
                {activity.status === 'pending' && <i className="bi bi-hourglass-split"></i>}
                {activity.status === 'approved' && <i className="bi bi-check-circle"></i>}
                {activity.status === 'updated' && <i className="bi bi-arrow-clockwise"></i>}
              </div>
              <div className="activity-details">
                <h4>{activity.type}</h4>
                <p className="location"><i className="bi bi-geo-alt-fill"></i> {activity.location}</p>
                <p className="description">{activity.description}</p>
                <div className="activity-meta">
                  <small className="timestamp"><i className="bi bi-clock"></i> {activity.timestamp}</small>
                  <span className={`status-badge ${activity.status}`}>{activity.status}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section className="about-section" aria-labelledby="about-title">
        <h2 id="about-title" className="section-title">About PDA</h2>
        <div className="about-content">
          <p tabIndex="0">
            The Partido Development Administration (PDA) is dedicated to fostering sustainable development
            and growth across the Partido District. Our reporting system helps track and manage various
            development projects, ensuring efficient resource allocation and timely implementation.
          </p>
          <div className="features" role="group" aria-label="Key features">
            <div className="feature" tabIndex="0">
              <div className="feature-icon">
                <i className="bi bi-graph-up" aria-hidden="true"></i>
              </div>
              <h4>Data-Driven Decisions</h4>
              <p>Make informed decisions based on real-time project data and analytics</p>
            </div>
            <div className="feature" tabIndex="0">
              <div className="feature-icon">
                <i className="bi bi-geo" aria-hidden="true"></i>
              </div>
              <h4>Location Tracking</h4>
              <p>Monitor project locations and progress across the district</p>
            </div>
            <div className="feature" tabIndex="0">
              <div className="feature-icon">
                <i className="bi bi-people" aria-hidden="true"></i>
              </div>
              <h4>Collaborative Platform</h4>
              <p>Work together efficiently with team members and stakeholders</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;