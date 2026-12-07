import { describe, expect, it } from "vitest";

import { minimumAge, validateSeatSelection } from "@/lib/seat-rules";
import type { ShowtimeSeat } from "@/types/booking-flow.types";

function row(
  label: string,
  cols: number[],
  options: { booked?: number[]; type?: string } = {},
): ShowtimeSeat[] {
  return cols.map((col) => ({
    id: `${label}${col}`,
    row: label,
    col: String(col),
    seat_label: `${label}${col}`,
    seat_type_id: "t",
    seat_type_code: options.type ?? "standard",
    seat_type_name: "Ghế",
    surcharge: "0",
    color: null,
    price: "90000",
    is_booked: options.booked?.includes(col) ?? false,
  }));
}

const ids = (...labels: string[]) => new Set(labels);
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe("validateSeatSelection", () => {
  it("accepts adjacent seats in the middle of a row", () => {
    expect(validateSeatSelection(row("E", range(1, 12)), ids("E6", "E7"))).toBeNull();
  });

  it("rejects leaving one empty seat between two selected seats", () => {
    expect(validateSeatSelection(row("E", range(1, 12)), ids("E5", "E7"))).toMatch(/E6/);
  });

  it("rejects leaving one empty seat at the row end", () => {
    expect(validateSeatSelection(row("E", range(1, 12)), ids("E2", "E3"))).toMatch(/E1/);
    expect(validateSeatSelection(row("E", range(1, 12)), ids("E10", "E11"))).toMatch(/E12/);
  });

  it("rejects leaving one empty seat next to a booked seat", () => {
    const seats = row("E", range(1, 12), { booked: [5] });
    expect(validateSeatSelection(seats, ids("E7", "E8"))).toMatch(/E6/);
    expect(validateSeatSelection(seats, ids("E6", "E7"))).toBeNull();
  });

  it("treats a column jump as an aisle", () => {
    const seats = row("E", [...range(1, 4), ...range(6, 12)]);
    expect(validateSeatSelection(seats, ids("E2", "E3"))).toMatch(/E[14]/);
    expect(validateSeatSelection(seats, ids("E3", "E4"))).toBeNull();
  });

  it("ignores lone seats the selection did not create", () => {
    const seats = row("A", range(1, 12), { booked: range(1, 11) });
    expect(
      validateSeatSelection([...seats, ...row("B", range(1, 12))], ids("B5", "B6", "B7")),
    ).toBeNull();
  });

  it("requires sweetbox seats in pairs", () => {
    const seats = row("L", range(1, 12), { type: "sweetbox" });
    expect(validateSeatSelection(seats, ids("L1"))).toMatch(/Sweetbox/);
    expect(validateSeatSelection(seats, ids("L1", "L2"))).toBeNull();
  });

  it("caps a booking at 8 seats", () => {
    const seats = row("C", range(1, 12));
    expect(validateSeatSelection(seats, ids(...range(1, 9).map((c) => `C${c}`)))).toMatch(/8/);
  });
});

describe("minimumAge", () => {
  it("maps ratings to ages", () => {
    expect(minimumAge("P")).toBe(0);
    expect(minimumAge("T13")).toBe(13);
    expect(minimumAge("t16")).toBe(16);
    expect(minimumAge("C18")).toBe(18);
  });
});
