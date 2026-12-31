import type { ComponentProps, ReactNode } from 'react';
import { part } from './parts.js';
import { cell } from './cell.js';
import { Badge, type BadgeProps } from './controls.js';

export type AppShellProps = ComponentProps<'div'> & {
  sidebar?: ReactNode;
  header?: ReactNode;
  banner?: ReactNode;
  status?: ReactNode;
  sidePanel?: ReactNode;
  mainId?: string;
  mainClassName?: string;
};
export function AppShell({
  sidebar,
  header,
  banner,
  status,
  sidePanel,
  children,
  mainId = 'main',
  mainClassName,
  className,
  ...props
}: AppShellProps) {
  return (
    <div {...props} className={part('app-shell', className)}>
      <a href={'#' + mainId} className="dm-skip">
        Skip to content
      </a>
      {banner && <div className="dm-app-banner">{banner}</div>}
      <div className="dm-app-body">
        {sidebar}
        <main id={mainId} tabIndex={-1} className={part('app-main', mainClassName)}>
          {header}
          <div className="dm-app-area">
            <div className="dm-app-scroll">{children}</div>
            {sidePanel}
          </div>
        </main>
      </div>
      {status}
    </div>
  );
}
type HeaderProps = Omit<ComponentProps<'header'>, 'title'> & {
  icon?: ReactNode;
  title?: ReactNode;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
};
export function AppHeader({ icon, title, breadcrumb, actions, children, className, ...props }: HeaderProps) {
  return (
    <header {...props} className={part('app-header', className)}>
      {icon}
      {title != null && <span className="dm-app-title">{title}</span>}
      {breadcrumb && <span className="dm-app-crumb">{breadcrumb}</span>}
      {children}
      {actions && <div className="dm-header-actions">{actions}</div>}
    </header>
  );
}
export function HeaderAction({
  asChild,
  children,
  className,
  ...props
}: ComponentProps<'button'> & { asChild?: boolean }) {
  const name = part('header-action', className);
  return asChild ? (
    cell({ asChild, children, className: name, ...props } as Parameters<typeof cell>[0], (label) => label)
  ) : (
    <button type="button" {...props} className={name}>
      {children}
    </button>
  );
}
export function StatusBar({ className, ...props }: ComponentProps<'footer'>) {
  return <footer {...props} className={part('status-bar', className)} />;
}
export function StatusChip({
  asChild,
  tone = 'neutral',
  children,
  className,
  ...props
}: BadgeProps & { asChild?: boolean }) {
  const name = part('status-chip', className);
  return asChild ? (
    cell(
      { asChild, children, className: name + ' dm-badge', 'data-tone': tone, ...props } as Parameters<
        typeof cell
      >[0],
      (label) => label,
    )
  ) : (
    <Badge {...props} className={name} tone={tone}>
      {children}
    </Badge>
  );
}
export function SidebarHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={part('sidebar-header', className)} />;
}
export function SidebarFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={part('sidebar-footer', className)} />;
}
