import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/R.css';
import ReportNav from './ReportNav.js';
import ReportLocationPicker from './ReportLocationPicker.js';
import { parseCoordinatePair } from '../utils/algorithms.js';
import { apiUrl } from '../utils/api.js';

const initialValues = {
    clientName: "",
    date: "",
    address: "",
    mobileNumber: "",
    description: "",
    service: "",
    location: "",
    otherService: ""
};

const SERVICE_OPTIONS = [
    {
        value: "Transmission Line",
        label: "Transmission Line",
        icon: "bi-diagram-3",
        helper: "For issues affecting the main transmission line."
    },
    {
        value: "Distribution Line",
        label: "Distribution Line",
        icon: "bi-lightning-charge",
        helper: "For local distribution faults or interruptions."
    },
    {
        value: "Leak Repair",
        label: "Leak Repair",
        icon: "bi-droplet-half",
        helper: "For visible leaks or pressure-related incidents."
    },
    {
        value: "Other",
        label: "Other",
        icon: "bi-grid-1x2",
        helper: "Use when the request does not match the standard options."
    }
];

const isCoordinatePair = (value) => {
    const parsed = parseCoordinatePair(value);
    if (!parsed) {
        return false;
    }

    const [lat, lng] = parsed;
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
};

const isValidMobileNumber = (value) => /^\d{10,11}$/.test(value.trim());

const getSubmittedServiceValue = (values) => (
    values.service === "Other"
        ? `Other - ${values.otherService.trim()}`
        : values.service
);

