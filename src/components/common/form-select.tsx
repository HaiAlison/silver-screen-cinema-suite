import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSelectOptions } from "@/hooks/cinema-queries";
import type { OptionSource, StaticOptions } from "@/types/form.types";

/** Radix Select reserves "" for "nothing chosen", so clearing uses its own value. */
const NONE_VALUE = "__none__";

export interface FormSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** Inline choices. */
  options?: StaticOptions | undefined;
  /** Choices loaded from the API (takes precedence over `options`). */
  source?: OptionSource | undefined;
  placeholder?: string;
  /** Adds a "None" choice that sets the value back to "". */
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Dropdown for a form field, fed by inline options or by an API lookup. */
export function FormSelect({
  id,
  value,
  onChange,
  options,
  source,
  placeholder = "Select an option",
  clearable = false,
  disabled = false,
  className,
}: FormSelectProps) {
  const { options: items, isLoading, error } = useSelectOptions(source, options);
  const empty = !isLoading && !error && items.length === 0;

  return (
    <Select
      value={value || (clearable ? NONE_VALUE : "")}
      onValueChange={(next) => onChange(next === NONE_VALUE ? "" : next)}
      disabled={disabled || isLoading || Boolean(error)}
    >
      <SelectTrigger id={id} className={className}>
        <SelectValue
          placeholder={
            isLoading
              ? "Loading options…"
              : error
                ? "Could not load options"
                : empty
                  ? "No options available"
                  : placeholder
          }
        />
      </SelectTrigger>
      <SelectContent>
        {clearable && <SelectItem value={NONE_VALUE}>— None —</SelectItem>}
        {items.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
