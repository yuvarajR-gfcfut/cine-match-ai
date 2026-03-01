import axios from 'axios';
import { mockLogin, mockRegister, mockGetReviews, mockPostReview, mockGetMovies } from './utils/mockAuth';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add a request interceptor to include the auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Add a response interceptor to handle 401s (auth expiry)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Switch to real backend API
export const login = (email, password) => api.post('/auth/login', { email, password });
export const register = (name, email, password) => api.post('/auth/register', { name, email, password });
export const getReviews = (movieId) => api.get(`/reviews/movie/${movieId}`);
export const postReview = (movieId, rating, text) => api.post('/reviews', { movie_id: movieId, rating, text });

export const getMovies = () => api.get('/movies');
export const getMovie = (id) => api.get(`/movies/${id}`);
export const getInsights = () => api.get('/insights');
export const getRecommendations = (userId) => api.get(`/recommendations/${userId}`);
export const getRelatedMovies = (movieId) => api.get(`/movies/${movieId}/recommendations`);

export default api;
