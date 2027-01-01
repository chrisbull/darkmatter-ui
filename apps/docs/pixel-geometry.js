// Runs inside the preview document (including frames). Keep comparisons in CSS px:
// allow rounding, not missing padding, flattened icons or clipped text.
export function measure(root, { theme, overlay = false }) {
  const issues = [];
  const coarse = matchMedia('(pointer: coarse)').matches;
  const target = coarse ? 44 : 28;
  const bounds = root.getBoundingClientRect();
  const outside = (inner, outer, tolerance = 1) =>
    inner.left < outer.left - tolerance || inner.right > outer.right + tolerance ||
    inner.top < outer.top - tolerance || inner.bottom > outer.bottom + tolerance;
  const viewport = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  if (!bounds.width || !bounds.height || bounds.left < -1 || bounds.right > innerWidth + 1 ||
      bounds.bottom <= 0 || bounds.top >= innerHeight || (overlay && outside(bounds, viewport)))
    issues.push(`outside viewport: ${[bounds.x, bounds.y, bounds.width, bounds.height]}`);
  if (root.scrollWidth > root.clientWidth + 1) issues.push(`overflow: ${root.scrollWidth} > ${root.clientWidth}`);
  const canvas = document.createElement('canvas').getContext('2d');
  const range = document.createRange();
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (el instanceof SVGElement && el.localName !== 'svg') continue;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || el.matches('option, [hidden], .dmx-sr, .dm-visually-hidden')) continue;
    const css = getComputedStyle(el);
    const issue = message => issues.push(`${el.localName}.${el.classList[0] ?? ''} ${el.ariaLabel ?? el.textContent.trim().slice(0, 30)}: ${message}`);
    const size = parseFloat(css.fontSize);
    const line = parseFloat(css.lineHeight);
    // Check the shared tokens against approved examples, not against themselves.
    // Full-bleed sheets, drawers and block-specific dialogs override the corners.
    const panel = el.matches('.dm-popover, .dm-menu, .dm-tooltip, .dm-dialog:not([class*="dmx-"], .dm-drawer, .dm-sidebar-drawer, .dm-sheet)');
    if (panel || el.matches('.guide-stage > .dm-button, select.dm-input, .dm-card')) {
      const rounded = el.matches('.dm-card') || (panel && !el.matches('.dm-tooltip'));
      if (css.borderRadius !== (el.matches('.dm-theme-toggle') ? '50%' : rounded ? '10px' : '6px')) issue(`corner radius ${css.borderRadius}`);
      // A 1px hairline may be snapped down to the nearest physical pixel.
      const min = Math.floor(devicePixelRatio) / devicePixelRatio - 0.01;
      for (const edge of ['Top', 'Right', 'Bottom', 'Left']) {
        const width = parseFloat(css[`border${edge}Width`]);
        if (css[`border${edge}Style`] !== 'solid' || width < min || width > 1.01)
          issue(`${edge} border ${css[`border${edge}`]}`);
      }
      if (panel && (!css.boxShadow.includes('0px 8px 28px') || !css.boxShadow.includes('0px 2px 5px')))
        issue(`panel shadow ${css.boxShadow}`);
    }
    // Non-interactive samples need a painted visual, not only a matching role or label.
    if (el.matches('.dm-avatar, .dm-spinner, .dm-swatches label > span, .dm-checkbox')) {
      const side = el.matches('.dm-spinner') ? 16 : el.matches('.dm-checkbox') ? (coarse ? 24 : 16) :
        el.matches('.dmx-person') ? 21 : 28;
      if (Math.abs(box.width - side) > 1 || Math.abs(box.height - side) > 1) issue(`expected ${side}px square`);
    }
    if (el.matches('.dm-spinner') && css.borderTopColor === css.borderRightColor) issue('missing spinner arc');
    if (el.matches('.dm-ratio') && Math.abs(box.width - 2 * box.height) > 1) issue('expected 2:1 frame');
    if (el.matches('.dm-type') && (size !== 16 || css.fontWeight !== '600')) issue('expected title type');
    if (el.matches('.dm-card, .dm-alert, .dm-empty')) {
      const padding = el.matches('.dm-card') ? 16 : el.matches('.dm-alert') ? 8 : 12;
      if (css.padding !== `${padding}px`) issue(`padding ${css.padding}, expected ${padding}px`);
    }
    if (el.matches('.dm-status-bar .dm-status-chip')) {
      if (css.backgroundColor !== 'rgba(0, 0, 0, 0)' || css.padding !== '0px 4px') issue('expected quiet status text');
    } else if (el.matches('.dm-skeleton, .dm-progress, .dm-badge, .dm-kbd, .dm-avatar') &&
        (box.height < 5 || css.backgroundColor === 'rgba(0, 0, 0, 0)')) issue('missing fill');
    if (el.matches('.dm-button[data-variant=primary], .dm-input:not(.dmx-editor-title), .dm-menu, .dm-popover, .dm-dialog') &&
        (css.color === css.backgroundColor || css.backgroundColor === 'rgba(0, 0, 0, 0)')) issue('missing contrast or fill');
    const control = el.matches('.dm-button, .dm-tab, .dm-input, .dm-checkbox, .dm-switch, .dm-menu-item, .dm-label');
    if (el.matches('.dm-ui') && css.colorScheme !== theme) issue(`theme ${css.colorScheme}, expected ${theme}`);
    if (control) {
      if (size < 12 || size > 19 || Math.abs(line - (el.matches('.dm-app-options .dm-menu-item') ? 18 : 1.5 * size)) > 0.5 || !css.fontFamily.includes('Segoe UI'))
        issue(`type ${css.fontFamily} ${size}/${line}`);
      const revealedOnHover = el.matches(':is(.dmx-row,.dmx-card):not(:hover,:focus-within) :is(.dm-checkbox,.dmx-actions)');
      if (css.visibility !== 'visible' || (!revealedOnHover && Number(css.opacity) < 0.25) || css.color === 'rgba(0, 0, 0, 0)') issue('invisible');
      if (el.matches(':disabled, [data-disabled]') && !(Number(css.opacity) < 1 && css.cursor === 'not-allowed')) issue('missing disabled treatment');
      if (el.matches('.dm-button, .dm-tab') && (Number(css.fontWeight) < 500 || box.height < 24 || box.height < line)) issue('button type or height');
      if (el.matches('.dm-icon') && (box.width < target - 1 || box.height < target - 1)) issue(`icon target ${box.width}×${box.height}, minimum ${target}`);
      if (el.matches('.guide-stage > .dm-button:not(.dm-icon), .dm-tab') &&
          (css.paddingInlineStart !== '10px' || css.paddingInlineEnd !== '10px' || box.height < target - 1)) issue(`padding ${css.padding}, height ${box.height}`);
      if (el.matches('.dm-input')) {
        const fieldSize = el.matches('.dmx-editor-title') ? 19 : coarse ? 16 : el.matches('.dmx-query *') ? 14 : 13;
        if (size !== fieldSize || box.height < (coarse ? 43 : 31) || box.width < 32) issue(`field ${box.width}×${box.height}, type ${size}`);
        if (el.matches('select')) {
          canvas.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
          if ('letterSpacing' in canvas && css.letterSpacing !== 'normal') canvas.letterSpacing = css.letterSpacing;
          // CSS backgrounds position the image in the padding box, not the border box.
          // Use fractional border widths (WebKit snaps 1px down at 1.25× and 1.5×).
          const inner = box.width - parseFloat(css.borderLeftWidth) - parseFloat(css.borderRightWidth);
          const text = canvas.measureText(el.selectedOptions[0]?.label ?? '').width;
          const space = inner - parseFloat(css.paddingInlineStart) - parseFloat(css.paddingInlineEnd);
          if (text > space + 2) issue(`selected label ${text.toFixed(1)} > ${space.toFixed(1)}px`);
          const expectedX = css.direction === 'rtl' ? '9px' : 'calc(100% - 9px)';
          if (css.backgroundPositionX !== expectedX || css.backgroundPositionY !== '50%' ||
              css.backgroundOrigin !== 'padding-box' || css.backgroundRepeat !== 'no-repeat')
            issue(`chevron position ${css.backgroundPosition} (${css.direction}), expected ${expectedX} 50%`);
          // 32px end padding − 9px inset − 12px arrow = 11px of clear space.
          const gap = inner - parseFloat(css.paddingInlineStart) - text - 9 - 12;
          if (gap < 9 || css.paddingInlineEnd !== '32px' || css.backgroundSize !== '12px 8px' ||
              css.backgroundImage === 'none' || css.appearance !== 'none') issue(`chevron clearance ${gap.toFixed(1)}px`);
        }
      }
    }
    // Scroll viewports are intentional; their buttons, labels and icons must still fit
    // their own containers. Never exempt the whole subtree of a table or scroll area.
    if (el.matches('button, label, .dm-field, .dm-input-group, .dm-filter-chip, .dm-cluster, .dm-days, .dm-options, .dmx-builder-panel, .dmx-admin-filters, .dmx-header, .dmx-row, .dmx-card, .dmx-mail') &&
        !el.matches('.dm-checkbox') && el.scrollWidth > el.clientWidth + 1) issue(`local overflow ${el.scrollWidth} > ${el.clientWidth}`);
    if (el.matches('.dm-series-line > svg')) {
      const plot = el.closest('.dm-series-plot').getBoundingClientRect();
      const path = el.querySelector('path');
      // Firefox includes stroke caps in the path's client rect. Compare the
      // centerline with SVG coordinates, then the entire SVG with the plot.
      const bounds = path?.getBBox();
      const view = el.viewBox.baseVal;
      if (outside(box, plot) || outside(plot, box) || !path?.getTotalLength() ||
          bounds.x < view.x || bounds.y < view.y || bounds.x + bounds.width > view.x + view.width ||
          bounds.y + bounds.height > view.y + view.height || getComputedStyle(path).stroke === 'none')
        issue('series missing, clipped or not aligned with plot');
    } else if (el.matches('svg, .dm-icon > span')) {
      const button = el.closest('button, .dm-drop-target, .dm-swatches label');
      if (el.matches('svg:not(.dm-gauge svg)') && (box.width < 10 || box.height < 10 || Math.abs(box.width - box.height) > 1 || !el.getBBox().width)) issue(`icon ${box.width}×${box.height}`);
      if (el.matches('svg.lucide')) {
        const stroke = el.matches('.dm-sidebar-item svg') ? 2.15 : el.matches('.dm-app-switcher > svg') ? 2.5 :
          el.matches('.dm-app-header > svg,.dm-header-action svg') ? 1.72 : el.closest('.dm-checkbox') ? 3 : el.matches('.dmx-glyph') ? 2.3 : 2;
        if (css.stroke === 'none' || Math.abs(parseFloat(css.strokeWidth) - stroke) > 0.01)
          issue(`Lucide stroke ${css.strokeWidth}, expected ${stroke}`);
      }
      if (button) {
        const b = button.getBoundingClientRect();
        if (outside(box, b) || Math.abs(box.y + box.height / 2 - b.y - b.height / 2) > 2 ||
            (button.matches('.dm-icon, .dm-checkbox') && Math.abs(box.x + box.width / 2 - b.x - b.width / 2) > 1)) issue('icon off center or clipped');
      }
    }
    const parent = el.closest('button, label, .dm-input-group, .dm-menu-item, .dm-badge, .dm-avatar, .dm-kbd, .dm-tabpanel, .dm-title, .dmx-header, .dmx-card');
    if (!parent || css.textOverflow === 'ellipsis') continue;
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width && outside(rect, parent.getBoundingClientRect(), 2)) issue(`text outside ${parent.className}`);
      }
    }
  }
  return issues;
}
