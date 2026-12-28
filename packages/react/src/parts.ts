export function part(name: string, className?: string) {
  return `dm-ui dm-${name}${className ? ` ${className}` : ''}`;
}
