import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { type ComponentProps, type ReactNode } from 'react';

interface FieldProps {
    id: string;
    label: string;
    /** The message of the server, if the entry was not accepted. */
    error?: string;
}

export function Field({ id, label, error, children }: FieldProps & { children: ReactNode }) {
    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            {children}
            <InputError id={`${id}-fehler`} message={error} />
        </div>
    );
}

export function TextField({ label, error, ...props }: FieldProps & ComponentProps<typeof Input>) {
    return (
        <Field id={props.id} label={label} error={error}>
            <Input aria-invalid={Boolean(error)} aria-describedby={`${props.id}-fehler`} {...props} />
        </Field>
    );
}

export function TextAreaField({ label, error, ...props }: FieldProps & ComponentProps<typeof Textarea>) {
    return (
        <Field id={props.id} label={label} error={error}>
            <Textarea aria-invalid={Boolean(error)} aria-describedby={`${props.id}-fehler`} {...props} />
        </Field>
    );
}

interface SelectFieldProps<Value extends string> extends FieldProps {
    value: Value;
    onValueChange: (value: Value) => void;
    options: { value: Value; label: ReactNode }[];
}

export function SelectField<Value extends string>({ id, label, error, value, onValueChange, options }: SelectFieldProps<Value>) {
    return (
        <Field id={id} label={label} error={error}>
            <Select value={value} onValueChange={(value) => onValueChange(value as Value)}>
                <SelectTrigger id={id} aria-invalid={Boolean(error)} aria-describedby={`${id}-fehler`}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );
}
