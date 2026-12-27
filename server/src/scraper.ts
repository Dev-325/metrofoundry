import axios from 'axios';
import * as cheerio from 'cheerio';
import type { ScrapeResult, SearchResult } from './types.js';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const MAX_CONTENT_CHARS = 4000;
const REQUEST_TIMEOUT_MS = 8000;

const BLOCKED_DOMAINS = [
  'instagram.com',
  'facebook.com',
  'fb.com',
  'twitter.com',
  'x.com',
  'linkedin.com',
  'statista.com',
  'bloomberg.com',
  'wsj.com',
  'ft.com',
  'economist.com',
  'accounts.google.com',
  'auth0.com',
];

const LOGIN_PATH_RE = /\/(login|signin|sign-in|auth|oauth|paywall|subscribe|account\/login|checkpoint|challenge)\b/i;

const CAPTCHA_OR_WALL_RE =
  /(verify you are human|are you a robot|please log in|sign in to continue|create a free account to continue|subscribe to read|access denied|enable javascript and cookies|cf-browser-verification|captcha-delivery|hcaptcha|recaptcha)/i;

function getDomain(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return 'unknown';
  }
}

function isSafePublicHttpUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    // Block obvious loopback / private ranges
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.startsWith('169.254.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isLikelyBlockedDomain(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (BLOCKED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
      return `Known login-wall or paywall domain (${host})`;
    }
    if (LOGIN_PATH_RE.test(parsed.pathname)) {
      return `Login or paywall path detected (${parsed.pathname})`;
    }
    return null;
  } catch {
    return 'Invalid URL';
  }
}

function decodeDdgUrl(rawHref: string): string {
  if (!rawHref) return '';
  let href = rawHref;
  if (href.startsWith('//')) href = `https:${href}`;
  try {
    const parsed = new URL(href);
    const uddg = parsed.searchParams.get('uddg');
    if (uddg) return decodeURIComponent(uddg);
  } catch {
    // ignore
  }
  return href;
}

