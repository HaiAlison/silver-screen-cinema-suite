import { Checkbox } from "@/components/ui/checkbox";
import { useSelectOptions } from "@/hooks/cinema-queries";
import { cn } from "@/lib/utils";
import type { OptionSource, StaticOptions } from "@/types/form.types";

export interface FormMultiSelectProps {
  id?: string;
  /** Chosen values joined with commas (the form stores every field as a string). */
  value: string;
  onChange: (value: string) => void;
  options?: StaticOptions | undefined;
  source?: OptionSource | undefined;
  /** Shown when there is nothing to choose from. */
  emptyText?: string;
  className?: string;
}

function splitMultiValue(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Checkbox list for choosing several options, fed by inline options or an API lookup. */
export function FormMultiSelect({
  id,
  value,
  onChange,
  options,
  source,
  emptyText = "No options available",
  className,
}: FormMultiSelectProps) {
  const { options: items, isLoading, error } = useSelectOptions(source, options);
  const selected = new Set(splitMultiValue(value));

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading options…</p>;
  if (error) return <p className="text-sm text-destructive">Could not load options</p>;
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{emptyText}</p>;

  const toggle = (optionValue: string, checked: boolean) => {
    const listed = items.map((item) => item.value);
    const next = listed.filter((item) => (item === optionValue ? checked : selected.has(item)));
    // Keep chosen values that are not offered (e.g. a format that has since been deactivated).
    const unlisted = [...selected].filter((item) => !listed.includes(item));
    onChange([...next, ...unlisted].join(","));
  };

  return (
    <div id={id} role="group" className={cn("grid gap-2 sm:grid-cols-2", className)}>
      {items.map((option) => {
        const checkboxId = `${id ?? "multi"}-${option.value}`;
        return (
          <label
            key={option.value}
            htmlFor={checkboxId}
            className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:border-foreground/40"
          >
            <Checkbox
              id={checkboxId}
              checked={selected.has(option.value)}
              onCheckedChange={(checked) => toggle(option.value, checked === true)}
            />
            <span>{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}
