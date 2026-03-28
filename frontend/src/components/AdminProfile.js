import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { ToastContainer, toast } from 'react-toastify';
import defaultAvatar from '../assets/profile-picture.png';
import { apiUrl } from '../utils/api.js';
import './styles/AdminProfile.css';

const createProfileState = (user, fallbackRole = 'Administrator') => ({
    username: user?.username || '',
    contact: user?.contact_no || '',
    assignedArea: user?.assigned_area || '',
    roleLabel: user?.role === 'plumber' ? 'Plumber' : fallbackRole,
    accountStatus: user?.account_status || 'Active',
    lastActive: user?.last_active || null,
    password: ''
});

const formatLastActive = (value) => {
    if (!value) {
        return 'Not available';
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return 'Not available';
    }

    return parsed.toLocaleString();
};

const AdminProfile = ({ currentUser, onUserUpdate }) => {
    const [profile, setProfile] = useState(createProfileState(currentUser));
    const [savedProfile, setSavedProfile] = useState(createProfileState(currentUser));
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [showPasswordField, setShowPasswordField] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setIsLoading(true);
                const response = await fetch(apiUrl('/api/me'), {
                    credentials: 'include'
                });

                if (!response.ok) {
                    throw new Error('Failed to load account profile');
                }

                const data = await response.json();
                const nextProfile = createProfileState(data.user || currentUser);
                setProfile(nextProfile);
                setSavedProfile(nextProfile);
                setError('');
            } catch (fetchError) {
                console.error('Error fetching admin profile:', fetchError);
                setError(fetchError.message || 'Failed to load account profile');
            } finally {
                setIsLoading(false);
            }
        };

        fetchProfile();
    }, [currentUser]);

    const summaryItems = useMemo(
        () => [
            { label: 'Username', value: profile.username || 'Not set' },
            { label: 'Status', value: profile.accountStatus || 'Active' },
            { label: 'Last active', value: formatLastActive(profile.lastActive) }
        ],
        [profile.accountStatus, profile.lastActive, profile.username]
    );

    const handleFieldChange = (field, value) => {
        setProfile((previous) => ({
            ...previous,
            [field]: value
        }));
    };

    const handleCancel = () => {
        setProfile(savedProfile);
        setIsEditing(false);
        setShowPasswordField(false);
        setError('');
    };

    const handlePrimaryAction = async () => {
        if (!isEditing) {
            setIsEditing(true);
            return;
        }

        if (!profile.username.trim()) {
            setError('Username is required');
            return;
        }

        setIsSaving(true);

        try {
            const response = await fetch(apiUrl('/api/me/profile'), {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    username: profile.username,
                    password: profile.password,
                    contactNo: profile.contact,
                    assignedArea: profile.assignedArea
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to update account profile');
            }

            const updatedProfile = createProfileState(data.user, 'Administrator');
            setProfile(updatedProfile);
            setSavedProfile(updatedProfile);
            setIsEditing(false);
            setShowPasswordField(false);
            setError('');
            onUserUpdate?.(data.user);
            toast.success('Account profile updated successfully');
        } catch (saveError) {
            console.error('Error updating admin profile:', saveError);
            setError(saveError.message || 'Failed to update account profile');
            toast.error(saveError.message || 'Failed to update account profile');
        } finally {
            setIsSaving(false);
        }
    };

    const handlePasswordToggle = () => {
        setShowPasswordField((previous) => !previous);
        setIsEditing(true);

        if (showPasswordField) {
            setProfile((previous) => ({
                ...previous,
                password: ''
            }));
        }
    };

    if (isLoading) {
        return (
            <div className="admin-profile-page">
                <div className="admin-profile-loading">
                    <Spinner animation="border" variant="primary" />
                    <p>Loading account profile...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-profile-page">
            <ToastContainer position="top-right" autoClose={2600} hideProgressBar />

            <div className="admin-profile-shell">
                <header className="admin-profile-header">
                    <div>
                        <span className="admin-profile-kicker">Account settings</span>
                        <h1>Admin Profile</h1>
                        <p>Edit your account details and keep your reporting identity up to date.</p>
                    </div>
                    <span className="admin-profile-badge">{profile.roleLabel}</span>
                </header>

                {error && (
                    <Alert variant="danger" className="admin-profile-alert">
                        {error}
                    </Alert>
                )}

                <section className="admin-profile-summary">
                    {summaryItems.map((item) => (
                        <article key={item.label} className="admin-profile-summary-card">
                            <span>{item.label}</span>
                            <strong>{item.value}</strong>
                        </article>
                    ))}
                </section>

                <section className="admin-profile-workspace">
                    <article className="admin-profile-card admin-profile-hero">
                        <div className="admin-profile-avatar-wrap">
                            <img src={defaultAvatar} alt="Admin profile" className="admin-profile-avatar" />
                        </div>
                        <strong className="admin-profile-name">{profile.username || 'Administrator'}</strong>
                        <div className="admin-profile-meta">
                            <span className="admin-profile-pill">{profile.roleLabel}</span>
                            <span className="admin-profile-pill is-status">{profile.accountStatus}</span>
                        </div>
                        <div className="admin-profile-hero-details">
                            <div>
                                <span>Contact</span>
                                <strong>{profile.contact || 'Not available'}</strong>
                            </div>
                            <div>
                                <span>Assigned area</span>
                                <strong>{profile.assignedArea || 'Not set'}</strong>
                            </div>
                        </div>
                    </article>

                    <article className="admin-profile-card admin-profile-details">
                        <div className="admin-profile-section-header">
                            <div>
                                <h2>Editable account fields</h2>
                                <p>Changes here update the live account record used across the admin workflow.</p>
                            </div>
                        </div>

                        <div className="admin-profile-grid">
                            <label className="admin-profile-field">
                                <span>Username</span>
                                <input
                                    type="text"
                                    value={profile.username}
                                    onChange={(event) => handleFieldChange('username', event.target.value)}
                                    readOnly={!isEditing}
                                    className={isEditing ? 'is-editing' : ''}
                                    placeholder="Enter your username"
                                />
                            </label>

                            <label className="admin-profile-field">
                                <span>Contact number</span>
                                <input
                                    type="text"
                                    value={profile.contact}
                                    onChange={(event) => handleFieldChange('contact', event.target.value)}
                                    readOnly={!isEditing}
                                    className={isEditing ? 'is-editing' : ''}
                                    placeholder="Enter your contact number"
                                />
                            </label>

                            <label className="admin-profile-field admin-profile-field-wide">
                                <span>Assigned area / title</span>
                                <input
                                    type="text"
                                    value={profile.assignedArea}
                                    onChange={(event) => handleFieldChange('assignedArea', event.target.value)}
                                    readOnly={!isEditing}
                                    className={isEditing ? 'is-editing' : ''}
                                    placeholder="Enter your assigned area or title"
                                />
                            </label>

                            {showPasswordField && (
                                <label className="admin-profile-field admin-profile-field-wide">
                                    <span>New password</span>
                                    <input
                                        type="password"
                                        value={profile.password}
                                        onChange={(event) => handleFieldChange('password', event.target.value)}
                                        className="is-editing"
                                        placeholder="Enter a new password"
                                    />
                                </label>
                            )}
                        </div>

                        <div className="admin-profile-actions">
                            <button
                                type="button"
                                className="admin-profile-primary"
                                onClick={handlePrimaryAction}
                                disabled={isSaving}
                            >
                                {isSaving ? 'Saving...' : isEditing ? 'Save Profile' : 'Edit Profile'}
                            </button>
                            <button
                                type="button"
                                className="admin-profile-secondary"
                                onClick={handlePasswordToggle}
                            >
                                {showPasswordField ? 'Hide Password' : 'Change Password'}
                            </button>
                            {isEditing && (
                                <button
                                    type="button"
                                    className="admin-profile-tertiary"
                                    onClick={handleCancel}
                                    disabled={isSaving}
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </article>
                </section>
            </div>
        </div>
    );
};

export default AdminProfile;
