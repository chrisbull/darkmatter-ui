'use client';
import { InputGroup, NumberInput } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <InputGroup leading="USD" trailing="per map">
        <NumberInput aria-label="Price in dollars" min={1} defaultValue={15} />
      </InputGroup>
    </>
  );
}
