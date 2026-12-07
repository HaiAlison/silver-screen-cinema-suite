import { useMemo } from "react";

import { formatVnd } from "@/lib/booking-format";
import { cn } from "@/lib/utils";
import type { ShowtimeSeat } from "@/types/booking-flow.types";

interface SeatMapProps {
  seats: ShowtimeSeat[];
  selectedIds: ReadonlySet<string>;
  onToggle: (seat: ShowtimeSeat) => void;
}

/** Cinema seat grid: one row per seat row letter, screen on top, legend by seat type below. */
export function SeatMap({ seats, selectedIds, onToggle }: SeatMapProps) {
  const rows = useMemo(() => {
    const grouped = new Map<string, ShowtimeSeat[]>();
    for (const seat of seats) {
      const row = grouped.get(seat.row) ?? [];
      row.push(seat);
      grouped.set(seat.row, row);
    }
    return [...grouped.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([row, items]) => ({
        row,
        items: items.sort((a, b) => Number(a.col) - Number(b.col)),
      }));
  }, [seats]);

  const seatTypes = useMemo(() => {
    const types = new Map<string, { name: string; color: string; price: string }>();
    for (const seat of seats) {
      const key = `${seat.seat_type_code}-${seat.color ?? ""}`;
      if (!types.has(key)) {
        types.set(key, { name: seat.seat_type_name, color: seatColor(seat), price: seat.price });
      }
    }
    return [...types.values()];
  }, [seats]);

  return (
    <div>
      <div className="mx-auto mb-8 max-w-xl text-center">
        <div className="h-2 rounded-t-full bg-gradient-to-b from-foreground/70 to-foreground/10" />
        <p className="mt-2 text-xs uppercase tracking-[0.3em] text-muted-foreground">Màn hình</p>
      </div>
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto flex w-max flex-col gap-1.5">
          {rows.map(({ row, items }) => (
            <div key={row} className="flex items-center gap-1.5">
              <span className="w-5 text-center text-xs font-semibold text-muted-foreground">
                {row}
              </span>
              {items.map((seat) => {
                const selected = selectedIds.has(seat.id);
                return (
                  <button
                    key={seat.id}
                    type="button"
                    disabled={seat.is_booked}
                    onClick={() => onToggle(seat)}
                    aria-pressed={selected}
                    aria-label={`Ghế ${seat.seat_label}, ${seat.seat_type_name}, ${formatVnd(seat.price)}${seat.is_booked ? ", đã bán" : ""}`}
                    title={`${seat.seat_label} · ${seat.seat_type_name} · ${formatVnd(seat.price)}`}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-t-md rounded-b-sm border text-[10px] font-semibold transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      seat.is_booked
                        ? "cursor-not-allowed border-transparent bg-muted text-muted-foreground/40"
                        : selected
                          ? "scale-105 border-primary bg-primary text-primary-foreground"
                          : "bg-transparent text-foreground hover:scale-105",
                    )}
                    style={
                      !seat.is_booked && !selected
                        ? {
                            borderColor: seatColor(seat),
                            boxShadow: `inset 0 -3px 0 ${seatColor(seat)}`,
                          }
                        : undefined
                    }
                  >
                    {seat.is_booked ? "✕" : seat.col}
                  </button>
                );
              })}
              <span className="w-5 text-center text-xs font-semibold text-muted-foreground">
                {row}
              </span>
            </div>
          ))}
        </div>
      </div>
      <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-3 text-xs text-muted-foreground">
        {seatTypes.map((type) => (
          <li key={`${type.name}-${type.color}`} className="flex items-center gap-2">
            <span
              className="size-4 rounded-t-sm border"
              style={{ borderColor: type.color, boxShadow: `inset 0 -3px 0 ${type.color}` }}
            />
            {type.name} · {formatVnd(type.price)}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="size-4 rounded-t-sm border border-primary bg-primary" />
          Đang chọn
        </li>
        <li className="flex items-center gap-2">
          <span className="size-4 rounded-t-sm bg-muted" />
          Đã bán
        </li>
      </ul>
    </div>
  );
}

function seatColor(seat: ShowtimeSeat): string {
  return seat.color || "#9E9E9E";
}
