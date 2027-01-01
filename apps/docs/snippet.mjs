// Paste into app/page.tsx with the default components directory.
export function snippet(source, directory = 'components') {
  const shell = source.includes('<AppShell') || /from '\.\.\/\.\.\/\.\.\/registry\/blocks\/(workspace|sidebar)'/.test(source);
  const themed = source.includes('<ThemeProvider');
  // The live preview already sits in the guide's container. Only wrap standalone copies.
  if (!shell || !themed) {
    source = source.replace(/export default function (\w+)\(\)/, (_, name) => {
      const imports = [!shell && 'Container', !themed && 'ThemeProvider'].filter(Boolean).join(', ');
      const content = shell ? `<${name} />` : `<Container><${name} /></Container>`;
      const page = themed ? content : `(
    <ThemeProvider className="dm-ui">
      ${content}
    </ThemeProvider>
  )`;
      return `import { ${imports} } from '@darkmatter-ui/react';

export default function Page() {
  return ${page};
}

function ${name}()`;
    });
  }
  return source.replaceAll('../../../registry/blocks/', `../${directory}/darkmatter/`);
}

export function templateUsage(id, templates) {
  if (!Object.hasOwn(templates, id)) return '';
  const location = id === 'app-starter' || id === 'app-shell'
    ? 'Edit the name and links in app/navigation.tsx. The root layout already renders AppShell and imports the styles.'
    : 'Edit ' + Object.values(templates[id])[0] + ' inside the shared layout.';
  return 'The example shows the preview in isolation. Use the installed files in your project. ' + location;
}
