import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000, // 10s timeout for tunnel latency
});

// Request interceptor — attach JWT token
api.interceptors.request.use(
    (config) => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user && user.token) {
            config.headers['Authorization'] = `Bearer ${user.token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor — handle network errors & backend downtime
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (!error.response) {
            // Network error — backend is down or unreachable
            const networkError = new Error(
                'Unable to connect to server. Please check if the backend is running.'
            );
            networkError.isNetworkError = true;
            return Promise.reject(networkError);
        }

        if (error.response.status === 401) {
            // Token expired or invalid — redirect to login
            const currentPath = window.location.pathname;
            if (currentPath !== '/login') {
                localStorage.removeItem('user');
                window.location.href = '/login';
            }
        }

        return Promise.reject(error);
    }
);

export default api;
