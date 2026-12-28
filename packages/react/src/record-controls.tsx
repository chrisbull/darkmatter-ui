'use client';

import { useId, useRef, useState } from 'react';
import { Check, Paperclip, X } from 'lucide-react';
import { Progress } from './display.js';
import { Button } from './controls.js';
import { IconButton } from './icon-button.js';

export type ColorSwatch = { name: string; color: string };
export type ColorSwatchPickerProps = {
  label: string;
  colors: readonly ColorSwatch[];
  value: string;
  onChange: (name: string) => void;
  disabled?: boolean;
};
export function ColorSwatchPicker({ label, colors, value, onChange, disabled }: ColorSwatchPickerProps) {
  const group = useId();
  return (
    <div role="radiogroup" aria-label={label} className="dm-ui dm-swatches">
      {colors.map(({ name, color }) => (
        <label key={name} title={name}>
          <input
            type="radio"
            name={group}
            aria-label={name}
            checked={name === value}
            disabled={disabled}
            onChange={() => onChange(name)}
          />
          <span style={{ backgroundColor: color }}>
            {name === value && <Check size={15} aria-hidden="true" />}
          </span>
        </label>
      ))}
      <span>{value}</span>
    </div>
  );
}

export type FileDropzoneProps = {
  label: string;
  files: readonly File[];
  onChange: (files: File[]) => void;
  accept?: string;
  maxBytes?: number;
  disabled?: boolean;
  allowDrop?: boolean;
  state?: (file: File) => { progress?: number; error?: string } | undefined;
  onRetry?: (file: File) => void;
};
function accepts(file: File, pattern: string) {
  return pattern
    .toLowerCase()
    .split(',')
    .some((part) => {
      const type = part.trim();
      if (type.startsWith('.')) return file.name.toLowerCase().endsWith(type);
      if (type.endsWith('/*')) return file.type.startsWith(type.slice(0, -1));
      return !!type && type === file.type;
    });
}
export function FileDropzone({
  label,
  files,
  onChange,
  accept,
  maxBytes,
  disabled,
  allowDrop = true,
  state,
  onRetry,
}: FileDropzoneProps) {
  const [errors, report] = useState<string[]>([]);
  const chooser = useRef<HTMLInputElement>(null);
  const feedback = useId();
  function add(incoming: FileList) {
    if (disabled) return;
    const failed: string[] = [];
    const valid = Array.from(incoming).filter((file) => {
      if (accept && !accepts(file, accept)) failed.push(`${file.name}: expected ${accept}.`);
      else if (maxBytes !== undefined && file.size > maxBytes)
        failed.push(`${file.name}: exceeds ${maxBytes} bytes.`);
      else return true;
      return false;
    });
    report(failed);
    if (valid.length) onChange([...files, ...valid]);
  }
  return (
    <div
      className="dm-ui dm-dropzone"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (allowDrop) add(event.dataTransfer.files);
      }}
    >
      <label className="dm-drop-target">
        <Paperclip aria-hidden="true" size={14} />
        {label}
        <input
          ref={chooser}
          type="file"
          multiple
          accept={accept}
          disabled={disabled}
          aria-label={label}
          aria-describedby={errors.length ? feedback : undefined}
          onChange={(event) => {
            if (event.target.files) add(event.target.files);
            event.target.value = '';
          }}
        />
      </label>
      {!!errors.length && (
        <div id={feedback} role="alert">
          {errors.join(' ')}
        </div>
      )}
      {files.map((file, index) => {
        const status = state?.(file);
        return (
          <div className="dm-file" key={`${file.name}:${index}`}>
            <span>{file.name}</span>
            {status?.error ? (
              <>
                <span role="alert">{status.error}</span>
                {onRetry && (
                  <Button disabled={disabled} aria-label={`Retry ${file.name}`} onClick={() => onRetry(file)}>
                    Retry
                  </Button>
                )}
              </>
            ) : (
              status?.progress !== undefined && (
                <Progress value={status.progress} aria-label={file.name} />
              )
            )}
            <IconButton
              label={`Remove ${file.name}`}
              disabled={disabled}
              onClick={() => {
                onChange(files.filter((_, position) => position !== index));
                chooser.current?.focus();
              }}
            >
              <X size={14} />
            </IconButton>
          </div>
        );
      })}
    </div>
  );
}

export type ActivityEvent = {
  id: string;
  actor: string;
  time: string;
  action: string;
  target: string;
  details?: string;
};
export type ActivityFeedProps = {
  events: readonly ActivityEvent[];
  onLoadMore?: () => void;
  loading?: boolean;
};
export function ActivityFeed({ events, onLoadMore, loading }: ActivityFeedProps) {
  return (
    <div className="dm-ui dm-activity" aria-busy={loading}>
      <ol aria-label="Activity" role="list">
        {events.map((event) => (
          <li key={event.id}>
            <span>{event.time}</span>
            <strong>{event.actor}</strong> {event.action} {event.target}
            {event.details && <div>{event.details}</div>}
          </li>
        ))}
      </ol>
      {onLoadMore && (
        <Button disabled={loading} onClick={onLoadMore}>
          {loading ? 'Loading…' : 'Load more'}
        </Button>
      )}
    </div>
  );
}
