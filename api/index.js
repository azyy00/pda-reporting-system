let appModulePromise = null;

const loadAppModule = async () => {
    if (!appModulePromise) {
        appModulePromise = import('../backend/server.js');
    }

    return appModulePromise;
};

export default async function handler(req, res) {
    try {
        const { default: app, initializeApp } = await loadAppModule();
        await initializeApp();
        return app(req, res);
    } catch (error) {
        console.error('Failed to initialize API handler:', error);
        return res.status(500).json({
            message: 'Failed to initialize API',
            error: error.message
        });
    }
}
