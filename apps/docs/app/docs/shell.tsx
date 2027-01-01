'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, Menu, Search, X, Copy, Check } from 'lucide-react';
import { Button, IconButton, Input, Select, ThemeProvider, type Theme } from '@darkmatter-ui/react';
import { useAppearance } from '../appearance';
import type { pages as index } from './source';

type Pages = typeof index;
function Navigation({ pages, close }: { pages: Pages; close?: () => void }) {
  const [query, set] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const current = usePathname();
  const router = useRouter();
  const normalized = query.trim().toLowerCase().replace(/[ -]/g, '');
  const matches = pages.filter((page) =>
    [page.title, page.group, page.description].some((s) =>
      s.toLowerCase().replace(/[ -]/g, '').includes(normalized),
    ),
  );
  const first = matches.find((p) => p.title.toLowerCase().replaceAll(' ', '') === normalized) ?? matches[0];
  function clear() {
    set('');
    search.current?.focus();
  }
  useEffect(() => {
    if (close) search.current?.focus();
    else document.querySelector('.guide-rail [aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [current, close]);
  return (
    <nav
      aria-label="Documentation"
      className="guide-nav"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && query) {
          event.preventDefault();
          event.stopPropagation();
          clear();
        }
      }}
    >
      <div className="guide-search">
        <Search size={14} aria-hidden />
        <Input
          aria-label="Search docs"
          ref={search}
          value={query}
          placeholder="Search docs"
          onChange={(event) => set(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && first) {
              event.preventDefault();
              router.push(first.url);
              set('');
              close?.();
            }
          }}
        />
        {query && (
          <Button variant="ghost" onClick={clear}>
            Clear
          </Button>
        )}
      </div>
      <div className="guide-scroll">
        {!matches.length && <p role="status">No results for “{query}”</p>}
        {Array.from(new Set(matches.map((p) => p.group))).map((group) => (
          <section key={group}>
            <h2>{group}</h2>
            {matches
              .filter((p) => p.group === group)
              .map((p) => (
                <Link
                  key={p.id}
                  prefetch={false}
                  href={p.url}
                  aria-current={current === p.url ? 'page' : undefined}
                  onClick={() => {
                    set('');
                    close?.();
                  }}
                >
                  {p.title}
                </Link>
              ))}
          </section>
        ))}
      </div>
    </nav>
  );
}
export function Shell({ pages, children }: { pages: Pages; children: React.ReactNode }) {
  const { theme, onThemeChange } = useAppearance();
  useEffect(() => {
    function change(event: Event) {
      const next = (event as CustomEvent).detail;
      if (
        event.target instanceof HTMLIFrameElement &&
        (next === 'system' || next === 'light' || next === 'dark')
      )
        onThemeChange(next);
    }
    document.addEventListener('preview-theme', change);
    return () => document.removeEventListener('preview-theme', change);
  }, [onThemeChange]);
  const path = usePathname();
  useEffect(() => {
    document.getElementById('guide-main')?.scrollTo(0, 0);
  }, [path]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, show] = useState(false);
  useEffect(() => {
    const media = matchMedia('(min-width: 768px)');
    function resize() {
      if (media.matches) dialog.current?.close();
    }
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, []);
  return (
    <ThemeProvider theme={theme} onThemeChange={onThemeChange} className="dm-ui guide">
      <a href="#guide-main" className="guide-skip">
        Skip to guide
      </a>
      <header className="guide-top">
        <IconButton
          label="Browse docs"
          tooltip={false}
          aria-haspopup="dialog"
          className="guide-menu"
          onClick={() => {
            show(true);
            dialog.current?.showModal();
          }}
        >
          <Menu size={16} />
        </IconButton>
        <a href="/">
          <ArrowLeft size={14} aria-hidden />
          Back to workspace
        </a>
        <span>Darkmatter UI</span>
        <Select aria-label="Theme" value={theme} onChange={(e) => onThemeChange(e.target.value as Theme)}>
          {['System', 'Light', 'Dark'].map((label) => (
            <option key={label} value={label.toLowerCase()}>
              {label}
            </option>
          ))}
        </Select>
      </header>
      <aside className="guide-rail">
        <Navigation pages={pages} />
      </aside>
      <dialog ref={dialog} aria-label="Browse docs" onClose={() => show(false)} className="guide-drawer">
        <IconButton label="Close navigation" tooltip={false} onClick={() => dialog.current?.close()}>
          <X size={16} />
        </IconButton>
        {open && <Navigation pages={pages} close={() => dialog.current?.close()} />}
      </dialog>
      <main id="guide-main" tabIndex={-1}>
        {children}
      </main>
    </ThemeProvider>
  );
}
export function Code({ label, text }: { label: string; text: string }) {
  const [message, set] = useState('');
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => set(''), 2200);
      return () => clearTimeout(timer);
    }
  }, [message]);
  return (
    <div className="guide-code">
      <div>
        <span>{label}</span>
        <Button
          variant="ghost"
          aria-label={'Copy ' + label}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              set('Copied');
            } catch {
              set('Select text to copy');
            }
          }}
        >
          {message === 'Copied' ? <Check size={13} /> : <Copy size={13} />}
          <span role="status">{message || 'Copy'}</span>
        </Button>
      </div>
      <pre tabIndex={0} aria-label={label}>
        <code>{text}</code>
      </pre>
    </div>
  );
}
