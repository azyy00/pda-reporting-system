import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import './styles/Home.css';
import { apiUrl } from '../utils/api.js';

const STATUS_CHART_COLORS = ['#f59e0b', '#2563eb', '#0f766e', '#16a34a'];

const formatServiceName = (value) => {
  const normalized = String(value || 'Unspecified Service')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();

  if (!normalized) {
    return 'Unspecified Service';
  }

  return normalized
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
};

const getMonthKey = (value) => {
  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}`;
};

const getRecentMonthLabels = () => {
  const currentDate = new Date();

  return Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - (5 - index), 1);

    return {
      key: `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`,
      label: monthDate.toLocaleDateString(undefined, { month: 'short' })
    };
  });
};

const getRecentDayLabels = () => {
  const currentDate = new Date();

  return Array.from({ length: 7 }, (_, index) => {
    const dayDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      currentDate.getDate() - (6 - index)
    );

    return {
      key: dayDate.toISOString().split('T')[0],
      label: dayDate.toLocaleDateString(undefined, { weekday: 'short' })
    };
  });
};

const DashboardChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="dashboard-chart-tooltip">
      {label && <div className="tooltip-label">{label}</div>}
      {payload.map((item) => (
        <div key={item.dataKey || item.name} className="tooltip-item">
          <span className="tooltip-dot" style={{ backgroundColor: item.color }}></span>
          <span>{item.name}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
};

const Home = () => {
  const [dashboardData, setDashboardData] = useState({
    reports: [],
    approvedReports: [],
    locations: []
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

  const analytics = useMemo(() => {
    const reports = dashboardData.reports || [];
    const approvedReports = dashboardData.approvedReports || [];
    const locations = dashboardData.locations || [];
    const monthSeries = getRecentMonthLabels().map((month) => ({
      ...month,
      filed: 0,
      approved: 0
    }));
    const daySeries = getRecentDayLabels().map((day) => ({
      ...day,
      filed: 0,
      approved: 0
    }));
    const monthIndex = new Map(monthSeries.map((month, index) => [month.key, index]));
    const dayIndex = new Map(daySeries.map((day, index) => [day.key, index]));

    reports.forEach((report) => {
      const reportMonthKey = getMonthKey(report.date);
      const targetIndex = monthIndex.get(reportMonthKey);
      const reportDayKey = String(report.date || '').split('T')[0];
      const dayTargetIndex = dayIndex.get(reportDayKey);

      if (targetIndex !== undefined) {
        monthSeries[targetIndex].filed += 1;
      }

      if (dayTargetIndex !== undefined) {
        daySeries[dayTargetIndex].filed += 1;
      }
    });

    approvedReports.forEach((report) => {
      const approvedMonthKey = getMonthKey(report.accomplish_date || report.date);
      const targetIndex = monthIndex.get(approvedMonthKey);
      const approvedDayKey = String(report.accomplish_date || report.date || '').split('T')[0];
      const dayTargetIndex = dayIndex.get(approvedDayKey);

      if (targetIndex !== undefined) {
        monthSeries[targetIndex].approved += 1;
      }

      if (dayTargetIndex !== undefined) {
        daySeries[dayTargetIndex].approved += 1;
      }
    });

    const allReports = [
      ...reports,
      ...approvedReports.map((report) => ({ ...report, status: 'approved' }))
    ];

    const serviceCounts = allReports.reduce((accumulator, report) => {
      const serviceKey = formatServiceName(report['nature of service']);
      accumulator[serviceKey] = (accumulator[serviceKey] || 0) + 1;
      return accumulator;
    }, {});

    const serviceDistribution = Object.entries(serviceCounts)
      .sort((left, right) => right[1] - left[1])
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));

    const hotspotCounts = allReports.reduce((accumulator, report) => {
      const hotspotKey = String(report.address || 'Unspecified area').trim() || 'Unspecified area';
      accumulator[hotspotKey] = (accumulator[hotspotKey] || 0) + 1;
      return accumulator;
    }, {});

    const locationHotspots = Object.entries(hotspotCounts)
      .sort((left, right) => right[1] - left[1])
      .slice(0, 5)
      .map(([name, value]) => ({
        name: name.length > 20 ? `${name.slice(0, 17)}...` : name,
        fullName: name,
        value
      }));

    const pendingCount = reports.filter((report) => !report.status || report.status === 'pending').length;
    const inProgressCount = reports.filter((report) => report.status === 'working' || report.status === 'in-progress').length;
    const readyForApprovalCount = reports.filter((report) => report.status === 'completed').length;
    const approvedCount = approvedReports.length;
    const totalRequests = allReports.length;

    const statusDistribution = [
      { name: 'Pending', value: pendingCount, color: STATUS_CHART_COLORS[0] },
      { name: 'In Progress', value: inProgressCount, color: STATUS_CHART_COLORS[1] },
      { name: 'Ready for Approval', value: readyForApprovalCount, color: STATUS_CHART_COLORS[2] },
      { name: 'Approved', value: approvedCount, color: STATUS_CHART_COLORS[3] }
    ].filter((item) => item.value > 0);

    const monthlyTrend = monthSeries.map(({ key, ...month }) => month);
    const busiestMonth = monthlyTrend.reduce(
      (currentBest, month) => {
        const monthTotal = month.filed + month.approved;
        const bestTotal = currentBest.filed + currentBest.approved;
        return monthTotal > bestTotal ? month : currentBest;
      },
      monthlyTrend[0] || { label: 'N/A', filed: 0, approved: 0 }
    );

    return {
      monthlyTrend,
      dailyDispatch: daySeries,
      serviceDistribution,
      locationHotspots,
      statusDistribution,
      approvalRate: totalRequests ? Math.round((approvedCount / totalRequests) * 100) : 0,
      activeFieldLoad: pendingCount + inProgressCount + readyForApprovalCount,
      mappedLocations: locations.length,
      mostRequestedService: serviceDistribution[0]?.name || 'No activity yet',
      busiestMonthLabel: busiestMonth.label || 'N/A',
      hasRequests: totalRequests > 0
    };
  }, [dashboardData]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [reportsResponse, approvedResponse, locationsResponse] = await Promise.all([
          fetch(apiUrl('/api/reports')),
          fetch(apiUrl('/api/approved-reports')),
          fetch(apiUrl('/api/locations'))
        ]);

        if (!reportsResponse.ok || !approvedResponse.ok || !locationsResponse.ok) {
          throw new Error('Failed to fetch dashboard data');
        }

        const [reportsData, approvedData, locationsData] = await Promise.all([
          reportsResponse.json(),
          approvedResponse.json(),
          locationsResponse.json()
        ]);

        setDashboardData({
          reports: reportsData,
          approvedReports: approvedData,
          locations: locationsData
        });

        // Create recent activities from the latest data
        const activities = [
          ...reportsData.map(report => ({
            id: report.id,
            type: 'New Report',
            location: report.address,
            timestamp: getRelativeTime(report.date),
            status: report.status || 'pending',
            description: report.service_description || 'No description provided.',
            sortDate: report.date
          })),
          ...approvedData.slice(0, 3).map(report => ({
            id: `approved-${report.id}`,
            type: 'Approved Report',
            location: report.address,
            timestamp: getRelativeTime(report.accomplish_date || report.date),
            status: 'approved',
            description: report.service_description || 'Approved maintenance request.',
            sortDate: report.accomplish_date || report.date
          }))
        ]
        .sort((a, b) => new Date(b.sortDate) - new Date(a.sortDate))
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
      <div className="admin-page-shell home-page">
        <div className="admin-page-content">
          <div className="home-container">
            <div className="error-container" role="alert">
              <i className="bi bi-exclamation-triangle"></i>
              <p>{error}</p>
              <button onClick={() => window.location.reload()} className="retry-button">
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page-shell home-page">
      <div className="admin-page-content">
    <div className="home-container" role="main">
      {/* Hero Section */}
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-content">
          <span className="hero-eyebrow" tabIndex="0">Professional dispatch dashboard</span>
          <h2 id="hero-title" tabIndex="0">Welcome to PDA Reporting System</h2>
          <p tabIndex="0">Monitor reports, approvals, routing activity, and field workload from one professional admin workspace.</p>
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

      <section className="analytics-section" aria-labelledby="analytics-title">
        <div className="analytics-section-header">
          <div className="analytics-copy">
            <span className="analytics-kicker">Welcome to PDA</span>
            <h2 id="analytics-title" className="section-title analytics-title">Operational analytics at a glance</h2>
            <p>Review report trends, service demand, and active workload right below your main welcome dashboard.</p>
          </div>
          <div className="analytics-header-panel">
            <div className="analytics-summary-strip" aria-label="Analytics summary">
              <div className="analytics-summary-pill">
                <span>Approval rate</span>
                <strong>{loading ? '...' : `${analytics.approvalRate}%`}</strong>
              </div>
              <div className="analytics-summary-pill">
                <span>Most requested</span>
                <strong>{loading ? '...' : analytics.mostRequestedService}</strong>
              </div>
              <div className="analytics-summary-pill">
                <span>Peak month</span>
                <strong>{loading ? '...' : analytics.busiestMonthLabel}</strong>
              </div>
            </div>
            <div className="analytics-action-row" aria-label="Dashboard shortcuts">
              <Link to="/report" className="analytics-mini-action" aria-label="Create a new report">
                <i className="bi bi-plus-circle"></i>
                <span>New report</span>
              </Link>
              <Link to="/map" className="analytics-mini-action" aria-label="Open the map workspace">
                <i className="bi bi-map"></i>
                <span>Map</span>
              </Link>
              <Link to="/reporting-list" className="analytics-mini-action" aria-label="Open pending reports">
                <i className="bi bi-list-check"></i>
                <span>Pending</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="analytics-layout">
          <article className="analytics-card analytics-card-wide">
            <div className="analytics-card-header">
              <div>
                <span className="analytics-card-kicker">Trend graph</span>
                <h3>Report flow over the last 6 months</h3>
              </div>
              <div className="analytics-inline-metrics">
                <div className="analytics-inline-metric">
                  <span>Filed</span>
                  <strong>{loading ? '...' : dashboardData.reports.length}</strong>
                </div>
                <div className="analytics-inline-metric">
                  <span>Approved</span>
                  <strong>{loading ? '...' : dashboardData.approvedReports.length}</strong>
                </div>
              </div>
            </div>
            {loading ? (
              <div className="chart-empty-state">Loading report trend...</div>
            ) : analytics.hasRequests ? (
              <div className="chart-frame chart-frame-large">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.monthlyTrend}>
                    <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <Tooltip content={<DashboardChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="filed"
                      name="Filed reports"
                      stroke="#1d4ed8"
                      fill="#dbeafe"
                      strokeWidth={3}
                    />
                    <Area
                      type="monotone"
                      dataKey="approved"
                      name="Approved reports"
                      stroke="#15803d"
                      fill="#dcfce7"
                      strokeWidth={3}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="chart-empty-state">No analytics yet. New report activity will appear here.</div>
            )}
          </article>

          <article className="analytics-card analytics-card-bars">
            <div className="analytics-card-header">
              <div>
                <span className="analytics-card-kicker">Bar chart</span>
                <h3>Most requested service types</h3>
              </div>
            </div>
            {loading ? (
              <div className="chart-empty-state">Loading service demand...</div>
            ) : analytics.serviceDistribution.length > 0 ? (
              <div className="chart-frame">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.serviceDistribution} layout="vertical" margin={{ top: 4, right: 12, left: 12, bottom: 4 }}>
                    <CartesianGrid stroke="#eef2f7" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#475569', fontSize: 12 }}
                    />
                    <Tooltip content={<DashboardChartTooltip />} />
                    <Bar dataKey="value" name="Requests" fill="#1d4ed8" radius={[0, 10, 10, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="chart-empty-state">Service demand data will appear here once reports are submitted.</div>
            )}
          </article>

          <article className="analytics-card analytics-card-status">
            <div className="analytics-card-header">
              <div>
                <span className="analytics-card-kicker">Status chart</span>
                <h3>Workload distribution</h3>
              </div>
              <div className="analytics-status-total">
                <span>Active field load</span>
                <strong>{loading ? '...' : analytics.activeFieldLoad}</strong>
              </div>
            </div>
            {loading ? (
              <div className="chart-empty-state">Loading workload mix...</div>
            ) : analytics.statusDistribution.length > 0 ? (
              <div className="status-chart-layout">
                <div className="chart-frame chart-frame-donut">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip content={<DashboardChartTooltip />} />
                      <Pie
                        data={analytics.statusDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={56}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {analytics.statusDistribution.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="status-legend-list">
                  {analytics.statusDistribution.map((item) => (
                    <div key={item.name} className="status-legend-item">
                      <span className="status-legend-dot" style={{ backgroundColor: item.color }}></span>
                      <div>
                        <strong>{item.name}</strong>
                        <span>{item.value} item{item.value === 1 ? '' : 's'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="chart-empty-state">No workload distribution yet.</div>
            )}
          </article>

          <article className="analytics-card analytics-card-line">
            <div className="analytics-card-header">
              <div>
                <span className="analytics-card-kicker">Daily trend</span>
                <h3>Dispatch activity over the last 7 days</h3>
              </div>
              <div className="analytics-inline-metrics">
                <div className="analytics-inline-metric">
                  <span>Mapped locations</span>
                  <strong>{loading ? '...' : analytics.mappedLocations}</strong>
                </div>
              </div>
            </div>
            {loading ? (
              <div className="chart-empty-state">Loading daily dispatch activity...</div>
            ) : analytics.hasRequests ? (
              <div className="chart-frame">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.dailyDispatch}>
                    <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <Tooltip content={<DashboardChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="filed"
                      name="Filed reports"
                      stroke="#1d4ed8"
                      strokeWidth={3}
                      dot={{ r: 3, fill: '#1d4ed8' }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="approved"
                      name="Approved reports"
                      stroke="#16a34a"
                      strokeWidth={3}
                      dot={{ r: 3, fill: '#16a34a' }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="chart-empty-state">No daily dispatch activity yet.</div>
            )}
          </article>

          <article className="analytics-card analytics-card-hotspots">
            <div className="analytics-card-header">
              <div>
                <span className="analytics-card-kicker">Hotspot chart</span>
                <h3>Top incident areas</h3>
              </div>
            </div>
            {loading ? (
              <div className="chart-empty-state">Loading incident hotspots...</div>
            ) : analytics.locationHotspots.length > 0 ? (
              <div className="chart-frame">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.locationHotspots} margin={{ top: 4, right: 12, left: 12, bottom: 4 }}>
                    <CartesianGrid stroke="#eef2f7" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <Tooltip content={<DashboardChartTooltip />} />
                    <Bar dataKey="value" name="Incidents" fill="#0f766e" radius={[10, 10, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="chart-empty-state">No incident hotspots yet.</div>
            )}
          </article>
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
      </div>
    </div>
  );
};

export default Home;
