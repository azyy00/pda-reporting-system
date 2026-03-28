export const isRemoteMedia = (value) => /^https?:\/\//i.test(String(value || '').trim());

export const isDataMedia = (value) => String(value || '').trim().startsWith('data:');

export const resolveMediaSource = (value, mimeType = 'image/jpeg') => {
    if (!value) {
        return null;
    }

    const normalizedValue = String(value).trim();

    if (!normalizedValue) {
        return null;
    }

    if (isDataMedia(normalizedValue) || isRemoteMedia(normalizedValue)) {
        return normalizedValue;
    }

    return `data:${mimeType};base64,${normalizedValue}`;
};