const Reporting = ({ currentUser }) => {
    const routeLocation = useLocation();
    const [formValues, setFormValues] = useState(initialValues);
    const [formErrors, setFormErrors] = useState({});
    const [file, setFile] = useState(null);
    const [fileInputKey, setFileInputKey] = useState(0);
    const [addressToLocation, setAddressToLocation] = useState({});
    const [showLocationPicker, setShowLocationPicker] = useState(false);
    const notedByName = currentUser?.username || 'Administrator';
    const notedByRole = currentUser?.assigned_area?.trim()
        || (currentUser?.role === 'plumber' ? 'Plumber' : 'Administrator');

    useEffect(() => {
        const fetchLocations = async () => {
            try {
                const response = await fetch(apiUrl('/api/locations'));
                if (!response.ok) {
                    throw new Error('Failed to fetch locations');
                }

                const data = await response.json();
                setAddressToLocation(data);
            } catch (error) {
                console.error('Error fetching locations:', error);
            }
        };

        fetchLocations();
    }, []);

    useEffect(() => {
        const prefillLocation = routeLocation.state?.prefillLocation;
        const prefillDate = routeLocation.state?.prefillDate;
        const prefillAddress = routeLocation.state?.prefillAddress;

        if (!prefillLocation) {
            return;
        }

        setFormValues((prev) => ({
            ...prev,
            location: prefillLocation,
            date: prev.date || prefillDate || prev.date,
            address: prev.address || prefillAddress || prev.address
        }));

        setFormErrors((prev) => {
            const nextErrors = { ...prev };
            delete nextErrors.location;
            if (prefillDate) {
                delete nextErrors.date;
            }
            return nextErrors;
        });

        if (routeLocation.state?.prefillSource === 'map-click') {
            toast.info('Map point added to the report form.', {
                position: 'top-right',
                autoClose: 2200,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
            });
        }
    }, [routeLocation.key, routeLocation.state]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        const nextValue = name === 'mobileNumber' ? value.replace(/\D/g, '') : value;

        setFormValues((prev) => {
            const nextValues = { ...prev, [name]: nextValue };

            if (name === 'address' && addressToLocation[nextValue]) {
                const { lat, lng } = addressToLocation[nextValue];
                nextValues.location = `${lat}, ${lng}`;
            }

            return nextValues;
        });

        setFormErrors((prev) => {
            const nextErrors = { ...prev };
            delete nextErrors[name];
            if (name === 'address' && addressToLocation[nextValue]) {
                delete nextErrors.location;
            }
            return nextErrors;
        });
    };

    const handleRadioChange = (e) => {
        const { value } = e.target;
        setFormValues((prev) => ({
            ...prev,
            service: value,
            otherService: value === 'Other' ? prev.otherService : ''
        }));
        setFormErrors((prev) => {
            const nextErrors = { ...prev };
            delete nextErrors.service;
            delete nextErrors.otherService;
            return nextErrors;
        });
    };

    const handleClearForm = () => {
        setFormValues(initialValues);
        setFormErrors({});
        setFile(null);
        setFileInputKey((current) => current + 1);
    };

    const handleLocationPick = (nextLocation) => {
        setFormValues((prev) => ({
            ...prev,
            location: nextLocation,
        }));
        setFormErrors((prev) => {
            const nextErrors = { ...prev };
            delete nextErrors.location;
            return nextErrors;
        });
    };

    const validate = (values) => {
        const errors = {};

        if (!values.clientName.trim()) {
            errors.clientName = "Enter the client name";
        }
        if (!values.date) {
            errors.date = "Select the report date";
        }
        if (!values.address.trim()) {
            errors.address = "Enter the incident address";
        }
        if (!values.mobileNumber.trim()) {
            errors.mobileNumber = "Enter the contact number";
        } else if (!isValidMobileNumber(values.mobileNumber)) {
            errors.mobileNumber = "Use 10 to 11 digits only";
        }
        if (!values.description.trim()) {
            errors.description = "Describe what happened";
        }
        if (!values.service) {
            errors.service = "Choose the service type";
        }
        if (values.service === 'Other' && !values.otherService.trim()) {
            errors.otherService = "Specify the service type";
        }
        if (!values.location) {
            errors.location = "Location coordinates are required";
        } else if (!isCoordinatePair(values.location)) {
            errors.location = "Use latitude, longitude format";
        }

        return errors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const errors = validate(formValues);
        setFormErrors(errors);

        if (Object.keys(errors).length > 0) {
            toast.warn('Please fill in all required fields correctly.', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
            });
            return;
        }

        try {
            const formData = new FormData();
            const submittedServiceValue = getSubmittedServiceValue(formValues);
            formData.append('clientName', formValues.clientName);
            formData.append('date', formValues.date);
            formData.append('address', formValues.address);
            formData.append('mobileNumber', formValues.mobileNumber);
            formData.append('description', formValues.description);
            formData.append('service', submittedServiceValue);
            formData.append('location', formValues.location);

            if (file) {
                formData.append('file', file);
            }

            const response = await fetch(apiUrl('/api/report'), {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Error submitting report');
            }

            const responseData = await response.json();
            console.log('Form submitted successfully:', responseData);
            handleClearForm();

            toast.success('Report submitted successfully!', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
            });
        } catch (error) {
            console.error('Error submitting form:', error);
            toast.error(error.message || 'Network error. Please check your connection.', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
            });
        }
    };

    const routePointReady = Boolean(formValues.location) && isCoordinatePair(formValues.location);
    const selectedServiceLabel = formValues.service
        ? getSubmittedServiceValue(formValues)
        : 'Not selected';
    const requiredFieldChecks = [
        Boolean(formValues.clientName.trim()),
        Boolean(formValues.date),
        Boolean(formValues.address.trim()),
        isValidMobileNumber(formValues.mobileNumber),
        Boolean(formValues.description.trim()),
        Boolean(formValues.service) && (formValues.service !== 'Other' || Boolean(formValues.otherService.trim())),
        routePointReady,
    ];
    const completedRequiredFields = requiredFieldChecks.filter(Boolean).length;
    const requiredFieldCount = requiredFieldChecks.length;
    const attachedFileLabel = file ? file.name : 'No file attached';
    const completionPercentage = Math.round((completedRequiredFields / requiredFieldCount) * 100);
    const checklistItems = [
        {
            label: 'Reporter details',
            complete: Boolean(formValues.clientName.trim()) && Boolean(formValues.date) && Boolean(formValues.address.trim()) && isValidMobileNumber(formValues.mobileNumber)
        },
        {
            label: 'Incident summary',
            complete: Boolean(formValues.description.trim())
        },
        {
            label: 'Service type',
            complete: Boolean(formValues.service) && (formValues.service !== 'Other' || Boolean(formValues.otherService.trim()))
        },
        {
            label: 'Dispatch point',
            complete: routePointReady
        },
        {
            label: 'Proof attachment',
            complete: Boolean(file),
            optional: true
        }
    ];

    return (
        <div className="admin-page-shell admin-report-page">
            <ReportNav />
            <div className="admin-page-content">
                <ToastContainer
                    position="top-right"
                    autoClose={3000}
                    hideProgressBar={false}
                    newestOnTop
                    closeOnClick
                    rtl={false}
                    pauseOnFocusLoss
                    draggable
                    pauseOnHover
                    theme="colored"
                />
                <section className="admin-report-panel">
                    <div className="maintenance-order-container admin-report-card">
                        <div className="admin-form-hero">
                            <div className="maintenance-icon">
                                <i className="fas fa-tools fa-2x text-primary"></i>
                            </div>
                            <div className="admin-form-hero-copy">
                                <span className="admin-form-kicker">Dispatch workspace</span>
                                <h2 className="text-primary mb-1">Create New Maintenance Report</h2>
                                <p className="text-muted mb-0">
                                    Follow the steps below to log the incident, assign the right service type, and pin the exact dispatch point.
                                </p>
                            </div>
                            <div className="admin-form-hero-stats">
                                <span className={`admin-form-status-badge ${routePointReady ? 'is-ready' : 'is-pending'}`}>
                                    <i className={`bi ${routePointReady ? 'bi-geo-alt-fill' : 'bi-hourglass-split'}`}></i>
                                    {routePointReady ? 'Route point ready' : 'Map point needed'}
                                </span>
                                <span className="admin-form-progress-badge">
                                    <i className="bi bi-check2-circle"></i>
                                    {completedRequiredFields}/{requiredFieldCount} required fields ready
                                </span>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="admin-report-form">
                            <div className="admin-report-workspace">
                                <div className="admin-report-main">
                            <section className="admin-form-section">
                                <div className="admin-form-section-header">
                                    <span className="admin-form-step">1</span>
                                    <div className="admin-form-section-copy">
                                        <h3>Basic report details</h3>
                                        <p>Record who reported the incident, when it was logged, and where the team needs to respond.</p>
                                    </div>
                                </div>

                                <div className="row admin-form-row">
                                    <div className="col-md-6 mb-3">
                                        <label className={`form-label fw-bold ${formErrors.clientName ? 'text-danger' : ''}`}>
                                            Client Name *
                                        </label>
                                        <input
                                            type="text"
                                            className={`form-control admin-field-control ${formErrors.clientName ? 'is-invalid' : ''}`}
                                            name="clientName"
                                            value={formValues.clientName}
                                            onChange={handleChange}
                                            placeholder="Enter the client or complainant name"
                                        />
                                        {formErrors.clientName && (
                                            <div className="invalid-feedback d-block">
                                                <i className="fas fa-exclamation-circle me-1"></i>
                                                {formErrors.clientName}
                                            </div>
                                        )}
                                    </div>

                                    <div className="col-md-6 mb-3">
                                        <label className={`form-label fw-bold ${formErrors.date ? 'text-danger' : ''}`}>
                                            Report Date *
                                        </label>
                                        <input
                                            type="date"
                                            className={`form-control admin-field-control ${formErrors.date ? 'is-invalid' : ''}`}
                                            name="date"
                                            value={formValues.date}
                                            onChange={handleChange}
                                        />
                                        {formErrors.date && (
                                            <div className="invalid-feedback d-block">
                                                <i className="fas fa-exclamation-circle me-1"></i>
                                                {formErrors.date}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="row admin-form-row">
                                    <div className="col-md-7 mb-3">
                                        <label className={`form-label fw-bold ${formErrors.address ? 'text-danger' : ''}`}>
                                            Incident Address *
                                        </label>
                                        <input
                                            type="text"
                                            className={`form-control admin-field-control ${formErrors.address ? 'is-invalid' : ''}`}
                                            name="address"
                                            value={formValues.address}
                                            onChange={handleChange}
                                            placeholder="Street, barangay, landmark, or saved location name"
                                        />
                                        <div className="form-text">
                                            If this matches a saved location, the route coordinates will auto-fill below.
                                        </div>
                                        {formErrors.address && <div className="invalid-feedback d-block">{formErrors.address}</div>}
                                    </div>

                                    <div className="col-md-5 mb-3">
                                        <label className={`form-label fw-bold ${formErrors.mobileNumber ? 'text-danger' : ''}`}>
                                            Contact Number *
                                        </label>
                                        <input
                                            type="text"
                                            className={`form-control admin-field-control ${formErrors.mobileNumber ? 'is-invalid' : ''}`}
                                            name="mobileNumber"
                                            value={formValues.mobileNumber}
                                            onChange={handleChange}
                                            placeholder="09XXXXXXXXX"
                                            inputMode="numeric"
                                        />
                                        <div className="form-text">Use a 10 to 11 digit contact number.</div>
                                        {formErrors.mobileNumber && <div className="invalid-feedback d-block">{formErrors.mobileNumber}</div>}
                                    </div>
                                </div>
                            </section>

                            <section className="admin-form-section">
                                <div className="admin-form-section-header">
                                    <span className="admin-form-step">2</span>
                                    <div className="admin-form-section-copy">
                                        <h3>Incident details</h3>
                                        <p>Explain the issue clearly so the dispatch team understands the work before arrival.</p>
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className={`form-label fw-bold ${formErrors.description ? 'text-danger' : ''}`}>
                                        What happened? *
                                    </label>
                                    <textarea
                                        className={`form-control admin-field-control ${formErrors.description ? 'is-invalid' : ''}`}
                                        name="description"
                                        value={formValues.description}
                                        onChange={handleChange}
                                        placeholder="Describe the issue, affected area, visible damage, or urgent risks."
                                    ></textarea>
                                    <div className="form-text">Include details that would help the plumber prepare before dispatch.</div>
                                    {formErrors.description && <div className="invalid-feedback d-block">{formErrors.description}</div>}
                                </div>

                                <div className="admin-service-block">
                                    <label className={`form-label fw-bold ${formErrors.service ? 'text-danger' : ''}`}>
                                        Nature of Service *
                                    </label>
                                    <div className="admin-service-grid">
                                        {SERVICE_OPTIONS.map((option) => (
                                            <label
                                                key={option.value}
                                                className={`admin-service-option ${formValues.service === option.value ? 'is-selected' : ''}`}
                                                htmlFor={`service-${option.value.replace(/\s+/g, '-').toLowerCase()}`}
                                            >
                                                <input
                                                    className="admin-service-radio"
                                                    type="radio"
                                                    value={option.value}
                                                    checked={formValues.service === option.value}
                                                    onChange={handleRadioChange}
                                                    id={`service-${option.value.replace(/\s+/g, '-').toLowerCase()}`}
                                                />
                                                <span className="admin-service-icon">
                                                    <i className={`bi ${option.icon}`}></i>
                                                </span>
                                                <span className="admin-service-option-content">
                                                    <strong>{option.label}</strong>
                                                    <span>{option.helper}</span>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                    {formErrors.service && <div className="invalid-feedback d-block">{formErrors.service}</div>}

                                    {formValues.service === 'Other' && (
                                        <div className="mt-3">
                                            <label className={`form-label fw-bold ${formErrors.otherService ? 'text-danger' : ''}`}>
                                                Other Service Details *
                                            </label>
                                            <input
                                                type="text"
                                                name="otherService"
                                                className={`form-control admin-field-control ${formErrors.otherService ? 'is-invalid' : ''}`}
                                                value={formValues.otherService}
                                                onChange={handleChange}
                                                placeholder="Specify the requested maintenance work"
                                            />
                                            {formErrors.otherService && <div className="invalid-feedback d-block">{formErrors.otherService}</div>}
                                        </div>
                                    )}
                                </div>
                            </section>

                            <section className="admin-form-section">
                                <div className="admin-form-section-header">
                                    <span className="admin-form-step">3</span>
                                    <div className="admin-form-section-copy">
                                        <h3>Exact location and proof</h3>
                                        <p>Pin the exact route point for dispatch and attach supporting proof if it is available.</p>
                                    </div>
                                </div>

                                <div className="row admin-form-row">
                                    <div className="col-lg-7 mb-3 mb-lg-0">
                                        <div className="mb-2 report-location-header">
                                            <label className={`form-label mb-0 fw-bold ${formErrors.location ? 'text-danger' : ''}`}>
                                                Location Coordinates *
                                            </label>
                                        </div>
                                        <div className="input-group">
                                            <input
                                                type="text"
                                                className={`form-control admin-field-control ${formErrors.location ? 'is-invalid' : ''}`}
                                                name="location"
                                                value={formValues.location}
                                                onChange={handleChange}
                                                placeholder="13.123456, 123.123456"
                                                autoComplete="off"
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-outline-primary report-location-picker-inline"
                                                onClick={() => setShowLocationPicker(true)}
                                            >
                                                Pick on map
                                            </button>
                                        </div>
                                        <div className="form-text">
                                            Use the address for the place name. Use this field for the exact map point used in routing.
                                        </div>
                                        {formValues.location && (
                                            <div className="report-location-chip mt-2">
                                                <i className="bi bi-geo-alt-fill me-2"></i>
                                                Selected point: {formValues.location}
                                            </div>
                                        )}
                                        {formErrors.location && <div className="invalid-feedback d-block">{formErrors.location}</div>}
                                    </div>

                                    <div className="col-lg-5">
                                        <label className="form-label fw-bold">Attach File</label>
                                        <input
                                            key={fileInputKey}
                                            type="file"
                                            className="form-control admin-field-control"
                                            name="file"
                                            accept=".jpeg,.png"
                                            onChange={(e) => setFile(e.target.files[0] || null)}
                                        />
                                        <div className="form-text">Optional. Upload a JPEG or PNG proof image if one is available.</div>
                                        <div className="admin-file-chip mt-2">
                                            <i className={`bi ${file ? 'bi-paperclip' : 'bi-file-earmark'}`}></i>
                                            {attachedFileLabel}
                                        </div>
                                    </div>
                                </div>
                            </section>
                                </div>

                                <aside className="admin-report-sidebar">
                                    <div className="admin-sidebar-card admin-sidebar-card-primary">
                                        <div className="admin-sidebar-header">
                                            <span className="admin-sidebar-kicker">Submission overview</span>
                                            <strong>{completionPercentage}% complete</strong>
                                        </div>
                                        <p>Track readiness before sending this report to dispatch review.</p>
                                        <div className="admin-progress-track" aria-hidden="true">
                                            <span className="admin-progress-bar" style={{ width: `${completionPercentage}%` }}></span>
                                        </div>
                                        <div className="admin-sidebar-stats">
                                            <div className="admin-sidebar-stat">
                                                <span>Service</span>
                                                <strong>{selectedServiceLabel}</strong>
                                            </div>
                                            <div className="admin-sidebar-stat">
                                                <span>Dispatch point</span>
                                                <strong>{routePointReady ? 'Ready' : 'Pending'}</strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="admin-sidebar-card">
                                        <div className="admin-sidebar-header">
                                            <h3>Live summary</h3>
                                        </div>
                                        <div className="admin-review-grid">
                                            <div className="admin-review-item">
                                                <span>Address</span>
                                                <strong>{formValues.address.trim() || 'Not entered yet'}</strong>
                                            </div>
                                            <div className="admin-review-item">
                                                <span>Attachment</span>
                                                <strong>{file ? 'File attached' : 'Optional / none'}</strong>
                                            </div>
                                            <div className="admin-review-item">
                                                <span>Selected point</span>
                                                <strong>{formValues.location || 'Not selected yet'}</strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="admin-sidebar-card">
                                        <div className="admin-sidebar-header">
                                            <h3>Before you submit</h3>
                                        </div>
                                        <div className="admin-sidebar-checklist">
                                            {checklistItems.map((item) => (
                                                <div
                                                    key={item.label}
                                                    className={`admin-sidebar-check ${item.complete ? 'is-complete' : ''} ${item.optional ? 'is-optional' : ''}`}
                                                >
                                                    <i className={`bi ${item.complete ? 'bi-check-circle-fill' : item.optional ? 'bi-circle' : 'bi-dash-circle'}`}></i>
                                                    <span>{item.label}</span>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="admin-form-footer-note">
                                            <label>Noted by: <u>{notedByName}</u></label>
                                            <p className="text-muted">{notedByRole}</p>
                                        </div>
                                    </div>

                                    <div className="admin-sidebar-card admin-sidebar-actions">
                                        <button
                                            type="button"
                                            className="btn admin-form-button admin-form-button-clear"
                                            onClick={handleClearForm}
                                        >
                                            <i className="fas fa-trash-alt me-2"></i>
                                            Clear form
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn admin-form-button admin-form-button-submit"
                                        >
                                            <i className="fas fa-paper-plane me-2"></i>
                                            Submit Report
                                        </button>
                                    </div>
                                </aside>
                            </div>
                        </form>
                    </div>
                </section>
            </div>
            {showLocationPicker && (
                <ReportLocationPicker
                    value={formValues.location}
                    onChange={handleLocationPick}
                    onClose={() => setShowLocationPicker(false)}
                />
            )}
        </div>
    );
};

export default Reporting;
