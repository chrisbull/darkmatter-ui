'use client';
import { useState } from 'react';
import { PhotoCropper } from '@darkmatter-ui/react';

const landscape =
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360"><path fill="#aed8ed" d="M0 0h600v360H0z"/><circle fill="#ffdc8f" cx="375" cy="110" r="52"/><path fill="#487579" d="M0 235 215 65 600 360H0Z"/><path fill="#225e60" d="M0 360 435 140 600 305V360Z"/></svg>';

export default function Example() {
  const [summary, set] = useState('');
  return (
    <div>
      <PhotoCropper
        alt="Mountains at sunrise"
        src={'data:image/svg+xml,' + encodeURIComponent(landscape)}
        onSave={({ x, y, size }) => set(`Crop ${Math.round(x)}, ${Math.round(y)} · ${size} × ${size}`)}
      />
      <output>{summary}</output>
    </div>
  );
}
