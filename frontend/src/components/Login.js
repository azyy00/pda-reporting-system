import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import '../components/Login.css'; // Import the custom CSS file
import loginLogo from '../assets/login_logo.png'; // Adjust the import path

const Login = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();

    const handleRoleSelect = (selectedRole) => {
        setRole(selectedRole);
        setError(''); // Clear any previous errors
    };

    const validateForm = () => {
        if (!role) {
            setError('Please select a role');
            return false;
        }
        if (!username.trim()) {
            setError('Username is required');
            return false;
        }
        if (!password) {
            setError('Password is required');
            return false;
        }
        return true;
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');

        if (!validateForm()) {
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch('http://localhost:5000/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, role }),
            });

            const data = await response.json();
            if (response.ok) {
                // Save the complete user data including ID
                localStorage.setItem('user', JSON.stringify(data.user));

                // Call onLogin with the role
                onLogin(role);
                
                // Redirect based on role
                navigate(role === 'admin' ? '/admin' : '/plumber');
            } else {
                setError(data.message);
            }
        } catch (error) {
            console.error('Error during login:', error);
            setError('Failed to login. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-container">
            <div className="login-wrapper">
                <div className="login-card card">
                    <div className="card-body">
                        {/* Logo Section */}
                        <div className="text-center mb-3">
                            <img 
                                src={loginLogo} 
                                alt="PDA Login" 
                                className="login-image"
                                aria-label="PDA Logo"
                            />
                        </div>

                        {/* Title Section */}
                        <h1 className="text-center mb-3 login-title">Welcome Back</h1>
                        <p className="text-center text-muted mb-4">Please select your role and login to continue</p>

                        {/* Error Message */}
                        {error && (
                            <div className="alert alert-danger d-flex align-items-center" role="alert">
                                <i className="bi bi-exclamation-circle-fill me-2"></i>
                                {error}
                            </div>
                        )}

                        {/* Role Selection */}
                        <div className="text-center mb-4">
                            <label className="form-label d-block mb-3">Select Your Role</label>
                            <div className="role-buttons">
                                <button
                                    type="button"
                                    className={`btn btn-role ${role === 'admin' ? 'active' : ''}`}
                                    onClick={() => handleRoleSelect('admin')}
                                    aria-pressed={role === 'admin'}
                                >
                                    <i className="bi bi-person-workspace me-2"></i>
                                    Admin
                                </button>
                                <span className="mx-3 text-muted">or</span>
                                <button
                                    type="button"
                                    className={`btn btn-role ${role === 'plumber' ? 'active' : ''}`}
                                    onClick={() => handleRoleSelect('plumber')}
                                    aria-pressed={role === 'plumber'}
                                >
                                    <i className="bi bi-tools me-2"></i>
                                    Plumber
                                </button>
                            </div>
                        </div>

                        {/* Login Form */}
                        <form onSubmit={handleLogin} noValidate>
                            <div className="mb-3">
                                <label htmlFor="username" className="form-label">
                                    <i className="bi bi-person me-2"></i>
                                    Username
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    id="username"
                                    placeholder="Enter your username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                    disabled={isLoading}
                                    aria-label="Username"
                                />
                            </div>

                            <div className="mb-4">
                                <label htmlFor="password" className="form-label">
                                    <i className="bi bi-lock me-2"></i>
                                    Password
                                </label>
                                <div className="position-relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        className="form-control"
                                        id="password"
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        disabled={isLoading}
                                        aria-label="Password"
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                    >
                                        <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                                    </button>
                                </div>
                            </div>

                            <button 
                                type="submit" 
                                className="btn btn-primary w-100 py-2 mb-3"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                        Logging in...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-box-arrow-in-right me-2"></i>
                                        Login
                                    </>
                                )}
                            </button>
                        </form>

                        {/* Help Text */}
                        <p className="text-center text-muted small mt-3">
                            Having trouble logging in? Contact support
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
