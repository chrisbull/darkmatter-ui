'use client';
import { cloneElement, useId, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { Button, Input, type ButtonProps, type InputProps } from './controls.js';
import { part } from './parts.js';
import { useValue } from './state.js';

export type Choice = { id: string; label: string; disabled?: boolean };
type Group = Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> & { label: string };
export function ButtonGroup({ label, className, ...props }: Group) {
  return <div {...props} role="group" aria-label={label} className={part('cluster', className)} />;
}
export type ToggleProps = ButtonProps & {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
};
export function Toggle({ pressed, defaultPressed = false, onPressedChange, onClick, ...props }: ToggleProps) {
  const [active, set] = useValue(pressed, defaultPressed, onPressedChange);
  return (
    <Button
      {...props}
      aria-pressed={active}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) set(!active);
      }}
    />
  );
}
export type ToggleGroupProps = Group & {
  options: readonly Choice[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  multiple?: boolean;
  disabled?: boolean;
  onChange?: (ids: readonly string[]) => void;
};
export function ToggleGroup({
  options,
  value,
  defaultValue = [],
  multiple,
  disabled,
  onChange,
  ...props
}: ToggleGroupProps) {
  const [ids, set] = useValue(value, defaultValue, onChange);
  return (
    <ButtonGroup {...props}>
      {options.map(({ id, label, disabled: locked }) => (
        <Toggle
          key={id}
          disabled={locked || disabled}
          pressed={ids.includes(id)}
          onPressedChange={(on) => set(on ? (multiple ? [...ids, id] : [id]) : ids.filter((i) => i !== id))}
          onKeyDown={(e) => {
            const buttons = Array.from(
              e.currentTarget.parentElement!.querySelectorAll('button:enabled'),
            ) as HTMLButtonElement[];
            const i = buttons.indexOf(e.currentTarget);
            const next = (
              { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: buttons.length - 1 } as Record<
                string,
                number
              >
            )[e.key];
            if (next !== undefined) {
              e.preventDefault();
              buttons.at(next % buttons.length)?.focus();
            }
          }}
        >
          {label}
        </Toggle>
      ))}
    </ButtonGroup>
  );
}
export function Label({ className, ...props }: ComponentProps<'label'>) {
  return <label {...props} className={part('label', className)} />;
}
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea {...props} className={part('input', className)} />;
}
export type FieldProps = Omit<ComponentProps<'div'>, 'children'> & {
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
  children: ReactElement<Pick<InputProps, 'id' | 'aria-describedby' | 'aria-invalid'>>;
};
export function Field({ label, help, error, children, className, ...props }: FieldProps) {
  const uid = useId(),
    id = children.props.id || uid;
  const description = [children.props['aria-describedby'], help && uid + '-help', error && uid + '-error']
    .filter(Boolean)
    .join(' ');
  return (
    <div {...props} className={part('field', className)}>
      <Label htmlFor={id}>{label}</Label>
      {cloneElement(children, {
        id,
        'aria-describedby': description || undefined,
        'aria-invalid': error ? true : children.props['aria-invalid'],
      })}
      {help && <small id={uid + '-help'}>{help}</small>}
      {error && (
        <small className="dm-error" id={uid + '-error'}>
          {error}
        </small>
      )}
    </div>
  );
}
export function InputGroup({
  leading,
  trailing,
  children,
  className,
  onClick,
  ...props
}: ComponentProps<'div'> & { leading?: ReactNode; trailing?: ReactNode }) {
  return (
    <div
      {...props}
      className={part('input-group', className)}
      onClick={(e) => {
        onClick?.(e);
        if (
          !e.defaultPrevented &&
          !(e.target as Element).closest('button,a,input,textarea,select,[tabindex]')
        )
          e.currentTarget.querySelector<HTMLElement>('input,textarea')?.focus();
      }}
    >
      {leading}
      {children}
      {trailing}
    </div>
  );
}
export function InputOTP({ maxLength = 6, className, ...props }: Omit<InputProps, 'type'>) {
  return (
    <Input
      inputMode="numeric"
      pattern={`[0-9]{${maxLength}}`}
      {...props}
      type="text"
      maxLength={maxLength}
      autoComplete="one-time-code"
      className={part('otp', className)}
    />
  );
}
export function NumberInput(props: Omit<InputProps, 'type'>) {
  return <Input {...props} type="number" />;
}
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select {...props} className={part('input', className)} />;
}
export function Switch({ className, ...props }: Omit<InputProps, 'type'>) {
  return <input {...props} type="checkbox" role="switch" className={part('switch', className)} />;
}
export function Slider({ label, className, ...props }: Omit<InputProps, 'type'> & { label: string }) {
  return <input {...props} type="range" aria-label={label} className={part('slider', className)} />;
}
export type RadioGroupProps = Group & {
  name?: string;
  options: readonly Choice[];
  disabled?: boolean;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
};
export function RadioGroup({
  label,
  options,
  name,
  disabled,
  required,
  value,
  defaultValue = '',
  onChange,
  className,
  ...props
}: RadioGroupProps) {
  const uid = useId();
  const [selected, set] = useValue(value, defaultValue, onChange);
  return (
    <div {...props} role="radiogroup" aria-label={label} className={part('cluster', className)}>
      {options.map((item) => (
        <Label key={item.id}>
          <input
            type="radio"
            className="dm-ui dm-radio"
            name={name || uid}
            value={item.id}
            checked={selected === item.id}
            required={required}
            disabled={disabled || item.disabled}
            onChange={() => set(item.id)}
          />
          {item.label}
        </Label>
      ))}
    </div>
  );
}
