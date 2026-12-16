import Button from './Button.jsx';
import { WarningIcon } from './icons.jsx';

export default function ErrorPanel({ message, headingRef, onChoose, onBack }) {
  return (
    <div className="flex flex-1 animate-fade flex-col justify-center gap-8">
      <div className="grid size-12 place-items-center rounded-full bg-soft-pink text-error">
        <WarningIcon className="size-6" />
      </div>
      <div>
        <h2 ref={headingRef} tabIndex={-1} className="text-[28px] leading-tight">
          We couldn’t build your portfolio
        </h2>
        <p role="alert" className="mt-2 max-w-prose text-pretty text-muted">
          {message}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onChoose}>Choose another PDF</Button>
        <Button variant="text" onClick={onBack}>
          Back
        </Button>
      </div>
    </div>
  );
}
