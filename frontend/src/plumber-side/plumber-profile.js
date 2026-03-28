import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import defaultAvatar from '../assets/profile-picture.png';
import { apiUrl } from '../utils/api.js';
import './styles/plumber-profile.css';

const PlumberProfile = ({ currentUser, onUserUpdate }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [showPasswordField, setShowPasswordField] = useState(false);
    const [error, setError] = useState('');
    const [profile, setProfile] = useState({
        name: '',
        password: '',
        email: '',
        contact: '',
        address: '',
        role: 'Plumber',
        lastActive: new Date().toISOString()
    });

    // Animations
    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } }
    };

    const headerVariants = {
        hidden: { opacity: 0, y: -20 },
        visible: { opacity: 1, y: 0, transition: { delay: 0.2, duration: 0.3 } }
    };

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setIsLoading(true);
                const response = await fetch(apiUrl('/api/me'), {
                    credentials: 'include'
                });
                
                if (!response.ok) {
                    throw new Error(response.status === 404 ? 'User not found' : 'Failed to fetch profile');
                }

                const data = await response.json();
                const user = data.user || currentUser;
                setProfile(prev => ({
                    ...prev,
                    name: user?.username || 'Unknown',
                    password: '',
                    contact: user?.contact_no || '',
                    address: user?.assigned_area || '',
                    role: user?.role === 'admin' ? 'Admin' : 'Plumber',
                    lastActive: user?.last_active || prev.lastActive
                }));
                setError('');

            } catch (err) {
                console.error('Error fetching profile:', err);
                toast.error(err.message || 'Failed to load profile');
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchProfile();
    }, [currentUser]);

    const handleEdit = async () => {
        if (isEditing) {
            setIsSaving(true);
            try {
                const response = await fetch(apiUrl('/api/me/profile'), {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ 
                        username: profile.name,
                        password: profile.password,
                        contactNo: profile.contact,
                        assignedArea: profile.address
                    })
                });

                if (!response.ok) {
                    throw new Error('Failed to update profile');
                }

                const data = await response.json();
                const updatedUser = data.user;

                setProfile(prev => ({
                    ...prev,
                    name: updatedUser?.username || prev.name,
                    password: '',
                    contact: updatedUser?.contact_no || '',
                    address: updatedUser?.assigned_area || '',
                    lastActive: updatedUser?.last_active || prev.lastActive
                }));
                onUserUpdate?.(updatedUser);
                setIsEditing(false);
                setShowPasswordField(false);
                toast.success('Profile updated successfully!');
            } catch (err) {
                toast.error(err.message || 'Failed to save changes');
                setError(err.message);
            } finally {
                setIsSaving(false);
            }
        } else {
            setIsEditing(true);
        }
    };

    const handlePasswordAction = () => {
        if (!showPasswordField) {
            setProfile(prev => ({ ...prev, password: '' }));
        }
        setShowPasswordField((prev) => !prev);
        setIsEditing(true);
    };

    const renderInput = (field, label, icon, type = 'text') => (
        <motion.div 
            className="info-item"
            initial={isEditing ? { scale: 0.95, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
        >
            <label>
                <i className={`bi bi-${icon}`}></i>
                {label}
            </label>
            <div className="input-wrapper">
                <input 
                    type={type}
                    value={profile[field]}
                    onChange={(e) => setProfile(prev => ({...prev, [field]: e.target.value}))}
                    readOnly={!isEditing}
                    className={!isEditing ? 'readonly-input' : 'editable-input'}
                    placeholder={`Enter your ${label.toLowerCase()}`}
                    aria-label={label}
                />
                {isEditing && field === 'password' && (
                    <i className="bi bi-eye-slash password-toggle"></i>
                )}
            </div>
        </motion.div>
    );

    const renderStaticField = (label, value, icon) => (
        <motion.div
            className="info-item static-item"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
        >
            <label>
                <i className={`bi bi-${icon}`}></i>
                {label}
            </label>
            <div className="info-static-value">{value}</div>
        </motion.div>
    );

    const profileStatusLabel = currentUser?.account_status || 'Active';

    if (isLoading) {
        return (
            <div className="plumber-screen profile-page plumber-profile-screen">
                <div className="plumber-loading-card loading-container">
                    <Spinner animation="border" variant="primary" />
                    <p>Loading profile...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="plumber-screen profile-page plumber-profile-screen">
            <div className="plumber-profile-shell">
                {error && (
                    <motion.div 
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <Alert variant="danger" className="m-2">{error}</Alert>
                    </motion.div>
                )}

                <motion.div 
                    className="profile-container profile-card"
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                >
                    <motion.div 
                        className="profile-header"
                        variants={headerVariants}
                    >
                        <div className="avatar-wrapper">
                            <img src={defaultAvatar} alt="Profile" className="profile-avatar" />
                        </div>

                        <div className="profile-name">{profile.name || 'Unknown'}</div>

                        <div className="profile-meta">
                            <span className="profile-role">
                                <i className="bi bi-wrench-adjustable-circle"></i>
                                {profile.role}
                            </span>
                            <span className="profile-status">
                                <i className="bi bi-circle-fill status-indicator"></i>
                                {profileStatusLabel}
                            </span>
                        </div>
                    </motion.div>

                    <motion.section 
                        className="info-section"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                    >
                        <div className="section-header profile-section-header">
                            <div>
                                <h2>Personal Information</h2>
                            </div>
                        </div>

                        <AnimatePresence>
                            <div className="info-grid">
                                {renderInput('name', 'Username', 'person')}
                                {renderStaticField('Status', profileStatusLabel, 'shield-check')}
                                {renderInput('contact', 'Phone Number', 'telephone')}
                                {renderInput('address', 'Assigned Area', 'geo-alt')}
                                {showPasswordField && renderInput('password', 'Password', 'key', 'password')}
                            </div>
                        </AnimatePresence>

                        <div className="profile-actions">
                            <motion.button 
                                type="button"
                                className={`profile-primary-action ${isEditing ? 'saving' : ''}`}
                                onClick={handleEdit}
                                disabled={isSaving}
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                {isSaving ? 'Saving...' : isEditing ? 'Save Profile' : 'Edit Profile'}
                            </motion.button>

                            <motion.button
                                type="button"
                                className="profile-secondary-action"
                                onClick={handlePasswordAction}
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                {showPasswordField ? 'Hide Password' : 'Change Password'}
                            </motion.button>
                        </div>
                    </motion.section>
                </motion.div>
            </div>
        </div>
    );
};

export default PlumberProfile;
