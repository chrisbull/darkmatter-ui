'use client';
import { InputOTP, Label } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Label>
        Six-digit code
        <InputOTP placeholder="000000" />
      </Label>
    </>
  );
}
