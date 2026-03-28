import React, { useState, useEffect, useRef, useCallback } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/approved-report.css'; // Updated import path
import ReportNav from './ReportNav.js';
import { resolveMediaSource } from '../utils/media.js';
import { apiUrl } from '../utils/api.js';

const ApprovedReports = () => {
    const [approvedReports, setApprovedReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [advancedFilters, setAdvancedFilters] = useState({
        clientName: '',
        address: '',
        startDate: '',
        endDate: '',
        serviceType: 'all',
        plumberName: ''
    });
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
    const [selectedReport, setSelectedReport] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const printRef = useRef(null);
    
    const fetchApprovedReports = useCallback(async () => {
        setIsRefreshing(true);
        try {
            const response = await fetch(apiUrl('/api/approved-reports'), {
                headers: {
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'Pragma': 'no-cache',
                    'Expires': '0'
                }
            });
            if (!response.ok) throw new Error('Failed to fetch approved reports');
            const data = await response.json();
            setApprovedReports(data);
            setError(null);
        } catch (error) {
            setError(error.message);
        } finally {
            setIsRefreshing(false);
            setLoading(false);
        }
    }, []);

    // Get unique values for filters
    const serviceTypes = [...new Set(approvedReports.map(report => report.nature_of_service))];
    const plumbers = [...new Set(approvedReports.map(report => report.plumber_username).filter(Boolean))];

    useEffect(() => {
        fetchApprovedReports();
    }, [fetchApprovedReports]);

    const sortData = (key) => {
        setSortConfig({
            key,
            direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
        });
    };

    const handleAdvancedFilterChange = (field, value) => {
        setAdvancedFilters(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const clearFilters = () => {
        setAdvancedFilters({
            clientName: '',
            address: '',
            startDate: '',
            endDate: '',
            serviceType: 'all',
            plumberName: ''
        });
        setSearchTerm('');
    };

    const filteredReports = approvedReports.filter(report => {
        // Check if report matches all advanced filters
        const matchesClientName = !advancedFilters.clientName || 
            report.client_name.toLowerCase().includes(advancedFilters.clientName.toLowerCase());
        
        const matchesAddress = !advancedFilters.address || 
            report.address.toLowerCase().includes(advancedFilters.address.toLowerCase());
        
        // Enhanced date range filtering
        const reportDate = new Date(report.date);
        reportDate.setHours(0, 0, 0, 0); // Normalize report date to start of day

        let matchesDateRange = true;
        if (advancedFilters.startDate || advancedFilters.endDate) {
            if (advancedFilters.startDate) {
                const startDate = new Date(advancedFilters.startDate);
                startDate.setHours(0, 0, 0, 0); // Normalize start date to start of day
                matchesDateRange = matchesDateRange && reportDate >= startDate;
            }
            if (advancedFilters.endDate) {
                const endDate = new Date(advancedFilters.endDate);
                endDate.setHours(23, 59, 59, 999); // Set end date to end of day
                matchesDateRange = matchesDateRange && reportDate <= endDate;
            }
        }
        
        const matchesServiceType = advancedFilters.serviceType === 'all' || 
            report.nature_of_service === advancedFilters.serviceType;
        
        const matchesPlumber = !advancedFilters.plumberName || 
            report.plumber_username?.toLowerCase().includes(advancedFilters.plumberName.toLowerCase());

        return matchesClientName && matchesAddress && matchesDateRange && 
               matchesServiceType && matchesPlumber;
    });

    const sortedReports = [...filteredReports].sort((a, b) => {
        if (sortConfig.key === 'date') {
            return sortConfig.direction === 'asc' 
                ? new Date(a.date) - new Date(b.date)
                : new Date(b.date) - new Date(a.date);
        }
        return sortConfig.direction === 'asc'
            ? String(a[sortConfig.key]).localeCompare(String(b[sortConfig.key]))
            : String(b[sortConfig.key]).localeCompare(String(a[sortConfig.key]));
    });

    const handlePrintReport = (report) => {
        setSelectedReport(report);
        const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Maintenance Report - ${report.client_name}</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 800px;
                        margin: 0 auto;
                        padding: 20px;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                        padding-bottom: 20px;
                        border-bottom: 2px solid #333;
                    }
                    .section {
                        margin-bottom: 25px;
                        padding: 15px;
                        background: #f9f9f9;
                        border-radius: 5px;
                    }
                    .section h4 {
                        margin-top: 0;
                        color: #0d6efd;
                        border-bottom: 1px solid #dee2e6;
                        padding-bottom: 8px;
                    }
                    .info-grid {
                        display: grid;
                        grid-template-columns: auto 1fr;
                        gap: 10px;
                        margin-bottom: 15px;
                    }
                    .label {
                        font-weight: bold;
                        color: #495057;
                    }
                    .value {
                        color: #212529;
                    }
                    .footer {
                        margin-top: 40px;
                        text-align: center;
                        font-size: 0.9em;
                        color: #6c757d;
                    }
                    @media print {
                        body {
                            padding: 0;
                            margin: 20px;
                        }
                        .section {
                            break-inside: avoid;
                        }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>Maintenance Report</h2>
                    <p>Report Generated: ${new Date().toLocaleString()}</p>
                </div>
                
                <div class="section">
                    <h4>Client Information</h4>
                    <div class="info-grid">
                        <span class="label">Name:</span>
                        <span class="value">${report.client_name}</span>
                        <span class="label">Address:</span>
                        <span class="value">${report.address}</span>
                        <span class="label">Contact:</span>
                        <span class="value">${report.contact_no}</span>
                    </div>
                </div>

                <div class="section">
                    <h4>Service Details</h4>
                    <div class="info-grid">
                        <span class="label">Date:</span>
                        <span class="value">${new Date(report.date).toLocaleDateString()}</span>
                        <span class="label">Service Type:</span>
                        <span class="value">${report.nature_of_service}</span>
                        <span class="label">Description:</span>
                        <span class="value">${report.service_description}</span>
                    </div>
                </div>

                <div class="section">
                    <h4>Service Completion</h4>
                    <div class="info-grid">
                        <span class="label">Departure Time:</span>
                        <span class="value">${report.departure_time}</span>
                        <span class="label">Arrival Time:</span>
                        <span class="value">${report.arrival_time}</span>
                        <span class="label">Accomplish Date:</span>
                        <span class="value">${new Date(report.accomplish_date).toLocaleDateString()}</span>
                    </div>
                </div>

                <div class="footer">
                    <p>This is an automatically generated report.</p>
                </div>
            </body>
            </html>
        `;

        const printWindow = window.open('', '', 'height=600,width=800');
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.print();
    };

    const handleRefresh = () => {
        setIsRefreshing(true);
        fetchApprovedReports()
            .then(() => {
                // Successfully refreshed
                setIsRefreshing(false);
            })
            .catch((error) => {
                console.error('Error refreshing:', error);
                setIsRefreshing(false);
                setError('Failed to refresh reports');
            });
    };

    const highlightText = (text, searchTerm) => {
        if (!searchTerm) return text;
        const parts = String(text).split(new RegExp(`(${searchTerm})`, 'gi'));
        return parts.map((part, index) => 
            part.toLowerCase() === searchTerm.toLowerCase() ? 
                <span key={index} className="highlight">{part}</span> : part
        );
    };

    if (loading) {
        return (
            <div className="admin-page-shell approved-reports-page">
                <ReportNav />
                <div className="admin-page-content">
                    <section className="admin-page-panel">
                        <div className="loading-container">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <p className="mt-2">Loading approved reports...</p>
                        </div>
                    </section>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="admin-page-shell approved-reports-page">
                <ReportNav />
                <div className="admin-page-content">
                    <section className="admin-page-panel">
                        <div className="alert alert-danger m-0" role="alert">
                            <i className="bi bi-exclamation-triangle-fill me-2"></i>
                            {error}
                        </div>
                    </section>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-page-shell approved-reports-page">
            <ReportNav />
            <div className="admin-page-content">
                <div className="approved-reports-container admin-page-panel">
                <div className="header-section">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h2 className="text-primary mb-0">
                            <i className="bi bi-check-circle-fill me-2"></i>
                            Approved Requests
                        </h2>
                        <button 
                            className="btn btn-outline-primary"
                            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                        >
                            <i className="bi bi-funnel me-2"></i>
                            {showAdvancedFilters ? 'Hide Filters' : 'Show Filters'}
                        </button>
                    </div>

                    {showAdvancedFilters && (
                        <div className="advanced-filters-container">
                            <div className="row g-3">
                                <div className="col-md-4">
                                    <div className="form-floating">
                                        <input
                                            type="text"
                                            className="form-control"
                                            id="clientNameFilter"
                                            placeholder="Client Name"
                                            value={advancedFilters.clientName}
                                            onChange={(e) => handleAdvancedFilterChange('clientName', e.target.value)}
                                        />
                                        <label htmlFor="clientNameFilter">Client Name</label>
                                    </div>
                                </div>
                                <div className="col-md-4">
                                    <div className="form-floating">
                                        <input
                                            type="text"
                                            className="form-control"
                                            id="addressFilter"
                                            placeholder="Address"
                                            value={advancedFilters.address}
                                            onChange={(e) => handleAdvancedFilterChange('address', e.target.value)}
                                        />
                                        <label htmlFor="addressFilter">Address</label>
                                    </div>
                                </div>
                                <div className="col-md-4">
                                    <div className="form-floating">
                                        <select
                                            className="form-select"
                                            id="serviceTypeFilter"
                                            value={advancedFilters.serviceType}
                                            onChange={(e) => handleAdvancedFilterChange('serviceType', e.target.value)}
                                        >
                                            <option value="all">All Services</option>
                                            {serviceTypes.map(type => (
                                                <option key={type} value={type}>{type}</option>
                                            ))}
                                        </select>
                                        <label htmlFor="serviceTypeFilter">Service Type</label>
                                    </div>
                                </div>
                                <div className="col-md-4">
                                    <div className="form-floating">
                                        <input
                                            type="date"
                                            className="form-control"
                                            id="startDateFilter"
                                            value={advancedFilters.startDate}
                                            onChange={(e) => {
                                                const startDate = e.target.value;
                                                const endDate = advancedFilters.endDate;
                                                
                                                // Only update if start date is not after end date
                                                if (!endDate || startDate <= endDate) {
                                                    handleAdvancedFilterChange('startDate', startDate);
                                                } else {
                                                    alert('Start date cannot be after end date');
                                                }
                                            }}
                                            max={advancedFilters.endDate || undefined}
                                        />
                                        <label htmlFor="startDateFilter">Start Date</label>
                                    </div>
                                </div>
                                <div className="col-md-4">
                                    <div className="form-floating">
                                        <input
                                            type="date"
                                            className="form-control"
                                            id="endDateFilter"
                                            value={advancedFilters.endDate}
                                            onChange={(e) => {
                                                const endDate = e.target.value;
                                                const startDate = advancedFilters.startDate;
                                                
                                                // Only update if end date is not before start date
                                                if (!startDate || endDate >= startDate) {
                                                    handleAdvancedFilterChange('endDate', endDate);
                                                } else {
                                                    alert('End date cannot be before start date');
                                                }
                                            }}
                                            min={advancedFilters.startDate || undefined}
                                        />
                                        <label htmlFor="endDateFilter">End Date</label>
                                    </div>
                                </div>
                                <div className="col-md-4">
                                    <div className="form-floating">
                                        <select
                                            className="form-select"
                                            id="plumberFilter"
                                            value={advancedFilters.plumberName}
                                            onChange={(e) => handleAdvancedFilterChange('plumberName', e.target.value)}
                                        >
                                            <option value="">All Plumbers</option>
                                            {plumbers.map(plumber => (
                                                <option key={plumber} value={plumber}>{plumber}</option>
                                            ))}
                                        </select>
                                        <label htmlFor="plumberFilter">Plumber</label>
                                    </div>
                                </div>
                            </div>
                            <div className="filter-actions mt-3">
                                <button 
                                    className="btn btn-secondary me-2"
                                    onClick={clearFilters}
                                >
                                    <i className="bi bi-x-circle me-2"></i>
                                    Clear Filters
                                </button>
                                <button 
                                    className="btn btn-primary refresh-button"
                                    onClick={handleRefresh}
                                    disabled={isRefreshing}
                                >
                                    <div className="d-flex align-items-center gap-2">
                                        <i className={`bi bi-arrow-clockwise ${isRefreshing ? 'spin' : ''}`}></i>
                                        <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
                                    </div>
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="search-info-container">
                        <div className="alert alert-info mb-0" role="alert">
                            <i className="bi bi-info-circle-fill me-2"></i>
                            Showing {filteredReports.length} of {approvedReports.length} requests
                            {Object.entries(advancedFilters).map(([key, value]) => {
                                if (value && value !== 'all') {
                                    return (
                                        <span key={key} className="ms-2">
                                            | {key}: {value}
                                        </span>
                                    );
                                }
                                return null;
                            })}
                        </div>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table table-hover">
                        <thead className="table-light">
                            <tr>
                                <th onClick={() => sortData('client_name')} className="sortable-header">
                                    Client Name {sortConfig.key === 'client_name' && (
                                        <i className={`bi bi-arrow-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                                    )}
                                </th>
                                <th>Address</th>
                                <th>Contact No.</th>
                                <th onClick={() => sortData('date')} className="sortable-header">
                                    Date {sortConfig.key === 'date' && (
                                        <i className={`bi bi-arrow-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                                    )}
                                </th>
                                <th>Description</th>
                                <th>Service</th>
                                <th>Incident Image</th>
                                <th>Service Time</th>
                                <th>Accomplish Date</th>
                                <th>Accomplish Proof</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedReports.map((report, index) => (
                                <tr key={index} className="align-middle">
                                    <td>{highlightText(report.client_name, searchTerm)}</td>
                                    <td>{highlightText(report.address, searchTerm)}</td>
                                    <td>{highlightText(report.contact_no, searchTerm)}</td>
                                    <td>{new Date(report.date).toLocaleDateString()}</td>
                                    <td>{highlightText(report.service_description, searchTerm)}</td>
                                    <td>{highlightText(report.nature_of_service, searchTerm)}</td>
                                    <td>
                                        {report.proof && (
                                            <img 
                                                src={resolveMediaSource(report.proof, report.proof_type)}
                                                alt="Incident"
                                                className="img-thumbnail"
                                                style={{ maxWidth: '50px', cursor: 'pointer' }}
                                                onClick={() => {
                                                    const newWindow = window.open();
                                                    newWindow.document.write(`
                                                        <!DOCTYPE html>
                                                        <html>
                                                            <head>
                                                                <title>Incident Image</title>
                                                                <style>
                                                                    body { 
                                                                        margin: 0; 
                                                                        display: flex; 
                                                                        justify-content: center; 
                                                                        align-items: center; 
                                                                        min-height: 100vh; 
                                                                        background: #000;
                                                                    }
                                                                    img { 
                                                                        max-width: 95vw; 
                                                                        max-height: 95vh; 
                                                                        object-fit: contain;
                                                                    }
                                                                </style>
                                                            </head>
                                                            <body>
                                                                <img src="${resolveMediaSource(report.proof, report.proof_type)}" 
                                                                     alt="Incident Image">
                                                            </body>
                                                        </html>
                                                    `);
                                                }}
                                                onError={(e) => {
                                                    console.error('Error loading image:', e);
                                                    e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="%23ddd"/><text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="%23555">Error</text></svg>';
                                                }}
                                            />
                                        )}
                                    </td>
                                    <td>
                                        <small>
                                            <div><strong>Departure:</strong> {report.departure_time}</div>
                                            <div><strong>Arrival:</strong> {report.arrival_time}</div>
                                        </small>
                                    </td>
                                    <td>{new Date(report.accomplish_date).toLocaleDateString()}</td>
                                    <td>
                                        {report.accomplish_proof && (
                                            <img 
                                                src={resolveMediaSource(report.accomplish_proof, report.proof_type)}
                                                alt="Accomplish Proof"
                                                className="img-thumbnail"
                                                style={{ maxWidth: '50px', cursor: 'pointer' }}
                                                onClick={() => {
                                                    const newWindow = window.open();
                                                    newWindow.document.write(`
                                                        <!DOCTYPE html>
                                                        <html>
                                                            <head>
                                                                <title>Accomplish Proof</title>
                                                                <style>
                                                                    body { 
                                                                        margin: 0; 
                                                                        display: flex; 
                                                                        justify-content: center; 
                                                                        align-items: center; 
                                                                        min-height: 100vh; 
                                                                        background: #000;
                                                                    }
                                                                    img { 
                                                                        max-width: 95vw; 
                                                                        max-height: 95vh; 
                                                                        object-fit: contain;
                                                                    }
                                                                </style>
                                                            </head>
                                                            <body>
                                                                <img src="${resolveMediaSource(report.accomplish_proof, report.proof_type)}" 
                                                                     alt="Accomplish Proof">
                                                            </body>
                                                        </html>
                                                    `);
                                                }}
                                                onError={(e) => {
                                                    console.error('Error loading image:', e);
                                                    e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="%23ddd"/><text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="%23555">Error</text></svg>';
                                                }}
                                            />
                                        )}
                                    </td>
                                    <td>
                                        <button 
                                            className="btn btn-sm btn-primary"
                                            onClick={() => handlePrintReport(report)}
                                            title="Print Report"
                                        >
                                            <i className="bi bi-printer"></i>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="d-none">
                    <div id="printable-content" ref={printRef}>
                        {selectedReport && (
                            <div className="print-layout">
                                {/* Print content will be styled separately */}
                            </div>
                        )}
                    </div>
                </div>

                {sortedReports.length === 0 && (
                    <div className="no-reports-message">
                        <i className="bi bi-inbox-fill"></i>
                        <p>No matching reports found</p>
                    </div>
                )}
                </div>
            </div>
        </div>
    );
};

export default ApprovedReports;

