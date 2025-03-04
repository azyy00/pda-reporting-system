const corsConfig = {
    origin: [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://mysql-production-0302.up.railway.app',
        // Add other allowed origins as needed
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
    maxAge: 600 // 10 minutes
};

export default corsConfig;