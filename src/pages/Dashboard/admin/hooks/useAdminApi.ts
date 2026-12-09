import { useCallback } from 'react';
import { useApp } from '../../../../context/AppContext';
import { API_BASE_URL } from '../../../../utils';

export function unwrapApiData<T>(raw: unknown): T {
  const obj = raw as Record<string, unknown> | null;
  if (obj && typeof obj === 'object' && 'data' in obj) {
    const inner = obj.data as Record<string, unknown> | null;
    if (
      inner &&
      typeof inner === 'object' &&
      'success' in inner &&
      'data' in inner
    ) {
      return inner.data as T;
    }
    return obj.data as T;
  }
  return raw as T;
}

export function useAdminApi() {
  const { adminKey, appendAuth } = useApp();

  const request = useCallback(
    async <T = unknown>(
      path: string,
      options: RequestInit = {},
    ): Promise<{ raw: unknown; data: T }> => {
      const url = appendAuth(`${API_BASE_URL}${path}`);
      const headers: Record<string, string> = {
        ...(options.headers as Record<string, string>),
      };
      if (adminKey && !headers.Authorization) {
        headers.Authorization = `Bearer ${adminKey}`;
      }
      if (options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }

      const res = await fetch(url, { ...options, headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          (json as { message?: string; data?: { message?: string } })
            ?.message ||
          (json as { data?: { message?: string } })?.data?.message ||
          `요청 실패 (${res.status})`;
        throw new Error(msg);
      }
      return { raw: json, data: unwrapApiData<T>(json) };
    },
    [adminKey, appendAuth],
  );

  return { request };
}
