import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Create Axios Instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Per-user in-memory SWR response cache + in-flight GET deduplication
const DEFAULT_FRESH_TTL_MS = 12 * 1000;
const responseCache = new Map();
const inFlightGets = new Map();

const getUserScope = () => {
  const token = localStorage.getItem('fyp_token');
  return token ? token.slice(-16) : 'anon';
};

const stableSerializeParams = (params) => {
  if (!params || typeof params !== 'object') return '';
  const keys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort();
  if (keys.length === 0) return '';
  return keys.map((k) => `${k}=${JSON.stringify(params[k])}`).join('&');
};

const buildCacheKey = (url, params) => `${getUserScope()}::${url}::${stableSerializeParams(params)}`;

export const clearApiCache = (urlPrefix = '') => {
  if (!urlPrefix) {
    responseCache.clear();
    inFlightGets.clear();
    return;
  }
  for (const key of Array.from(responseCache.keys())) {
    const idx = key.indexOf('::');
    const urlPart = idx !== -1 ? key.slice(idx + 2) : key;
    if (urlPart.startsWith(urlPrefix)) {
      responseCache.delete(key);
    }
  }
};

export const getCachedData = (url, params) => {
  const entry = responseCache.get(buildCacheKey(url, params));
  return entry ? entry.data : null;
};

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('fyp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Global Error, 401 Session Expiry & Automatic Mutation Cache Invalidation
api.interceptors.response.use(
  (response) => {
    const method = (response.config?.method || 'get').toLowerCase();
    if (method !== 'get') {
      const reqUrl = response.config?.url || '';
      if (reqUrl.startsWith('/auth')) {
        clearApiCache();
      } else if (reqUrl.startsWith('/student')) {
        clearApiCache('/student');
      } else if (reqUrl.startsWith('/supervisor')) {
        clearApiCache('/supervisor');
        clearApiCache('/student');
      } else if (reqUrl.startsWith('/admin')) {
        clearApiCache('/admin');
        clearApiCache('/calendar');
        clearApiCache('/student');
        clearApiCache('/supervisor');
      } else {
        clearApiCache();
      }
    }
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      clearApiCache();
      localStorage.removeItem('fyp_token');
      localStorage.removeItem('fyp_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login?expired=true';
      }
    }
    return Promise.reject(error);
  }
);

// Wrap api.get with transparent in-flight deduplication and short-TTL cache
const rawGet = api.get.bind(api);

api.get = (url, config = {}) => {
  const { fresh = false, cacheTtlMs = DEFAULT_FRESH_TTL_MS, ...axiosConfig } = config;
  const key = buildCacheKey(url, axiosConfig.params);

  if (!fresh) {
    const cached = responseCache.get(key);
    if (cached && Date.now() - cached.ts <= cacheTtlMs) {
      return Promise.resolve({
        data: cached.data,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { ...axiosConfig, url, method: 'get' },
        fromCache: true,
      });
    }
  }

  if (inFlightGets.has(key)) {
    return inFlightGets.get(key);
  }

  const reqPromise = rawGet(url, axiosConfig)
    .then((res) => {
      if (res?.data) {
        responseCache.set(key, { data: res.data, ts: Date.now() });
      }
      return res;
    })
    .finally(() => {
      inFlightGets.delete(key);
    });

  inFlightGets.set(key, reqPromise);
  return reqPromise;
};

/**
 * Stale-while-revalidate GET helper:
 * 1. Immediately returns cached data (if any) via onData(data, { fromCache: true })
 * 2. Refreshes in background if cache is missing or older than ttlMs
 */
export const swrGet = async (
  url,
  { params, ttlMs = DEFAULT_FRESH_TTL_MS, force = false, onData, onError } = {}
) => {
  const key = buildCacheKey(url, params);
  const cached = responseCache.get(key);

  if (cached && !force) {
    onData?.(cached.data, { fromCache: true });
    if (Date.now() - cached.ts <= ttlMs) {
      return cached.data;
    }
  }

  try {
    const res = await api.get(url, { params, fresh: true });
    onData?.(res.data, { fromCache: false });
    return res.data;
  } catch (err) {
    if (!cached) {
      onError?.(err);
    }
    return cached?.data || null;
  }
};

export const prefetchGet = (url, params, ttlMs = 30000) => {
  const token = localStorage.getItem('fyp_token');
  if (!token) return Promise.resolve(null);
  return api.get(url, { params, cacheTtlMs: ttlMs }).catch(() => null);
};

export default api;
