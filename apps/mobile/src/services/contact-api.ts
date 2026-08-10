import {apiClient} from './client';

export type ContactPayload = {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
};

function axiosErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const data = (error as {response?: {data?: {error?: string}}}).response
      ?.data;
    if (typeof data?.error === 'string' && data.error.trim()) {
      return data.error;
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function sendContactMessage(
  payload: ContactPayload,
): Promise<{ok: true} | {ok: false; error: string}> {
  try {
    await apiClient.post('/api/contact', payload);
    return {ok: true};
  } catch (error) {
    return {ok: false, error: axiosErrorMessage(error, 'contact.error')};
  }
}
