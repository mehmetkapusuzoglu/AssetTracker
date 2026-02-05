import axios, { AxiosInstance } from 'axios';

/**
 * API Client configuration
 */
export class ApiClient {
  private client: AxiosInstance;

  constructor(baseURL?: string) {
    // API URL configuration
    // Strategy: Always use Next.js API routes (same origin) unless explicitly set
    // This works in both development and production
    const getApiBaseUrl = (): string => {
      // If explicitly set via parameter, use it
      if (baseURL !== undefined) {
        return baseURL;
      }
      
      // If explicitly set via env, use it
      if (process.env.NEXT_PUBLIC_API_URL) {
        return process.env.NEXT_PUBLIC_API_URL;
      }
      
      // Always prefer same-origin (Next.js API routes) in browser
      // This works in both development and production
      if (typeof window !== 'undefined') {
        return ''; // Empty string = same origin (relative URLs)
      }
      
      // Server-side: use same origin
      return '';
    };

    const actualBaseURL = getApiBaseUrl();
    
    this.client = axios.create({
      baseURL: actualBaseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        // Dynamically determine baseURL for each request
        // This ensures we always use the correct URL even if module was loaded earlier
        const getApiBaseUrl = (): string => {
          // If explicitly set via env, use it
          if (process.env.NEXT_PUBLIC_API_URL) {
            return process.env.NEXT_PUBLIC_API_URL;
          }
          
          // Always prefer same-origin (Next.js API routes) in browser
          if (typeof window !== 'undefined') {
            return ''; // Empty string = same origin (relative URLs)
          }
          
          // Server-side: use same origin
          return '';
        };
        
        // Override baseURL if it's not explicitly set via constructor parameter
        if (!baseURL && !process.env.NEXT_PUBLIC_API_URL) {
          config.baseURL = getApiBaseUrl();
        }
        
        // Add auth token if available
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response.data,
      (error) => {
        // Handle errors
        return Promise.reject(error);
      }
    );
  }

  private getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  get<T = any>(url: string, config?: any): Promise<T> {
    return this.client.get(url, config);
  }

  post<T = any>(url: string, data?: any, config?: any): Promise<T> {
    return this.client.post(url, data, config);
  }

  patch<T = any>(url: string, data?: any, config?: any): Promise<T> {
    return this.client.patch(url, data, config);
  }

  delete<T = any>(url: string, config?: any): Promise<T> {
    return this.client.delete(url, config);
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
