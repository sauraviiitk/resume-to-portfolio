import { useEffect, useRef, useState } from 'react';
import Dropzone from './components/Dropzone.jsx';
import ErrorPanel from './components/ErrorPanel.jsx';
import PortfolioPreview from './components/PortfolioPreview.jsx';
import Processing from './components/Processing.jsx';
import UploadLayout from './components/UploadLayout.jsx';
import { UploadError, buildPortfolio, loadSample } from './lib/api.js';

const IDLE = { status: 'idle' };

export default function App() {
  // status: 'idle' | 'processing' | 'error' | 'done'
  const [state, setState] = useState(IDLE);
  const inputRef = useRef(null);
  const headingRef = useRef(null);
  const requestRef = useRef(null);

  // Move focus to the new heading, so keyboard and screen reader users follow along.
  useEffect(() => {
    if (state.status !== 'idle') headingRef.current?.focus();
  }, [state.status]);

  async function run(getFile) {
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    try {
      const file = await getFile(request.signal);
      setState({ status: 'processing', file });
      const { html, profile } = await buildPortfolio(file, request.signal);
      if (request.signal.aborted) return;
      // The preview, the new tab and the download all use this one file.
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      setState({ status: 'done', portfolio: { profile, url } });
    } catch (error) {
      if (request.signal.aborted) return;
      const message =
        error instanceof UploadError ? error.message : 'Something went wrong. Please try again.';
      setState({ status: 'error', message });
    }
  }

  function reset() {
    requestRef.current?.abort();
    if (state.portfolio) URL.revokeObjectURL(state.portfolio.url);
    setState(IDLE);
  }

  const upload = (file) => run(() => file);
  const choose = () => inputRef.current.click();

  if (state.status === 'done') {
    return (
      <PortfolioPreview portfolio={state.portfolio} headingRef={headingRef} onReset={reset} />
    );
  }

  return (
    <UploadLayout>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Resume PDF"
        className="hidden"
        onChange={(event) => {
          const [file] = event.target.files;
          event.target.value = ''; // Lets the same file be chosen twice.
          if (file) upload(file);
        }}
      />
      {state.status === 'idle' && (
        <Dropzone onFile={upload} onChoose={choose} onSample={() => run(loadSample)} />
      )}
      {state.status === 'processing' && (
        <Processing file={state.file} headingRef={headingRef} onCancel={reset} />
      )}
      {state.status === 'error' && (
        <ErrorPanel
          message={state.message}
          headingRef={headingRef}
          onChoose={choose}
          onBack={reset}
        />
      )}
    </UploadLayout>
  );
}
