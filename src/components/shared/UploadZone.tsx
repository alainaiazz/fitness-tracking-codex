import type { ChangeEvent, DragEvent } from 'react';

interface UploadZoneProps {
  title: string;
  description: string;
  isDragging: boolean;
  isParsing: boolean;
  fileName?: string;
  inputProps: {
    accept: string;
    onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  };
  dropProps: {
    onDragOver: (e: DragEvent) => void;
    onDragLeave: () => void;
    onDrop: (e: DragEvent) => void;
  };
}

export function UploadZone({ title, description, isDragging, isParsing, fileName, inputProps, dropProps }: UploadZoneProps) {
  return (
    <div
      className={`rounded-xl border-2 border-dashed p-4 transition ${isDragging ? 'border-neon-cyan bg-neon-cyan/10' : 'border-white/30 bg-white/5'}`}
      {...dropProps}
    >
      <p className="text-sm font-semibold text-neon-cyan">{title}</p>
      <p className="mt-1 text-xs text-slate-300">{description}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="focus-ring cursor-pointer rounded-md bg-white/10 px-3 py-2 text-sm hover:bg-white/20">
          Select file
          <input className="hidden" type="file" {...inputProps} />
        </label>
        {isParsing && <span className="text-xs text-yellow-300">Parsing...</span>}
        {fileName && !isParsing && <span className="text-xs text-slate-200">{fileName}</span>}
      </div>
    </div>
  );
}
