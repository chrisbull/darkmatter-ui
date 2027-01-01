import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { notFound } from 'next/navigation';
import { pages, source } from '../source';
import { previews } from '../previews';
import { Code } from '../shell';
import { snippet, templateUsage } from '../../../snippet.mjs';
import { blocks, templates, compatible, registry, version } from '../../../../../registry/items.mjs';
import manifest from '../../../../../app.json';
import root from '../../../../../package.json';
import controls from '../../../../../packages/react/package.json';

export const dynamicParams = false;
const host = `http://127.0.0.1:${manifest.port}`;
const items = registry(host);
const add = `pnpm dlx shadcn@${root.devDependencies.shadcn} add`;
const install = (id: string) => `${add} ${host}/r/${version}/${id}.json`;
const byAlias = `${add} @darkmatter-ui/workspace`;
export function generateStaticParams() {
  return source.generateParams('slug');
}
type Props = { params: Promise<{ slug?: string[] }> };
export async function generateMetadata({ params }: Props) {
  const page = source.getPage((await params).slug);
  return { title: `${page?.data.title ?? 'Not found'} · ${manifest.name}` };
}
export default async function Page({ params }: Props) {
  const { slug = [] } = await params;
  const page = source.getPage(slug);
  const guide = pages.find((p) => p.url === page?.url);
  if (!page || !guide) notFound();
  const { id, title, group, description } = guide;
  const quick = id === 'index';
  const block = blocks.includes(id);
  const item = items.get(`/r/${version}/${id}.json`);
  const Preview = previews[id];
  const Body = page.data.body;
  const code = snippet(readFileSync(join(process.cwd(), 'examples', id + '.tsx'), 'utf8'));
  const standalone = ['workspace', 'sidebar', 'app-shell', 'app-sidebar', 'app-starter'].includes(id);
  return (
    <article className={block ? 'dm-container guide-wide' : 'dm-container'}>
      <div className="guide-group">{group}</div>
      <h1>{title}</h1>
      <p>{description}</p>
      {quick && (
        <p>
          Start with React 19 and TypeScript. For editable blocks, initialize shadcn in a Next.js 16 App
          Router project with Tailwind 4. <a href="/docs/workspace">Explore the workspace</a> or{' '}
          <a href="/docs/button">try a button</a>.
        </p>
      )}
      <section className="guide-demo" aria-label="Live example" data-example={id}>
        <div className="guide-caption">
          Live preview{standalone && <a href={'/preview/' + id}>Open full preview →</a>}
        </div>
        <div className="guide-stage">
          {standalone ? <iframe title={`${title} preview`} src={'/preview/' + id} /> : <Preview />}
        </div>
      </section>
      <div className="guide-reference">
        <Body />
      </div>
      <h2>Installation</h2>
      <p>
        Install controls from npm. For editable blocks and starters, run <code>pnpm dev</code> in the kit checkout.
        Add the line below to your project’s <code>.npmrc</code> only to test an unpublished build.
      </p>
      <Code label=".npmrc" text={`@darkmatter-ui:registry=${host}/local-npm/`} />
      <Code label="Install" text={block ? install(id) : `pnpm add ${controls.name}@${controls.version}`} />
      {quick && (
        <>
          <p>
            Optional: copy the full workspace and its dependencies into your app. The{' '}
            <a href="/docs/data-table">data table</a> installs separately.
          </p>
          <Code label="Install workspace" text={install('workspace')} />
          <p>
            The URL needs no alias. To install by name instead, merge this entry into your existing
            components.json. The npm scope does not register the alias.
          </p>
          <Code
            label="components.json"
            text={JSON.stringify(
              {
                registries: { '@darkmatter-ui': `${host}/r/${version}/{name}.json` },
              },
              null,
              2,
            )}
          />
          <Code label="Install by alias" text={byAlias} />
        </>
      )}
      <p>Import once in your app layout or entry file.</p>
      <Code label="Styles" text={`import '${controls.name}/styles.css';`} />
      <h2>Example</h2>
      <p>
        {templateUsage(id, templates) || (block
          ? 'Paste into app/page.tsx. Adjust ../components/darkmatter if you use a custom components directory.'
          : 'Paste into app/page.tsx after loading the styles.')}
      </p>
      {!standalone && (
        <p>
          This example uses {controls.name} {controls.version}. On 0.1.0,
          use the <a href="/docs/container">page layout fallback</a>.
        </p>
      )}
      <Code label="Example TSX" text={code} />
      <h2>Dependencies</h2>
      <p>
        {Object.entries(controls.peerDependencies)
          .map(([name, v]) => `${name} ${v}`)
          .join(' · ')}
      </p>
      {item && (
        <>
          <p>{item.dependencies.join(' · ')}</p>
          <p>
            Registry {version} · <a href={`/r/${version}/${id}.json`}>View source manifest</a>
          </p>
          <ul>
            {item.registryDependencies.map((url: string) => {
              const path = new URL(url).pathname;
              const key = path.split('/').pop()!.replace('.json', '');
              return (
                <li key={key}>
                  <a href={blocks.includes(key) ? '/docs/' + key : path}>{key}</a>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {!block && (
        <details>
          <summary>
            Included with {controls.name} {controls.version}
          </summary>
          <ul>
            {Object.entries(controls.dependencies).map(([name, v]) => (
              <li key={name}>
                {name} {v}
              </li>
            ))}
          </ul>
        </details>
      )}
      {quick && (
        <>
          <h2>Upgrade safely</h2>
          <p>
            All blocks in <a href="/registry.json">registry {version}</a> support {controls.name} {compatible}
            . Commit your edits first. With that range in package.json, update only the package. This leaves
            your copied files alone.
          </p>
          <Code label="Update controls" text={`pnpm update ${controls.name}`} />
          <p>
            Block versions are immutable. Point the alias at the version you want to compare, then preview its
            changes. Adjust the path for your components directory.
          </p>
          <Code label="Review sidebar" text={`${byAlias} --diff components/darkmatter/sidebar.tsx`} />
          <p>
            Decline overwrite prompts and merge selected changes by hand. Only the listed range is supported.
            Breaking changes require a new minor version before 1.0 or a major version after that. Follow the
            migration notes on a branch and test your edits before switching versions.
          </p>
        </>
      )}
    </article>
  );
}
