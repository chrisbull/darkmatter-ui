import { createRequire } from 'node:module';
import { expect, test } from 'vitest';
import * as ui from '../packages/react/src/index.ts';

// Render against the package's own React peers, not a second root installation.
const peer = createRequire(new URL('../packages/react/package.json', import.meta.url));
const { createElement: h } = peer('react');
const { renderToStaticMarkup: render } = peer('react-dom/server');

test('the metric is one non-submitting button with the full reading and a controlled state', () => {
  const markup = render(h(ui.MetricCard, {
    label: 'Miles', value: '1,058', change: '+7%', hint: 'This week', selected: true, disabled: true,
  }));
  expect(markup.match(/<button/g)).toHaveLength(1);
  for (const text of ['type="button"', 'aria-pressed="true"', 'disabled=""', 'Miles', '1,058', '+7%', 'This week'])
    expect(markup).toContain(text);
  expect(render(h(ui.MetricCard, { label: 'Trips', value: 0, selected: false }))).toContain('aria-pressed="false"');
});

test('only a sorted column announces direction; Table itself stays a native table', () => {
  const header = (direction) => h(ui.SortableHeader, { direction, onSort() {} }, 'Distance');
  for (const direction of ['ascending', 'descending']) {
    const markup = render(h(ui.Table, null, h('thead', null, h('tr', null, header(), header(direction)))));
    expect(markup.match(/aria-sort="[^"]+"/g)).toEqual([`aria-sort="${direction}"`]);
    expect(markup.match(/scope="col"/g)).toHaveLength(2);
    expect(markup.match(/type="button"/g)).toHaveLength(2);
  }
  expect(render(h(ui.Table, null, h('tbody')))).toBe('<table class="dm-ui dm-table"><tbody></tbody></table>');
});

function chart(...values) {
  const points = values.map((value, i) => ({ label: `Day ${i + 1}`, value }));
  return render(h(ui.TimeSeriesChart, { label: 'Trips', points }));
}

test('series keep gaps and paint isolated readings, including zero', () => {
  const plot = chart(0, null, -2, 1, null, 2, 1, null, -3);
  expect(plot.match(/class="dm-series-dot"/g)).toHaveLength(2);
  expect(plot.match(/ d="([^"]+)"/)[1].match(/M/g)).toHaveLength(2);
  expect(chart(0)).toContain('dm-series-dot');
});

test('empty and unknown readings do not become zero; valid series have finite geometry', () => {
  for (const markup of [chart(), chart(null, NaN, Infinity)]) {
    expect(markup).toContain('No readings');
    expect(markup).not.toContain('role="slider"');
  }
  for (const markup of [chart(4, 4), chart(-4), chart(0, 0), chart(-7, 2), chart(-1e308, 1e308)]) {
    expect(markup).toContain('role="slider"');
    expect(markup).not.toMatch(/NaN|Infinity/);
  }
});
