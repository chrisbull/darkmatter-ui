import { groups } from './catalog';
import { defineDocs } from 'fumadocs-mdx/macro';
import { loader } from 'fumadocs-core/source';
const docs = defineDocs({ dir: 'content/docs', docs: { async: false } });
export const source = loader({ baseUrl: '/docs', source: docs.toFumadocsSource() });
export const pages = Object.entries(groups).flatMap(([group, ids]) =>
  ids.map((id) => {
    const page = source.getPage(id === 'index' ? [] : [id]);
    if (!page) throw new Error(`Missing guide: ${id}`);
    return { id, group, title: page.data.title, url: page.url, description: page.data.description ?? '' };
  }),
);
