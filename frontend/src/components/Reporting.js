import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // Import useNavigate for navigation
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/R.css'; // Updated import path
import './Map.js';
import ReportNav from './ReportNav.js';

const initialValues = {
    clientName: "",
    date: "",
    address: "",
    mobileNumber: "",
    description: "",
    service: "",
    location: ""
};

const Reporting = ({ onLogout }) => {
    const [formValues, setFormValues] = useState(initialValues);
    const [formErrors, setFormErrors] = useState({});
    const [isSubmit, setIsSubmit] = useState(false);
    const [file, setFile] = useState(null); // Define file state
    const [reports, setReports] = useState([]); // State to manage the list of reports

    const navigate = useNavigate(); // Initialize useNavigate

    const addressToLocation = {
        "Isang Cusina": { lat: 13.700180417677439, lng: 123.48794953736363 },
        "Jollibee": { lat: 13.698309, lng: 123.489842 },
        "Paborito": { lat: 13.6998, lng: 123.4901 },
        "Macdo": { lat: 13.6967, lng: 123.4865 },
        "Graceland": { lat: 13.6981, lng: 123.4908 },
        "101": { lat: 13.6968, lng: 123.4903 },
        "LCC": { lat: 13.6981, lng: 123.4889 },
        "GCC": { lat: 13.69918264245446, lng: 123.48871985313026 },
        "Prime 1": { lat: 13.69814519585813, lng: 123.48964060036022 },
        "Central Elemetary School": { lat: 13.6960, lng: 123.4871 },
        "Partido State University": { lat: 13.6974, lng: 123.4823 },
    };

    useEffect(() => {
        // Fetch reports from the database
        const fetchReports = async () => {
            try {
                const response = await fetch('http://localhost:5000/api/reports');
                if (response.ok) {
                    const data = await response.json();
                    setReports(data);
                } else {
                    console.error('Error fetching reports:', response.statusText);
                }
            } catch (error) {
                console.error('Error fetching reports:', error);
            }
        };

        fetchReports();
    }, []);

    const handleRadioChange = (e) => {
        const {value} = e.target;
        setFormValues({...formValues, service:value});
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        const newFormValues = { ...formValues, [name]: value };
        if (name === "address" && addressToLocation[value]) {
            const { lat, lng } = addressToLocation[value];
            newFormValues.location = `${lat}, ${lng}`;
        }
        setFormValues(newFormValues);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errors = validate(formValues);
        setFormErrors(errors);
        setIsSubmit(true);
        
        if (Object.keys(errors).length === 0) {
            try {
                const formData = new FormData();
                formData.append('clientName', formValues.clientName);
                formData.append('date', formValues.date);
                formData.append('address', formValues.address);
                formData.append('mobileNumber', formValues.mobileNumber);
                formData.append('description', formValues.description);
                formData.append('service', formValues.service);
                formData.append('location', formValues.location);
                if (file) {
                    formData.append('file', file);
                }
                
                const response = await fetch('http://localhost:5000/api/report', {
                    method: 'POST',
                    body: formData,
                });
                
                if (response.ok) {
                    const responseData = await response.json();
                    console.log('Form submitted successfully:', responseData);
                    setReports([...reports, { ...formValues, file, id: responseData.insertId, status: 'Pending' }]);
                    setFormValues(initialValues);
                    setFile(null);
                    
                    // Show success notification
                    toast.success('🎉 Report submitted successfully!', {
                        position: "top-right",
                        autoClose: 3000,
                        hideProgressBar: false,
                        closeOnClick: true,
                        pauseOnHover: true,
                        draggable: true,
                        progress: undefined,
                    });
                } else {
                    const errorData = await response.json();
                    console.error('Error submitting form:', errorData.message);
                    
                    // Show error notification
                    toast.error('❌ Error submitting report. Please try again.', {
                        position: "top-right",
                        autoClose: 3000,
                        hideProgressBar: false,
                        closeOnClick: true,
                        pauseOnHover: true,
                        draggable: true,
                        progress: undefined,
                    });
                }
            } catch (error) {
                console.error('Error submitting form:', error);
                // Show error notification
                toast.error('❌ Network error. Please check your connection.', {
                    position: "top-right",
                    autoClose: 3000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                });
            }
        } else {
            // Show validation error notification
            toast.warn('⚠️ Please fill in all required fields correctly.', {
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

    const fetchReportDetails = async (reportId) => {
        console.log(`Fetching report details for ID: ${reportId}`); // Debugging information
        try {
            const response = await fetch(`http://localhost:5000/api/reports/${reportId}`);
            if (response.ok) {
                const report = await response.json();
                console.log('Report details:', report); // Debugging information
                return report;
            } else if (response.status === 404) {
                console.error('Report not found');
                alert('Report not found');
            } else {
                console.error('Error fetching report details:', response.statusText);
            }
        } catch (error) {
            console.error('Error fetching report details:', error);
        }
        return null;
    };

    const handleView = async (report) => {
        const reportDetails = await fetchReportDetails(report.id);
        if (reportDetails && reportDetails.location) {
            const location = reportDetails.location;
            navigate('/map', { 
                state: { 
                    location,
                    reportId: report.id
                } 
            });
        } else {
            console.error('No location found in report details');
            alert('No location found in report details');
        }
    };

    const handleApprove = async (reportId) => {
        try {
            const response = await fetch(`http://localhost:5000/api/report/${reportId}/approve`, {
                method: 'POST',
            });

            if (response.ok) {
                // Remove the report from the local state
                setReports(reports.filter(report => report.id !== reportId));
                // Show success message
                alert('Report approved successfully');
            } else {
                const errorData = await response.json();
                throw new Error(errorData.message);
            }
        } catch (error) {
            console.error('Error approving report:', error);
            alert('Error approving report: ' + error.message);
        }
    };

    useEffect(() => {
        if (Object.keys(formErrors).length === 0 && isSubmit) {
            console.log(formValues);
            console.log(file);
        }
    }, [formErrors, formValues, isSubmit, file]);

    const validate = (values) => {
        const errors = {};
        if (!values.clientName) {
            errors.clientName = "Client Name is required";
        }
        if (!values.date) {
            errors.date = "Date is required";
        }
        if (!values.address) {
            errors.address = "Address is required";
        }
        if (!values.mobileNumber) {
            errors.mobileNumber = "Mobile Number is required";
        } else if (isNaN(values.mobileNumber)) {
            errors.mobileNumber = "Only use number";
        } else if (values.mobileNumber.length < 10) {
            errors.mobileNumber = "Number more than 10";
        } else if (values.mobileNumber.length > 12) {
            errors.mobileNumber = "Number cannot exceed than 11";
        }
        if (!values.description) {
            errors.description = "Describe the Incident";
        }
        if (!values.service) {
            errors.service = "Specify the service";
        }
        return errors;
    };

    return (
        <div className="d-flex">
            <ReportNav />
            <div className="container mt-4" style={{ marginLeft: '250px', width: 'calc(100% - 250px)' }}>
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
                <div className="row justify-content-center">
                    <div className="col-12 col-lg-8">
                        <div className="shadow p-4 border rounded bg-white maintenance-order-container">
                            <div className="text-center mb-4">
                                <div className="maintenance-icon">
                                    <i className="fas fa-tools fa-2x text-primary"></i>
                                </div>
                                <h2 className="text-primary">Maintenance Order Form</h2>
                                <p className="text-muted">Please fill in all required fields marked with *</p>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="row">
                                    <div className="col-md-6 mb-3">
                                        <label className={`form-label fw-bold ${formErrors.clientName ? 'text-danger' : ''}`}>
                                            Client Name *
                                        </label>
                                        <input 
                                            type="text" 
                                            className={`form-control form-control-lg ${formErrors.clientName ? 'is-invalid' : ''}`} 
                                            name="clientName"
                                            value={formValues.clientName}
                                            onChange={handleChange}
                                            placeholder="Enter client name"
                                            style={{ 
                                                border: '2px solid #dee2e6',
                                                borderRadius: '8px',
                                                padding: '12px'
                                            }}
                                        />
                                        {formErrors.clientName && 
                                            <div className='invalid-feedback d-block'>
                                                <i className="fas fa-exclamation-circle me-1"></i>
                                                {formErrors.clientName}
                                            </div>
                                        }
                                    </div>

                                    <div className="col-md-6 mb-3">
                                        <label className={`form-label fw-bold ${formErrors.date ? 'text-danger' : ''}`}>
                                            Date *
                                        </label>
                                        <input 
                                            type="date" 
                                            className={`form-control form-control-lg ${formErrors.date ? 'is-invalid' : ''}`} 
                                            name="date"
                                            value={formValues.date}
                                            onChange={handleChange}
                                            style={{ 
                                                border: '2px solid #dee2e6',
                                                borderRadius: '8px',
                                                padding: '12px'
                                            }}
                                        />
                                        {formErrors.date && 
                                            <div className='invalid-feedback d-block'>
                                                <i className="fas fa-exclamation-circle me-1"></i>
                                                {formErrors.date}
                                            </div>
                                        }
                                    </div>
                                </div>
                                <div className="row">
                                    <div className="col-md-6 mb-3">
                                        <label className={`form-label fw-bold ${formErrors.address ? 'text-danger' : ''}`}>Complete Address:</label>
                                        <input 
                                            type="text" 
                                            className={`form-control form-control-lg ${formErrors.address ? 'is-invalid' : ''}`}  
                                            name="address"
                                            value={formValues.address}
                                            onChange={handleChange}
                                            style={{ 
                                                border: '2px solid #dee2e6',
                                                borderRadius: '8px',
                                                padding: '12px'
                                            }}
                                        />
                                        {formErrors.address && <div className='invalid-feedback'>{formErrors.address}</div>}
                                    </div>
                                    <div className="col-md-6 mb-3">
                                        <label className={`form-label fw-bold ${formErrors.mobileNumber ? 'text-danger' : ''}`}>Mobile No.:</label>
                                        <input 
                                            type="text" 
                                            className={`form-control form-control-lg ${formErrors.mobileNumber ? 'is-invalid' : ''}`}   
                                            name="mobileNumber"
                                            value={formValues.mobileNumber}
                                            onChange={handleChange}
                                            style={{ 
                                                border: '2px solid #dee2e6',
                                                borderRadius: '8px',
                                                padding: '12px'
                                            }}
                                        />
                                        {formErrors.mobileNumber && <div className='invalid-feedback'>{formErrors.mobileNumber}</div>}
                                    </div>
                                </div>
                                <div className="mb-3">
                                    <label className={`form-label fw-bold ${formErrors.description ? 'text-danger' : ''}`}>Description of the Incident:</label>
                                    <textarea 
                                        className={`form-control form-control-lg ${formErrors.description ? 'is-invalid' : ''}`}
                                        name="description"
                                        value={formValues.description}
                                        onChange={handleChange}
                                        style={{ 
                                            border: '2px solid #dee2e6',
                                            borderRadius: '8px',
                                            padding: '12px'
                                        }}
                                    ></textarea>
                                    {formErrors.description && <div className='invalid-feedback'>{formErrors.description}</div>}
                                </div>
                                <fieldset className="mb-4 p-3 rounded" style={{ backgroundColor: '#f8f9fa' }}>
                                    <legend className="fw-bold text-primary">Nature of Service *</legend>
                                    <div className="d-flex flex-wrap gap-4">
                                        {[
                                            { value: 'transmissionLine', label: 'Transmission Line' },
                                            { value: 'distributionLine', label: 'Distribution Line' },
                                            { value: 'leakRepair', label: 'Leak Repair' },
                                            { value: 'other', label: 'Other' }
                                        ].map((option) => (
                                            <div className="form-check" key={option.value}>
                                                <input 
                                                    className="form-check-input"
                                                    type="radio"
                                                    value={option.value}
                                                    checked={formValues.service === option.value}
                                                    onChange={handleRadioChange}
                                                    id={option.value}
                                                />
                                                <label className="form-check-label" htmlFor={option.value}>
                                                    {option.label}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                    {formValues.service === 'other' && (
                                        <input 
                                            type="text" 
                                            className="form-control mt-2"
                                            placeholder="Please specify"
                                            style={{ 
                                                border: '2px solid #dee2e6',
                                                borderRadius: '8px',
                                                padding: '12px'
                                            }}
                                        />
                                    )}
                                </fieldset>
                                <div className="row mb-3">
                                    <div className="col-md-6">
                                        <label className="form-label">Location:</label>
                                        <input 
                                            type="text" 
                                            className="form-control" 
                                            name="location"
                                            value={formValues.location}
                                            readOnly 
                                            style={{ border: '1px solid gray' }}
                                        />
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label">Attach File:</label>
                                        <input 
                                            type="file" 
                                            className="form-control" 
                                            name="file"
                                            accept=".jpeg,.png"
                                            onChange={(e) => setFile(e.target.files[0])}
                                            style={{ border: '1px solid gray' }}
                                        />
                                    </div>
                                </div>
                                <div className="mb-3">
                                    <label>Noted by: <u>Anthony Caracas</u></label>
                                    <p className="text-muted">Engineer</p>
                                </div>
                                <div className="d-flex justify-content-between mt-4">
                                    <button 
                                        type="button" 
                                        className="btn btn-danger btn-lg px-4"
                                        onClick={() => setFormValues(initialValues)}
                                    >
                                        <i className="fas fa-trash-alt me-2"></i>
                                        Clear Form
                                    </button>
                                    <button 
                                        type="submit" 
                                        className="btn btn-primary btn-lg px-5"
                                    >
                                        <i className="fas fa-paper-plane me-2"></i>
                                        Submit Report
                                    </button>
                                </div>
                                {Object.keys(formErrors).length === 0 && isSubmit && (
                                    <div className='alert alert-success mt-3' role="alert">
                                        <i className="fas fa-check-circle me-2"></i>
                                        Report submitted successfully!
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Reporting;


