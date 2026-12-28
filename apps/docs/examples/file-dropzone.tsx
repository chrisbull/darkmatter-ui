'use client';
import { useState } from 'react';
import { FileDropzone } from '@darkmatter-ui/react';
export default function Example() {
  const [files, set] = useState<File[]>([]);
  return (
    <>
      <FileDropzone label="Survey notes" files={files} onChange={set} accept=".txt" maxBytes={50000} />
    </>
  );
}
