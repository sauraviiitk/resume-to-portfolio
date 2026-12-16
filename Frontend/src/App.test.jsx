import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';

const MEGABYTE = 1024 * 1024;
const success = { html: '<h1>Asha Rao</h1>', profile: { name: 'Asha Rao' }, meta: {} };

const pdf = (size = 10) =>
  new File([new Uint8Array(size)], 'resume.pdf', { type: 'application/pdf' });

const respond = (status, body) =>
  fetch.mockResolvedValue(
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  );

const upload = (file) =>
  fireEvent.change(screen.getByLabelText('Resume PDF'), { target: { files: [file] } });

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  URL.createObjectURL = vi.fn(() => 'blob:portfolio');
  URL.revokeObjectURL = vi.fn();
  render(<App />);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('shows the portfolio after an upload, and can start over', async () => {
    respond(200, success);
    upload(pdf());
    const preview = await screen.findByTitle('Portfolio of Asha Rao');
    expect(preview.getAttribute('src')).toBe('blob:portfolio');

    const mobile = screen.getByRole('button', { name: 'Mobile' });
    await userEvent.click(mobile);
    expect(mobile.getAttribute('aria-pressed')).toBe('true');

    await userEvent.click(screen.getByRole('button', { name: 'Start over' }));
    screen.getByText('Drop your resume here');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:portfolio');
  });

  it('accepts a dropped file', async () => {
    respond(200, success);
    fireEvent.drop(screen.getByTestId('dropzone'), { dataTransfer: { files: [pdf()] } });
    await screen.findByTitle('Portfolio of Asha Rao');
  });

  it('shows the message from the server', async () => {
    respond(422, { error: { code: 'PDF_ENCRYPTED', message: 'This PDF is password protected.' } });
    upload(pdf());
    await screen.findByText('This PDF is password protected.');
  });

  it('copes with an error page that is not JSON', async () => {
    respond(502, '<html>Bad gateway</html>');
    upload(pdf());
    await screen.findByText(/went wrong on our side/);
  });

  it('explains when the server cannot be reached', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    upload(pdf());
    await screen.findByText(/could not reach the server/);
  });

  it('rejects wrong files without uploading them', async () => {
    upload(new File(['x'], 'photo.png', { type: 'image/png' }));
    await screen.findByText(/not a PDF/);
    upload(pdf(5 * MEGABYTE + 1));
    await screen.findByText(/over the 5 MB limit/);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('stops waiting when the server never answers', async () => {
    const timer = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timer.signal);
    fetch.mockImplementation(
      (url, { signal }) =>
        new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
    );
    upload(pdf());
    await screen.findByText('Building your portfolio');
    timer.abort();
    await screen.findByText(/taking too long/);
    vi.restoreAllMocks();
  });

  it('cancels an upload', async () => {
    fetch.mockReturnValue(new Promise(() => {}));
    upload(pdf());
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    screen.getByText('Drop your resume here');
  });
});
