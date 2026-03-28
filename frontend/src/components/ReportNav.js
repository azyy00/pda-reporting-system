import React from 'react';
import { NavLink } from 'react-router-dom';
import './styles/ReportNav.css';

const ReportNav = () => {
    const navItems = [
        {
            path: '/report',
            icon: 'bi bi-plus-circle',
            label: 'New Report',
            tooltip: 'Create a new maintenance report'
        },
        {
            path: '/reporting-list',
            icon: 'bi bi-clock-history',
            label: 'Pending Reports',
            tooltip: 'View all pending maintenance reports'
        },
        {
            path: '/approved-reports',
            icon: 'bi bi-check-circle',
            label: 'Approved Reports',
            tooltip: 'View all approved maintenance reports'
        }
    ];

    return (
        <div className="rn-sidebar" role="navigation" aria-label="Main navigation">
            <div className="rn-content">
                <div className="rn-brand">
                    <span className="rn-brand-mark">
                        <i className="bi bi-grid-1x2-fill" aria-hidden="true"></i>
                    </span>
                    <div>
                        <span className="rn-brand-kicker">Admin Workspace</span>
                        <h5 className="rn-header">Field Operations</h5>
                    </div>
                </div>
                <p className="rn-description">
                    Desktop control center for new reports, active dispatches, and completed work.
                </p>
                <nav className="rn-nav-container">
                    {navItems.map((item) => (
                        <NavLink 
                            key={item.path}
                            to={item.path} 
                            className={({ isActive }) => 
                                `rn-nav-item ${isActive ? 'active' : ''}`
                            }
                            data-tooltip={item.tooltip}
                        >
                            <i className={`${item.icon} rn-nav-icon`} aria-hidden="true"></i>
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>
            </div>
        </div>
    );
};

export default ReportNav;
