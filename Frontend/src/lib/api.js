const MAX_BYTES = 5 * 1024 * 1024;

const TOO_LARGE = 'This file is over the 5 MB limit. Try a smaller PDF.';
const NOT_A_PDF = 'This file is not a PDF. Export your resume as a PDF and try again.';
const OFFLINE = 'We could not reach the server. Check your connection and try again.';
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

  let response;
  try {
    response = await fetch('/api/portfolios', { method: 'POST', body: form, signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new UploadError(OFFLINE);
  }

  // A proxy error has no JSON body.
  const body = await response.json().catch(() => null);
  if (response.ok && body?.html) return body;
  throw new UploadError(body?.error?.message ?? (response.status === 413 ? TOO_LARGE : UNKNOWN));
}

export async function loadSample(signal) {
  const response = await fetch('/meera-iyer-resume.pdf', { signal });
  if (!response.ok) throw new UploadError(OFFLINE);
  return new File([await response.blob()], 'meera-iyer-resume.pdf', { type: 'application/pdf' });
}
