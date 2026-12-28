'use client';
import { useId } from 'react';
import { Link } from '@darkmatter-ui/react';
export default function Example() {
  const id = useId();
  return (
    <>
      <Link href={'#' + id}>Jump to legend</Link>
      <p tabIndex={-1} id={id}>
        Dashed line: seasonal crossing
      </p>
    </>
  );
}
