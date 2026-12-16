import { useState } from 'react';
import Button from './Button.jsx';

const slug = (name) =>
  name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');

export default function PortfolioPreview({ portfolio, headingRef, onReset }) {
  const [view, setView] = useState('desktop');
  const { url, profile } = portfolio;
  const { name } = profile;

  function download() {
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug(name)}-portfolio.html`;
    link.click();
  }

  return (
    <div className="mx-auto flex h-dvh max-w-[1360px] animate-fade flex-col gap-4 p-4 md:gap-6 md:px-8 md:py-6">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card border border-line bg-surface p-3 pl-6 shadow-float lg:rounded-full">
        <div className="flex min-w-0 items-baseline gap-4">
          <span className="text-xl font-semibold tracking-tight">Foliate</span>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="max-w-60 truncate text-base font-normal tracking-normal text-muted max-sm:sr-only"
          >
            {name}
          </h1>
        </div>

        <div
          role="group"
          aria-label="Preview size"
          className="hidden rounded-full border border-line bg-background p-1 md:inline-flex"
        >
          {['Desktop', 'Mobile'].map((label) => {
            const isActive = view === label.toLowerCase();
            return (
              <button
                key={label}
                type="button"
                aria-pressed={isActive}
                onClick={() => setView(label.toLowerCase())}
                className={`min-h-10 rounded-full px-4 text-sm font-medium transition-colors duration-200 ${isActive ? 'bg-soft-pink' : 'hover:bg-line'}`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* On small screens the two secondary actions move to their own row. */}
        <div className="contents lg:flex lg:flex-row-reverse lg:gap-2">
          <Button onClick={download}>Download HTML</Button>
          <div className="flex w-full justify-between gap-2 border-t border-line pt-2 lg:w-auto lg:border-0 lg:pt-0">
            <Button variant="text" className="max-lg:px-0" onClick={onReset}>
              Start over
            </Button>
            <Button variant="secondary" onClick={() => window.open(url, '_blank', 'noopener')}>
              Open in new tab
            </Button>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1">
        {/* The sandbox has no allow-scripts: a portfolio never needs JavaScript. */}
        <iframe
          title={`Portfolio of ${name}`}
          src={url}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          className={`mx-auto block size-full rounded-card border border-line bg-background shadow-float transition-[max-width] duration-300 ease-lift ${view === 'mobile' ? 'max-w-[390px]' : 'max-w-full'}`}
        />
      </main>
    </div>
  );
}
