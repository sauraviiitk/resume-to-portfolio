const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 60_000;

const TOO_LARGE = 'This file is over the 5 MB limit. Try a smaller PDF.';
const NOT_A_PDF = 'This file is not a PDF. Export your resume as a PDF and try again.';
const OFFLINE = 'We could not reach the server. Check your connection and try again.';
const TOO_SLOW = 'This is taking too long, so we stopped. Please try again.';
const UNKNOWN = 'Something went wrong on our side. Please try again.';

/** An error whose message can be shown to the user. */
export class UploadError extends Error {}

/** Catch obvious mistakes before uploading. The server checks again. */
function checkFile(file) {
  const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
  if (!isPdf) throw new UploadError(NOT_A_PDF);
  if (file.size > MAX_BYTES) throw new UploadError(TOO_LARGE);
}

/** Upload a resume. Resolves to { profile, html, meta }. */
export async function buildPortfolio(file, signal) {
  checkFile(file);
  const form = new FormData();
  form.append('file', file);

  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let response;
  let body;
  try {
    response = await fetch('/api/portfolios', {
      method: 'POST',
      body: form,
      signal: AbortSignal.any([signal, timeout]),
    });
    body = await readJson(response);
  } catch (error) {
    if (signal.aborted) throw error;
    throw new UploadError(timeout.aborted ? TOO_SLOW : OFFLINE);
  }

  if (response.ok && body?.html) return body;
  throw new UploadError(body?.error?.message ?? (response.status === 413 ? TOO_LARGE : UNKNOWN));
}

/** A proxy error has no JSON body, so that gives null. A lost connection still throws. */
async function readJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function loadSample(signal) {
  const response = await fetch('/meera-iyer-resume.pdf', { signal });
  if (!response.ok) throw new UploadError(OFFLINE);
  return new File([await response.blob()], 'meera-iyer-resume.pdf', { type: 'application/pdf' });
}
