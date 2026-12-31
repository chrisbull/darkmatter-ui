import { Children, cloneElement, isValidElement, type ReactNode, type ComponentProps } from 'react';
type Box = Omit<ComponentProps<'div'>, 'title' | 'slot'>;
type Cell = Box & { asChild?: boolean };
// Keep the link (including its ref, router props and handlers) as the actual hit target.
export function cell(
  { asChild, children, className, ...props }: Cell,
  body: (label: ReactNode) => ReactNode,
) {
  if (!asChild)
    return (
      <div {...props} className={className}>
        {body(children)}
      </div>
    );
  const child = Children.only(children);
  if (!isValidElement<{ children?: ReactNode; className?: string }>(child))
    throw Error('asChild requires one element');
  return cloneElement(
    child,
    { ...props, ...child.props, className: [className, child.props.className].filter(Boolean).join(' ') },
    body(child.props.children),
  );
}