export async function webSearch(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  if (signal?.aborted) {
    throw new DOMException('Aborted by CEO', 'AbortError');
  }

  const trimmed = query.trim();
  if (!trimmed) return [];

  const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(trimmed)}`;

  const res = await axios.get<string>(searchUrl, {
    timeout: REQUEST_TIMEOUT_MS,
    signal,
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-IN,en;q=0.9',
    },
    responseType: 'text',
    validateStatus: (s) => s >= 200 && s < 400,
  });

  const $ = cheerio.load(res.data || '');
  const results: SearchResult[] = [];

  $('.result').each((_, el) => {
    if (results.length >= 5) return false;
    const anchor = $(el).find('.result__a').first();
    const title = anchor.text().trim().replace(/\s+/g, ' ');
    const rawHref = anchor.attr('href') || '';
    const url = decodeDdgUrl(rawHref);
    const snippet = $(el).find('.result__snippet').first().text().trim().replace(/\s+/g, ' ');

    if (title && url && isSafePublicHttpUrl(url)) {
      results.push({ title, url, snippet });
    }
    return undefined;
  });

  return results;
}

function extractReadableText(html: string): { title: string; text: string } {
  const $ = cheerio.load(html);
  const title = $('title').first().text().trim().replace(/\s+/g, ' ');
  $(
    'script, style, noscript, svg, iframe, nav, footer, header, aside, form, button, [role="navigation"], [role="banner"]'
  ).remove();

  const main = $('article, main, [role="main"], .post-content, .article-body, .entry-content').first();
  const root = main.length > 0 ? main : $('body');
  const text = root
    .text()
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();

  return { title, text };
}

export async function scrapePublicPage(url: string, signal?: AbortSignal): Promise<ScrapeResult> {
  if (signal?.aborted) {
    throw new DOMException('Aborted by CEO', 'AbortError');
  }

  const domain = getDomain(url);
  if (!isSafePublicHttpUrl(url)) {
    return {
      status: 'blocked_login_or_paywall',
      url,
      domain,
      reason: 'Non-public or unsupported URL scheme skipped',
    };
  }

  const preBlock = isLikelyBlockedDomain(url);
  if (preBlock) {
    return {
      status: 'blocked_login_or_paywall',
      url,
      domain,
      reason: preBlock,
    };
  }

  try {
    const res = await axios.get<string>(url, {
      timeout: REQUEST_TIMEOUT_MS,
      signal,
      maxRedirects: 4,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,text/plain;q=0.9',
        'Accept-Language': 'en-IN,en;q=0.9',
      },
      responseType: 'text',
      validateStatus: () => true,
    });

    if (res.status === 401 || res.status === 403 || res.status === 402 || res.status === 429) {
      return {
        status: 'blocked_login_or_paywall',
        url,
        domain,
        reason: `HTTP ${res.status} — login, paywall, or bot gate`,
      };
    }

    const finalUrl = res.request?.res?.responseUrl || url;
    if (finalUrl && LOGIN_PATH_RE.test(finalUrl)) {
      return {
        status: 'blocked_login_or_paywall',
        url,
        domain,
        reason: `Redirected to login/paywall page (${getDomain(finalUrl)})`,
      };
    }

    if (res.status >= 400) {
      return {
        status: 'error',
        url,
        domain,
        reason: `HTTP ${res.status}`,
      };
    }

    const html = typeof res.data === 'string' ? res.data : '';
    const { title, text } = extractReadableText(html);

    if (CAPTCHA_OR_WALL_RE.test(html.slice(0, 3500)) || (text.length < 400 && CAPTCHA_OR_WALL_RE.test(text))) {
      return {
        status: 'blocked_login_or_paywall',
        url,
        domain,
        reason: 'Captcha or login/paywall gate detected',
      };
    }

    if (text.length >= 260) {
      const capped = text.slice(0, MAX_CONTENT_CHARS);
      return {
        status: 'ok',
        url,
        domain,
        title: title || domain,
        content: capped,
        charCount: capped.length,
        usedFallback: false,
      };
    }

    // Fallback: r.jina.ai clean markdown reader for JS-heavy public pages
    const jinaUrl = `https://r.jina.ai/${url}`;
    const jinaRes = await axios.get<string>(jinaUrl, {
      timeout: REQUEST_TIMEOUT_MS,
      signal,
      headers: {
        'Accept': 'text/plain',
        'User-Agent': USER_AGENT,
      },
      responseType: 'text',
      validateStatus: () => true,
    });

    if (jinaRes.status === 401 || jinaRes.status === 403 || jinaRes.status === 429) {
      return {
        status: 'blocked_login_or_paywall',
        url,
        domain,
        reason: `Reader fallback returned HTTP ${jinaRes.status}`,
      };
    }

    const cleanMd = (typeof jinaRes.data === 'string' ? jinaRes.data : '').trim();
    if (CAPTCHA_OR_WALL_RE.test(cleanMd.slice(0, 1200))) {
      return {
        status: 'blocked_login_or_paywall',
        url,
        domain,
        reason: 'Login wall or captcha detected via reader fallback',
      };
    }

    if (jinaRes.status >= 200 && jinaRes.status < 300 && cleanMd.length >= 120) {
      const capped = cleanMd.slice(0, MAX_CONTENT_CHARS);
      return {
        status: 'ok',
        url,
        domain,
        title: title || domain,
        content: capped,
        charCount: capped.length,
        usedFallback: true,
      };
    }

    return {
      status: 'error',
      url,
      domain,
      reason: 'Insufficient readable text on public page',
    };
  } catch (err: unknown) {
    if (signal?.aborted) {
      throw new DOMException('Aborted by CEO', 'AbortError');
    }
    const msg = err instanceof Error ? err.message : 'Network error';
    if (/aborted|canceled/i.test(msg)) {
      throw new DOMException('Aborted by CEO', 'AbortError');
    }
    return {
      status: 'error',
      url,
      domain,
      reason: msg.slice(0, 120),
    };
  }
}
