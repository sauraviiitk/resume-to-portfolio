const LABELS = {
  'github.com': 'GitHub',
  'linkedin.com': 'LinkedIn',
  'leetcode.com': 'LeetCode',
  'codeforces.com': 'Codeforces',
  'codechef.com': 'CodeChef',
  'hackerrank.com': 'HackerRank',
  'kaggle.com': 'Kaggle',
  'medium.com': 'Medium',
  'behance.net': 'Behance',
  'dribbble.com': 'Dribbble',
  'x.com': 'X',
  'twitter.com': 'Twitter',
};

const KNOWN_HOSTS = Object.keys(LABELS).map((host) => host.replace('.', '\\.')).join('|');
const URL_IN_TEXT = new RegExp(
  `(?<![\\w@.])(?:https?://|www\\.)[^\\s|,;<>()]+|(?<![\\w@.])(?:${KNOWN_HOSTS})/[^\\s|,;<>()]+`,
  'gi',
);

/** Return a safe absolute web address, or an empty string. */
export function toWebUrl(value) {
  const raw = String(value ?? '').trim().replace(/[.,;]+$/, '');
  if (!raw) return '';
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    const isWeb = url.protocol === 'https:' || url.protocol === 'http:';
    return isWeb && url.hostname.includes('.') && !url.username ? url.href : '';
  } catch {
    return '';
  }
}

export function findUrls(text) {
  return (text.match(URL_IN_TEXT) ?? []).map(toWebUrl).filter(Boolean);
}

export function labelFor(url) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  return LABELS[host] ?? host;
}

/** Compare addresses without caring about protocol, www, case or a final slash. */
export function urlKey(url) {
  return toWebUrl(url).toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

export function uniqueUrls(urls) {
  return [...new Map(urls.map(toWebUrl).filter(Boolean).map((url) => [urlKey(url), url])).values()];
}
