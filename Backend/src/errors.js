const ERRORS = {
  NO_FILE: [400, 'Choose a PDF resume to upload.'],
  NOT_A_PDF: [415, 'This file is not a PDF. Export your resume as a PDF and try again.'],
  FILE_TOO_LARGE: [413, 'This file is over the 5 MB limit. Try a smaller PDF.'],
  UNREADABLE_PDF: [422, 'This PDF is damaged and cannot be opened. Export it again and retry.'],
  PDF_ENCRYPTED: [422, 'This PDF is password protected. Remove the password and try again.'],
  NO_TEXT_FOUND: [
    422,
    'We found no text in this PDF. It looks like a scanned image. Export your resume from Word, Google Docs or LaTeX instead.',
  ],
  TOO_MANY_PAGES: [422, 'This PDF has more than 10 pages. Upload a shorter resume.'],
  NOT_A_RESUME: [
    422,
    'This PDF does not look like a resume. Upload one with your name, contact details and sections such as education, experience or skills.',
  ],
  TOO_MANY_REQUESTS: [429, 'Too many uploads. Wait a minute and try again.'],
  INTERNAL_ERROR: [500, 'Something went wrong on our side. Please try again.'],
};

/** An error whose message is safe to show to the user. */
export class AppError extends Error {
  constructor(code) {
    const [status, message] = ERRORS[code];
    super(message);
    this.code = code;
    this.status = status;
  }
}
