'use client';
import { useLayoutEffect, useRef, type MouseEvent as ReactMouseEvent } from 'react';

// MouseSensor otherwise accepts auxiliary buttons, including middle-click.
export function primaryOnly(listeners?: Record<string, Function>) {
  return listeners && {
    ...listeners,
    onMouseDown(event: ReactMouseEvent) {
      if (event.button === 0) listeners.onMouseDown(event);
    },
  };
}

// The threshold-crossing move starts the sensor but does not update its
// coordinates. Even later, the last hover can differ from the release point.
// The sensor can also end before React commits its active record, in which
// case dnd kit emits no onDragEnd. Own completion once, at native release,
// and use the most recent committed host guards without flushing React.
export function useDropTarget(scope: string, onRelease: (source: string, destination?: string) => void) {
  const latest = useRef(onRelease);
  const controller = useRef<AbortController | undefined>(undefined);
  function clear() {
    controller.current?.abort();
    controller.current = undefined;
  }
  useLayoutEffect(() => { latest.current = onRelease; });
  useLayoutEffect(() => clear, [scope]);
  function start(event: Event, source: string) {
    clear();
    const root = event.target instanceof Element ? event.target.closest('[data-dmx-drag-root]') : null;
    if (!root) return;
    const { ownerDocument } = root;
    controller.current = new AbortController();
    const options = { capture: true, once: true, signal: controller.current.signal };
    function finish(point?: MouseEvent | Touch) {
      clear();
      const hit = point && ownerDocument.elementFromPoint(point.clientX, point.clientY);
      const drop = hit?.closest<HTMLElement>('[data-dmx-drop]');
      const destination = drop?.closest('[data-dmx-drag-root]') === root ? drop.dataset.dmxDrop : undefined;
      latest.current(source, destination);
    }
    // Mirror sensor cancellation even before dnd kit can emit onDragCancel.
    ownerDocument.defaultView?.addEventListener('resize', () => finish(), options);
    ownerDocument.defaultView?.addEventListener('visibilitychange', () => finish(), options);
    ownerDocument.addEventListener('keydown', (key) => {
      if (key.code === 'Escape') finish();
    }, { ...options, once: false });
    if ('touches' in event) {
      const identifier = (event as TouchEvent).touches[0].identifier;
      ownerDocument.addEventListener('touchstart', () => finish(), options);
      ownerDocument.addEventListener('touchcancel', () => finish(), options);
      ownerDocument.addEventListener('touchend', (end) => {
        const point = end.changedTouches[0];
        finish(!end.touches.length && end.changedTouches.length === 1 && point.identifier === identifier
          ? point : undefined);
      }, options);
    } else {
      ownerDocument.addEventListener('mouseup', (end) => finish(end.button === 0 ? end : undefined), options);
    }
  }
  return { start, clear };
}
