import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './styles/Home.css';

const Home = () => {
  const [stats, setStats] = useState({
    pendingReports: 0,
    approvedReports: 0,
    totalLocations: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);

  // Add this helper function for relative time formatting
  const getRelativeTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInSeconds < 60) {
      return 'just now';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else if (diffInDays < 30) {
      return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch reports data
        const reportsResponse = await fetch('http://localhost:5000/api/reports');
        const reportsData = await reportsResponse.json();
        
        // Fetch approved reports
        const approvedResponse = await fetch('http://localhost:5000/api/approved-reports');
        const approvedData = await approvedResponse.json();
        
        // Fetch locations
        const locationsResponse = await fetch('http://localhost:5000/api/locations');
        const locationsData = await locationsResponse.json();

        // Update stats
        setStats({
          pendingReports: reportsData.filter(r => r.status === 'pending').length,
          approvedReports: approvedData.length,
          totalLocations: locationsData.length
        });

        // Create recent activities from the latest data
        const activities = [
          ...reportsData.map(report => ({
            id: report.id,
            type: 'New Report',
            location: report.address,
            timestamp: getRelativeTime(report.date), // Use the new helper function
            status: report.status,
            description: report.service_description
          })),
          ...approvedData.slice(0, 3).map(report => ({
            id: report.id,
            type: 'Approved Report',
            location: report.address,
            timestamp: getRelativeTime(report.date), // Use the new helper function
            status: 'approved',
            description: report.service_description
          }))
        ]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

        setRecentActivities(activities);
        setError(null);
      } catch (err) {
        setError('Failed to fetch data. Please try again later.');
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // Set up polling interval for real-time updates
    const interval = setInterval(fetchData, 30000); // Poll every 30 seconds

    return () => clearInterval(interval);
  }, []);

  if (error) {
    return (
      <div className="error-container" role="alert">
        <i className="bi bi-exclamation-triangle"></i>
        <p>{error}</p>
        <button onClick={() => window.location.reload()} className="retry-button">
          Retry
        </button>
      </div>
    );
  }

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
          <div className={`stat-card ${loading ? 'loading' : ''}`} tabIndex="0" aria-label="Pending reports statistics">
            <i className="bi bi-hourglass-split" aria-hidden="true"></i>
            <h3>{loading ? '...' : stats.pendingReports}</h3>
            <p>Pending Reports</p>
            <div className="stat-trend">
              <i className="bi bi-clock"></i>
              <span>Real-time data</span>
            </div>
          </div>
          <div className={`stat-card ${loading ? 'loading' : ''}`} tabIndex="0" aria-label="Approved reports statistics">
            <i className="bi bi-check-circle" aria-hidden="true"></i>
            <h3>{loading ? '...' : stats.approvedReports}</h3>
            <p>Approved Reports</p>
            <div className="stat-trend positive">
              <i className="bi bi-arrow-up"></i>
              <span>Updated live</span>
            </div>
          </div>
          <div className={`stat-card ${loading ? 'loading' : ''}`} tabIndex="0" aria-label="Total locations statistics">
            <i className="bi bi-geo-alt" aria-hidden="true"></i>
            <h3>{loading ? '...' : stats.totalLocations}</h3>
            <p>Tracked Locations</p>
            <div className="stat-trend">
              <i className="bi bi-broadcast"></i>
              <span>Live tracking</span>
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
          {loading ? (
            <div className="loading-activities">
              <div className="loading-spinner">
                <i className="bi bi-arrow-repeat"></i>
              </div>
              <p>Loading recent activities...</p>
            </div>
          ) : recentActivities.length === 0 ? (
            <div className="no-activities">
              <i className="bi bi-inbox"></i>
              <p>No recent activities</p>
            </div>
          ) : (
            recentActivities.map(activity => (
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
            ))
          )}
        </div>
      </section>

      {/* Enhanced About Section */}
      <section className="about-section" aria-labelledby="about-title">
        <h2 id="about-title" className="section-title">About PDA Reporting System</h2>
        <div className="about-content">
          <div className="about-grid">
            <div className="about-text">
              <p className="lead-text" tabIndex="0">
                Streamlining service delivery through intelligent routing and real-time tracking
              </p>
              <p tabIndex="0">
                Our advanced reporting system implements Dijkstra's algorithm for optimal route planning,
                ensuring efficient service delivery across the Partido District. With real-time tracking
                and smart dispatch, we minimize response times and maximize resource utilization.
              </p>
              <div className="key-metrics">
                <div className="metric">
                  <i className="bi bi-lightning-charge"></i>
                  <span>Average Response Time</span>
                  <strong>30 mins</strong>
                </div>
                <div className="metric">
                  <i className="bi bi-graph-up-arrow"></i>
                  <span>Service Efficiency</span>
                  <strong>95%</strong>
                </div>
                <div className="metric">
                  <i className="bi bi-geo-alt"></i>
                  <span>Coverage Area</span>
                  <strong>100%</strong>
                </div>
              </div>
            </div>
            <div className="about-image">
              <img 
                src="/images/route-optimization.svg" 
                alt="Route optimization visualization"
                className="feature-image" 
              />
            </div>
          </div>
        </div>
      </section>
      
    </div>
  );
};

export default Home;