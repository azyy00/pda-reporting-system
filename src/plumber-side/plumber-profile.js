import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import defaultAvatar from '../assets/profile-picture.png';
import './styles/plumber-profile.css';

const PlumberProfile = () => {
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [profile, setProfile] = useState({
        name: '',
        password: '',
        email: '',
        contact: '',
        address: 'Goa, Camarines Sur',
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
        const fetchUsername = async () => {
            try {
                const userData = localStorage.getItem('user');
                if (!userData) {
                    throw new Error('User data not found');
                }

                const user = JSON.parse(userData);
                if (!user.id) {
                    throw new Error('User ID not found');
                }

                setIsLoading(true);
                const response = await fetch(`http://localhost:5000/api/plumbers/${user.id}/username`);
                
                if (!response.ok) {
                    throw new Error(response.status === 404 ? 'User not found' : 'Failed to fetch profile');
                }

                const data = await response.json();
                setProfile(prev => ({
                    ...prev,
                    name: data.username || user.username || 'Unknown'
                }));

            } catch (err) {
                console.error('Error fetching profile:', err);
                toast.error(err.message || 'Failed to load profile');
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchUsername();
    }, []);

    const handleEdit = async () => {
        if (isEditing) {
            setIsSaving(true);
            try {
                const userId = JSON.parse(localStorage.getItem('user')).id;
                const response = await fetch(`http://localhost:5000/api/plumbers/${userId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        username: profile.name,
                        password: profile.password
                    })
                });

                if (!response.ok) {
                    throw new Error('Failed to update profile');
                }

                localStorage.setItem('username', profile.name);
                setIsEditing(false);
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

    if (isLoading) {
        return (
            <div className="loading-container">
                <Spinner animation="border" variant="primary" />
                <p>Loading profile...</p>
            </div>
        );
    }

    return (
        
        <div className="profile-page">
            {error && (
                <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <Alert variant="danger" className="m-2">{error}</Alert>
                </motion.div>
            )}

            <motion.div 
                className="profile-container mobile-friendly"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                <motion.div 
                    className="profile-header compact"
                    variants={headerVariants}
                >
                    <div className="avatar-wrapper">
                        <img src={defaultAvatar} alt="Profile" className="profile-avatar mobile" />
                    </div>
                    
                    <motion.input 
                        type="text"
                        value={profile.name}
                        onChange={(e) => setProfile(prev => ({...prev, name: e.target.value}))}
                        readOnly={!isEditing}
                        className={isEditing ? "profile-name-input" : "profile-name"}
                        whileFocus={{ scale: 1.02 }}
                    />
                    
                    <div className="profile-meta">
                        <span className="profile-role">
                            <i className="bi bi-person-badge"></i>
                            {profile.role}
                        </span>
                        <span className="profile-status">
                            <i className="bi bi-circle-fill status-indicator"></i>
                            Active
                        </span>
                    </div>
                </motion.div>

                <motion.section 
                    className="info-section"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                >
                    <div className="section-header">
                        <h2>Personal Information</h2>
                        <motion.button 
                            type="button"
                            className={`edit-button ${isEditing ? 'saving' : ''}`}
                            onClick={handleEdit}
                            disabled={isSaving}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            <i className={`bi bi-${isEditing ? 'check-lg' : 'pencil'}`}></i>
                            {isSaving ? 'Saving...' : isEditing ? 'Save' : 'Edit'}
                        </motion.button>
                    </div>

                    <AnimatePresence>
                        <div className="info-grid">
                            {renderInput('name', 'Username', 'person')}
                            {renderInput('password', 'Password', 'key', 'password')}
                        </div>
                    </AnimatePresence>
                </motion.section>
            </motion.div>
        </div>
    );
};

export default PlumberProfile;