'use client';

import { useComposedRefs } from '@radix-ui/react-compose-refs';
import * as Primitive from '@radix-ui/react-dialog';
import { DismissableLayer } from '@radix-ui/react-dismissable-layer';
import { FocusScope } from '@radix-ui/react-focus-scope';
import { Portal } from '@radix-ui/react-portal';
import { Primitive as Base } from '@radix-ui/react-primitive';
import {
  createContext, isValidElement, useCallback, useContext, useId, useRef, useState,
  type AriaAttributes, type ComponentProps, type RefObject,
} from 'react';
import { part } from './parts.js';
import { usePortalHost } from './theme.js';

type Panel = {
  id: string;
  mountedId: string | undefined;
  setMountedId: (id: string | undefined) => void;
  trigger: RefObject<HTMLButtonElement | null>;
  open: boolean;
  close: () => void;
};
const NonModal = createContext<Panel | null>(null);

export function Root({ open, defaultOpen, onOpenChange, modal = true, ...props }: ComponentProps<typeof Primitive.Root>) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [mountedId, setMountedId] = useState<string>();
  const [local, setLocal] = useState(defaultOpen ?? false);
  const current = open ?? local;
  function change(next: boolean) {
    if (open === undefined) setLocal(next);
    onOpenChange?.(next);
  }
  const panel = modal ? null : { id, trigger, mountedId, setMountedId, open: current, close: () => change(false) };
  return (
    <NonModal.Provider value={panel}>
      <Primitive.Root {...props} modal={modal} open={current} onOpenChange={change} />
    </NonModal.Provider>
  );
}
export function Trigger({ ref, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  const panel = useContext(NonModal);
  const merged = useComposedRefs(ref, panel?.trigger);
  const controls = panel && { 'aria-controls': panel.open ? panel.mountedId : undefined };
  return <Primitive.Trigger {...controls} {...props} ref={merged} />;
}
export const Close = Primitive.Close;
export function Title({ className, ...props }: ComponentProps<typeof Primitive.Title>) {
  const panel = useContext(NonModal);
  const id = useId();
  // Dialog.Title resolves a custom ID via its modal context after mount.
  // A nonmodal scope needs the final ID on the initial DOM commit.
  if (panel) return <Base.h2 id={id} data-dm-title={panel.id} {...props} className={part('title', className)} />;
  return <Primitive.Title {...props} className={part('title', className)} />;
}
export function Description({ className, ...props }: ComponentProps<typeof Primitive.Description>) {
  const panel = useContext(NonModal);
  const id = useId();
  if (panel) return <Base.p id={id} data-dm-description={panel.id} {...props} className={part('description', className)} />;
  return <Primitive.Description {...props} className={part('description', className)} />;
}

// Read the mounted DOM, not JSX: a slot can supply its own ID, and a child
// component can conditionally render, move or remove a description.
function usePanelLinks({ id, setMountedId }: Panel) {
  const [title, setTitle] = useState<string>();
  const [description, setDescription] = useState<string>();
  const observe = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    function ids(container: HTMLElement, attribute: string) {
      return Array.from(container.querySelectorAll(`[${attribute}]`))
        .filter(element => element.getAttribute(attribute) === id && element.id)
        .map(element => element.id).join(' ') || undefined;
    }
    function sync(container: HTMLElement) {
      setMountedId(container.id || undefined);
      setTitle(ids(container, 'data-dm-title'));
      setDescription(ids(container, 'data-dm-description'));
    }
    sync(node);
    const observer = new MutationObserver(() => sync(node));
    observer.observe(node, { childList: true, subtree: true, attributeFilter: ['id'] });
    return () => {
      observer.disconnect();
      setMountedId(undefined);
    };
  }, [id, setMountedId]);
  return { title, description, observe };
}

type ContentProps = ComponentProps<typeof Primitive.Content>;

// Dialog.Content always gives its document-level layer an onDismiss callback.
// For nonmodal panels compose the Radix parts without that callback: outside
// interactions are opt-out, but Escape belongs only to the focused panel.
function PanelContent({ panel, onOpenAutoFocus, onCloseAutoFocus, onKeyDown, onEscapeKeyDown,
  onInteractOutside, ...props }: ContentProps & { panel: Panel }) {
  const outside = useRef(false);
  const { title, description, observe } = usePanelLinks(panel);
  const mergedRef = useComposedRefs(props.ref, observe);
  const slot = props.asChild && isValidElement<AriaAttributes>(props.children) ? props.children.props : undefined;
  const directName = slot?.['aria-label'] ?? props['aria-label'];
  // Slot concatenates description lists. An explicit child value (even
  // undefined) replaces the generated relationship rather than adding to it.
  const describedBy = slot && 'aria-describedby' in slot ? undefined
    : 'aria-describedby' in props ? props['aria-describedby'] : description;
  return (
    <FocusScope asChild loop onMountAutoFocus={onOpenAutoFocus} onUnmountAutoFocus={event => {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      if (outside.current) event.preventDefault();
      else if (panel.trigger.current?.isConnected) {
        event.preventDefault();
        panel.trigger.current.focus();
      }
    }}>
      <DismissableLayer role="dialog" id={panel.id} data-state={panel.open ? 'open' : 'closed'}
        aria-labelledby={directName ? undefined : title} {...props} aria-describedby={describedBy} ref={mergedRef}
        onInteractOutside={event => {
          onInteractOutside?.(event);
          if (!panel.open || event.defaultPrevented || panel.trigger.current?.contains(event.target as Node)) return;
          outside.current = true;
          panel.close();
        }}
        onKeyDown={event => {
          onKeyDown?.(event);
          if (!panel.open || event.key !== 'Escape' || event.defaultPrevented ||
            event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 ||
            !event.currentTarget.contains(event.target as Node)) return;
          onEscapeKeyDown?.(event.nativeEvent);
          if (!event.nativeEvent.defaultPrevented) {
            event.preventDefault();
            panel.close();
          }
        }} />
    </FocusScope>
  );
}

export function Content({ className, forceMount, ...props }: ContentProps) {
  const host = usePortalHost();
  const panel = useContext(NonModal);
  if (host === null) return null;
  const classes = part('dialog', className);
  if (panel) {
    if (!panel.open && !forceMount) return null;
    return (
      <Portal asChild container={host}>
        <PanelContent {...props} panel={panel} className={classes} />
      </Portal>
    );
  }
  return (
    <Primitive.Portal container={host} forceMount={forceMount}>
      <Primitive.Overlay className={part('overlay')} />
      <Primitive.Content {...props} forceMount={forceMount} className={classes}
        onEscapeKeyDown={event => {
          // Radix handles modal Escape during document capture. Leave active
          // embedded controls to consume the original event on the way up.
          if (event.target instanceof Element && event.target.hasAttribute('data-dm-escape')) {
            event.preventDefault();
            return;
          }
          props.onEscapeKeyDown?.(event);
        }} />
    </Primitive.Portal>
  );
}
