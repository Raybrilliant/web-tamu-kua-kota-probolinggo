export const REMOTE_API_BASE =
  process.env.API_BASE_URL || 'https://solusi-api.kemenagkotaprobolinggo.id';

export interface RemoteApiResult<T = any> {
  ok: boolean;
  status: number;
  data: T;
}

export async function remoteApiFetch<T = any>(
  endpoint: string,
  options: {
    method?: string;
    body?: any;
    token?: string | null;
    headers?: Record<string, string>;
    isFormData?: boolean;
  } = {}
): Promise<RemoteApiResult<T>> {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${REMOTE_API_BASE}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const headers: Record<string, string> = {
    ...(options.headers || {})
  };

  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  let fetchBody: any = undefined;
  if (options.body !== undefined && options.body !== null) {
    if (options.isFormData) {
      fetchBody = options.body;
    } else if (typeof options.body === 'string') {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      fetchBody = options.body;
    } else {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      fetchBody = JSON.stringify(options.body);
    }
  }

  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: fetchBody,
      signal: AbortSignal.timeout(15_000)
    });

    const contentType = res.headers.get('content-type') || '';
    let parsed: any = null;
    if (contentType.includes('application/json')) {
      parsed = await res.json();
    } else {
      const txt = await res.text();
      try {
        parsed = JSON.parse(txt);
      } catch {
        parsed = { success: res.ok, message: txt || res.statusText };
      }
    }

    return {
      ok: res.ok,
      status: res.status,
      data: parsed
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 502,
      data: {
        success: false,
        message: 'Gagal terhubung ke server API Kemenag: ' + (err?.message || 'Network Error')
      } as any
    };
  }
}
