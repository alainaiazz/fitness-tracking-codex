import type { ChangeEvent, DragEvent } from 'react';
import { useCallback, useMemo, useState } from 'react';
import type { ParseResult } from '../types';

interface UseFileUploadOptions<T> {
  parser: (file: File) => Promise<ParseResult<T>>;
  accept?: string;
}

export function useFileUpload<T>({ parser, accept = '.csv' }: UseFileUploadOptions<T>) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState<ParseResult<T> | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const onFile = useCallback(
    async (file?: File) => {
      if (!file) return;
      if (!accept.split(',').some((ext) => file.name.toLowerCase().endsWith(ext.trim()))) {
        setResult({ success: false, errors: [`Unsupported format for ${file.name}`] });
        return;
      }
      setIsParsing(true);
      setFileName(file.name);
      const parsed = await parser(file);
      setResult(parsed);
      setIsParsing(false);
    },
    [accept, parser],
  );

  const inputProps = useMemo(
    () => ({
      accept,
      onChange: (e: ChangeEvent<HTMLInputElement>) => onFile(e.target.files?.[0]),
    }),
    [accept, onFile],
  );

  const dropProps = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    },
    onDragLeave: () => setIsDragging(false),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      onFile(e.dataTransfer.files?.[0]);
    },
  };

  return { isDragging, fileName, result, isParsing, inputProps, dropProps, onFile, setResult };
}
