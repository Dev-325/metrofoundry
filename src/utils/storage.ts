import type { ApiConfig } from '../types';

const STORAGE_KEY = 'metrofoundry_api_config_v1';

export function loadApiConfig(): ApiConfig | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ApiConfig>;
    if (!parsed.baseUrl || !parsed.model) return null;
    return {
      baseUrl: String(parsed.baseUrl).trim(),
      apiKey: String(parsed.apiKey || '').trim(),
      model: String(parsed.model).trim(),
    };
  } catch {
    return null;
  }
}

export function saveApiConfig(config: ApiConfig): void {
  const clean: ApiConfig = {
    baseUrl: config.baseUrl.trim(),
    apiKey: config.apiKey.trim(),
    model: config.model.trim(),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
}

export function clearApiConfig(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
