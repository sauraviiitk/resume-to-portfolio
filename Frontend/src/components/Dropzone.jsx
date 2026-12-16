import { useState } from 'react';
import Button from './Button.jsx';
import { DocumentIcon } from './icons.jsx';

export default function Dropzone({ onFile, onChoose, onSample }) {
  const [isOver, setIsOver] = useState(false);

  function handleDrop(event) {
    event.preventDefault();
    setIsOver(false);
    const [file] = event.dataTransfer.files;
    if (file) onFile(file);
  }

  return (
    <div className="flex flex-1 animate-fade flex-col gap-6">
      <div
        data-testid="dropzone"
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={handleDrop}
        className={`flex min-h-80 flex-1 flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-purple p-6 text-center transition-colors duration-200 ${isOver ? 'bg-lavender' : 'bg-background/40'}`}
      >
        <div className="bg-accent grid size-14 place-items-center rounded-2xl">
          <DocumentIcon className="size-7" />
        </div>
        <div>
          <h2 className="text-[22px]">Drop your resume here</h2>
          <p className={`mt-1 ${isOver ? '' : 'text-muted'}`}>PDF only, up to 5 MB</p>
        </div>
        <Button onClick={onChoose}>Choose PDF</Button>
      </div>
      <Button variant="secondary" className="self-center" onClick={onSample}>
        Try a sample resume
      </Button>
    </div>
  );
}
