import axios, {AxiosInstance} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {API_BASE_URL, STORAGE_KEYS} from '@/config';

type TokenGetter = () => Promise<string | null>;

let tokenGetter: TokenGetter | null = null;

export function setAuthTokenGetter(getter: TokenGetter | null) {
  tokenGetter = getter;
}

class MobileApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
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
      error => Promise.reject(error),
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
