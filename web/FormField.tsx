import type { ComponentProps, ReactNode } from 'react'
import { Input } from './components/ui/input.tsx'
import { Label } from './components/ui/label.tsx'
import { NativeSelect, NativeSelectOption } from './components/ui/native-select.tsx'

type FieldProps = { label: string; name: string; hint?: string; problem?: string }

export function TextField({ label, name, hint, problem, ...input }: FieldProps & ComponentProps<'input'>) {
  return (
    <Field label={label} name={name} hint={hint} problem={problem}>
      <Input {...input} {...linkTo(name, hint, problem)} />
    </Field>
  )
}

type ChoiceProps = FieldProps & { choices: string[]; emptyChoice: string } & Omit<ComponentProps<'select'>, 'size'>

/** A list to choose from. The empty choice, such as "All", sends no value. */
export function ChoiceField({ label, name, hint, problem, choices, emptyChoice, ...select }: ChoiceProps) {
  return (
    <Field label={label} name={name} hint={hint} problem={problem}>
      <NativeSelect className="w-full" {...select} {...linkTo(name, hint, problem)}>
        <NativeSelectOption value="">{emptyChoice}</NativeSelectOption>
        {choices.map((choice) => (
          <NativeSelectOption key={choice}>{choice}</NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  )
}

/** Connects the input to its label, hint and problem, so that a screen reader reads them together. */
function linkTo(name: string, hint?: string, problem?: string) {
  const describedBy = [hint && `${name}-hint`, problem && `${name}-problem`].filter(Boolean).join(' ')
  return { id: name, name, 'aria-invalid': Boolean(problem), 'aria-describedby': describedBy || undefined }
}

function Field({ label, name, hint, problem, children }: FieldProps & { children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && (
        <p id={`${name}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {problem && (
        <p id={`${name}-problem`} className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </div>
  )
}
