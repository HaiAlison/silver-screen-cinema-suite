import { useState } from "react";
import { Minus, Plus, Popcorn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatVnd } from "@/lib/booking-format";
import { cn } from "@/lib/utils";
import type { CatalogCombo } from "@/types/booking-flow.types";

const MAX_PER_COMBO = 10;

export function ComboPicker({
  combos,
  quantities,
  onChange,
}: {
  combos: CatalogCombo[];
  quantities: Record<string, number>;
  onChange: (comboId: string, quantity: number) => void;
}) {
  return (
    <ul className="divide-y divide-border rounded-md border border-border">
      {combos.map((combo) => {
        const quantity = quantities[combo.id] ?? 0;
        return (
          <li key={combo.id} className="flex items-center gap-4 p-4">
            <ComboImage combo={combo} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{combo.name}</p>
              {combo.description && (
                <p className="mt-0.5 text-sm text-muted-foreground">{combo.description}</p>
              )}
              <p className="mt-1 text-sm font-medium text-primary">{formatVnd(combo.unit_price)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                disabled={quantity === 0}
                onClick={() => onChange(combo.id, quantity - 1)}
                aria-label={`Bớt ${combo.name}`}
              >
                <Minus className="size-4" />
              </Button>
              <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">
                {quantity}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                disabled={quantity >= MAX_PER_COMBO}
                onClick={() => onChange(combo.id, quantity + 1)}
                aria-label={`Thêm ${combo.name}`}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ComboImage({ combo }: { combo: CatalogCombo }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      <Popcorn className="size-7 text-primary" />
      {combo.image_url && (
        <img
          src={combo.image_url}
          alt={combo.name}
          className={cn(
            "absolute inset-0 size-full object-cover",
            loaded ? "opacity-100" : "opacity-0",
          )}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(false)}
        />
      )}
    </div>
  );
}
