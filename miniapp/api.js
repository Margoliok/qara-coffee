import { tg } from './telegram.js';

/** code: код ошибки сервера или 'network', если ответа нет */
export class ApiError extends Error {
  constructor(code, data = {}) { super(code); this.code = code; this.data = data; }
}

let token = null;

async function raw(method, path, body) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method, signal: AbortSignal.timeout(12_000),
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch { throw new ApiError('network'); }
  const data = await res.json().catch(() => null);
  if (data === null || res.status >= 500) throw new ApiError('network');
  if (!res.ok) throw new ApiError(data.error || 'server', data);
  return data;
}

async function login() {
  // ?dev=1 работает, только если сервер запущен с DEV_LOGIN=1
  const dev = Number(new URLSearchParams(location.search).get('dev')) || undefined;
  token = null;
  token = (await raw('POST', '/login', tg.initData ? { initData: tg.initData } : { dev })).token;
}

export async function call(method, path, body) {
  if (!token) await login();
  try {
    return await raw(method, path, body);
  } catch (e) {
    if (e.code !== 'unauthorized') throw e;
    await login();
    return raw(method, path, body);
  }
}
