import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

// リクエスト時にトークンを自動付与
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// 401 時に自動ログアウト
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API 関数
export const authApi = {
  register: (data: { email: string; password: string; name: string; role: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  acceptNda: () => api.post('/auth/nda-accept'),
};

export const tasksApi = {
  list: (params?: { status?: string; page?: number }) =>
    api.get('/tasks', { params }),
  get: (id: string) => api.get(`/tasks/${id}`),
  create: (data: { title: string; description: string; reward: number; deadline: string }) =>
    api.post('/tasks', data),
  accept: (id: string) => api.post(`/tasks/${id}/accept`),
  complete: (id: string) => api.post(`/tasks/${id}/complete`),
};

export const messagesApi = {
  list: (taskId: string) => api.get(`/messages/${taskId}`),
  send: (taskId: string, content: string) =>
    api.post(`/messages/${taskId}`, { content }),
  clientReply: (taskId: string, content: string) =>
    api.post(`/messages/${taskId}/client-reply`, { content }),
};

export const earningsApi = {
  list: () => api.get('/earnings'),
  requestPayout: () => api.post('/earnings/payout'),
};

export const submissionsApi = {
  list: (taskId: string) => api.get(`/submissions/${taskId}`),
  upload: (taskId: string, file: File, comment?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (comment) formData.append('comment', comment);
    return api.post(`/submissions/${taskId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
