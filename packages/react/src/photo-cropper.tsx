'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from './controls.js';
import { Slider } from './forms.js';
import { part } from './parts.js';

export type PhotoCrop = { x: number; y: number; size: number };
type Props = {
  src: string;
  alt: string;
  onSave: (crop: PhotoCrop) => void;
  saving?: boolean;
  error?: string;
};

export function PhotoCropper(props: Props) {
  return <Editor key={props.src} {...props} />;
}

// Store the crop in source pixels. Resizing the viewport never changes the selection.
function Editor({ src, alt, onSave, saving, error }: Props) {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = image.current!;
    function measure() {
      const { naturalWidth, naturalHeight } = element;
      setDimensions({ width: naturalWidth, height: naturalHeight });
      setCenter({ x: naturalWidth / 2, y: naturalHeight / 2 });
    }
    // Cached images can finish loading before the server markup hydrates.
    if (element.complete) measure();
    else element.addEventListener('load', measure);
    return () => element.removeEventListener('load', measure);
  }, []);
  const { width, height } = dimensions;
  const size = Math.min(width, height) / zoom;
  const clamp = (value: number, bound: number, edge: number) =>
    Math.max(edge / 2, Math.min(bound - edge / 2, value));
  function move(dx: number, dy: number, frame: number) {
    setCenter(({ x, y }) => ({
      x: clamp(x + (dx * size) / frame, width, size),
      y: clamp(y + (dy * size) / frame, height, size),
    }));
  }
  const x = center.x - size / 2;
  const y = center.y - size / 2;
  return (
    <div className={part('photo-cropper')}>
      <div
        className="dm-crop-frame"
        role="group"
        aria-label="Drag or use arrow keys to position the photo"
        tabIndex={0}
        onKeyDown={(e) => {
          const dx = e.key === 'ArrowRight' ? 8 : e.key === 'ArrowLeft' ? -8 : 0;
          const dy = e.key === 'ArrowDown' ? 8 : e.key === 'ArrowUp' ? -8 : 0;
          if (!dx && !dy) return;
          e.preventDefault();
          move(dx, dy, e.currentTarget.clientWidth);
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pointer.current = { x: e.clientX, y: e.clientY };
        }}
        onLostPointerCapture={() => {
          pointer.current = null;
        }}
        onPointerMove={(e) => {
          if (!pointer.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          move(pointer.current.x - e.clientX, pointer.current.y - e.clientY, e.currentTarget.clientWidth);
          pointer.current = { x: e.clientX, y: e.clientY };
        }}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          ref={image}
          style={
            size
              ? {
                  width: (width / size) * 100 + '%',
                  height: (height / size) * 100 + '%',
                  left: (-x / size) * 100 + '%',
                  top: (-y / size) * 100 + '%',
                }
              : undefined
          }
        />
      </div>
      <label>
        Zoom
        <Slider
          label="Zoom"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          onChange={(e) => {
            const next = e.target.valueAsNumber;
            const edge = Math.min(width, height) / next;
            setZoom(next);
            setCenter({ x: clamp(center.x, width, edge), y: clamp(center.y, height, edge) });
          }}
        />
      </label>
      {error && <div role="alert">{error}</div>}
      <Button disabled={!size || saving} aria-busy={saving} onClick={() => onSave({ x, y, size })}>
        {saving ? 'Saving…' : 'Save photo'}
      </Button>
    </div>
  );
}
