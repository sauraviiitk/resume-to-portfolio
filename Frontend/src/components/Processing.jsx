import Button from './Button.jsx';
import { DocumentIcon } from './icons.jsx';

const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function Processing({ file, headingRef, onCancel }) {
  return (
    <div className="flex flex-1 animate-fade flex-col justify-between gap-8">
      <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          <DocumentIcon className="size-5 shrink-0" />
          <span className="truncate">{file.name}</span>
        </span>
        <span className="shrink-0 text-sm text-muted tabular-nums">{formatSize(file.size)}</span>
      </div>

      <div className="flex flex-col gap-6">
        <h2 ref={headingRef} tabIndex={-1} className="text-[28px] leading-tight">
          Building your portfolio
        </h2>
        {/* The real progress is unknown, so the bar does not show a percentage. */}
        <div
          role="progressbar"
          aria-label="Building your portfolio"
          className="h-3 overflow-hidden rounded-full bg-line"
        >
          <div className="bg-accent h-full w-2/5 animate-slide rounded-full" />
        </div>
        <p className="text-pretty text-muted">
          Reading the PDF, sorting it into sections and laying out the page. This usually takes a few
          seconds.
        </p>
      </div>

      <Button variant="secondary" className="self-start" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}
