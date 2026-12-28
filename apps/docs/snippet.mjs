// Paste into app/page.tsx with the default components directory.
export function snippet(source, directory = 'components') {
  // Standalone copies cannot rely on the catalog shell for scoped controls and portals.
  if (!source.includes('<ThemeProvider')) {
    source = source.replace('export default function Example()', `import { ThemeProvider } from '@darkmatter-ui/react';
export default function ThemedPage() {
  return <ThemeProvider className="dm-ui"><Example /></ThemeProvider>;
}
function Example()`);
  }
  return source.replaceAll('../../../registry/blocks/', `../${directory}/darkmatter/`);
}
