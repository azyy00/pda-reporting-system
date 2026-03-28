const normalizeBaseUrl = (value) => String(value || '').trim().replace(/\/$/, '');

export const getApiBaseUrl = () => {
    const envBaseUrl = normalizeBaseUrl(process.env.REACT_APP_API_BASE_URL);
    if (envBaseUrl) {
        return envBaseUrl;
    }

    if (
        typeof window !== 'undefined' &&
        ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ) {
        return 'http://localhost:5000';
    }

    return '';
};

export const apiUrl = (path = '') => {
    if (/^https?:\/\//i.test(path)) {
        return path;
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${getApiBaseUrl()}${normalizedPath}`;
};
