import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getAuthToken, getRefreshToken, setAuthToken, setRefreshToken, clearTokens } from './tokenStore';

const isProduction = process.env.NODE_ENV === 'production';
let baseURL = isProduction
  ? 'https://api.theties.app/api/v1'
  : 'http://localhost:3002/api/v1';

// Resolve the computer’s IP for API calls on physical devices or emulators (only in development)
if (!isProduction) {
  const expoConfig = Constants.expoConfig;
  if (expoConfig) {
    const hostUri = expoConfig.hostUri; // e.g. "192.168.1.10:8081"
    if (hostUri) {
      const hostIp = hostUri.split(':')[0];
      baseURL = `http://${hostIp}:3002/api/v1`;
    } else if ((expoConfig as any).debuggerHost) {
      // Fallback to debuggerHost (e.g. "192.168.1.10:19000")
      const debuggerIp = (expoConfig as any).debuggerHost.split(':')[0];
      baseURL = `http://${debuggerIp}:3002/api/v1`;
    }
  } else if (Platform.OS === 'android') {
    // Android emulator uses 10.0.2.2 to reach host machine localhost
    baseURL = 'http://10.0.2.2:3002/api/v1';
  }
}

console.log('[API] Configured baseURL:', baseURL);

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to add JWT to requests
api.interceptors.request.use(async (config) => {
  const token = await getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor to handle token refresh on 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error is 401 and request has not been retried yet
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = await getRefreshToken();

      if (refreshToken) {
        try {
          // Attempt to refresh access token using refresh_token endpoint
          const res = await axios.post(`${baseURL}/auth/refresh`, {
            refresh_token: refreshToken
          });

          if (res.data?.token) {
            const newToken = res.data.token;
            await setAuthToken(newToken);

            // Update authorization header on the original request
            originalRequest.headers.Authorization = `Bearer ${newToken}`;

            // Retry request
            return api(originalRequest);
          }
        } catch (refreshError) {
          console.error('Failed to refresh authentication token:', refreshError);
          await clearTokens();
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
