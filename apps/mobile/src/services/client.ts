import axios, {AxiosInstance, InternalAxiosRequestConfig} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {API_FALLBACK_URL, API_PRIMARY_URL, STORAGE_KEYS} from '@/config';
import {activateApiFallback, getApiBaseUrl} from '@/services/api-url';

type TokenGetter = () => Promise<string | null>;

type RetryableConfig = InternalAxiosRequestConfig & {
  __apiFallbackRetried?: boolean;
};

let tokenGetter: TokenGetter | null = null;

export function setAuthTokenGetter(getter: TokenGetter | null) {
  tokenGetter = getter;
}

class MobileApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: getApiBaseUrl(),
      timeout: 15000,
      headers: {'Content-Type': 'application/json'},
    });

    this.client.interceptors.request.use(async config => {
      let token: string | null = null;
      if (tokenGetter) {
        token = await tokenGetter();
      }
      if (!token) {
        token = await AsyncStorage.getItem(STORAGE_KEYS.authToken);
      }
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    this.client.interceptors.response.use(
      response => response.data,
      async error => {
        const config = error.config as RetryableConfig | undefined;
        const isNetworkError = !error.response;
        const isServerError = (error.response?.status ?? 0) >= 500;

        if (
          config &&
          !config.__apiFallbackRetried &&
          (isNetworkError || isServerError) &&
          getApiBaseUrl() === API_PRIMARY_URL
        ) {
          activateApiFallback();
          this.client.defaults.baseURL = API_FALLBACK_URL;
          config.__apiFallbackRetried = true;
          config.baseURL = API_FALLBACK_URL;
          return this.client.request(config);
        }

        return Promise.reject(error);
      },
    );
  }

  get<T = unknown>(url: string, config?: object): Promise<T> {
    return this.client.get(url, config);
  }

  post<T = unknown>(url: string, data?: unknown, config?: object): Promise<T> {
    return this.client.post(url, data, config);
  }

  patch<T = unknown>(url: string, data?: unknown, config?: object): Promise<T> {
    return this.client.patch(url, data, config);
  }

  delete<T = unknown>(url: string, config?: object): Promise<T> {
    return this.client.delete(url, config);
  }
}

export const apiClient = new MobileApiClient();
