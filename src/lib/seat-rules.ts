import type { ShowtimeSeat } from "@/types/booking-flow.types";

/**
 * Client-side mirror of the seat semantic constraints (báo cáo BTL1, mục 3.2 & 3.4).
 * The database stays the source of truth; these checks only give instant feedback
 * before a hold is requested.
 */

/** 3.4 – a pending booking holds its seats for 15 minutes (`expire_at = now() + 15 min`). */
export const HOLD_MINUTES = 15;

/** 3.2 – at most 8 tickets in one booking (anti-scalping). */
export const MAX_SEATS_PER_BOOKING = 8;

const SWEETBOX_CODE = "sweetbox";

export function isSweetbox(seat: Pick<ShowtimeSeat, "seat_type_code">): boolean {
  return seat.seat_type_code.toLowerCase() === SWEETBOX_CODE;
}

/**
 * Returns the first rule the selection breaks, or null when it can be held.
 * - 3.2 Sweetbox seats are sold in pairs: their count must be even.
 * - 3.2 Single empty seat rule, identical to trigger `fn_trg_check_single_seat_gap`:
 *   within a row, split into blocks at aisles (a jump in column numbers), a run of exactly
 *   one empty seat is rejected when it touches one of the seats being selected, whether
 *   the other side is another taken seat, an aisle or the end of the row.
 */
export function validateSeatSelection(
  allSeats: ShowtimeSeat[],
  selectedIds: ReadonlySet<string>,
): string | null {
  if (selectedIds.size === 0) return "Vui lòng chọn ít nhất 1 ghế.";
  if (selectedIds.size > MAX_SEATS_PER_BOOKING) {
    return `Mỗi đơn chỉ được đặt tối đa ${MAX_SEATS_PER_BOOKING} ghế.`;
  }

  const selected = allSeats.filter((seat) => selectedIds.has(seat.id));
  const sweetboxCount = selected.filter(isSweetbox).length;
  if (sweetboxCount % 2 !== 0) {
    return "Ghế Sweetbox là ghế đôi: số ghế Sweetbox phải là số chẵn (chọn theo cặp).";
  }

  const rows = new Set(selected.map((seat) => seat.row));
  for (const row of rows) {
    const gap = findSingleSeatGap(
      allSeats.filter((seat) => seat.row === row),
      selectedIds,
    );
    if (gap) {
      return `Không được để trống 1 ghế lẻ: ghế ${gap} sẽ bị bỏ trống giữa các ghế đã chọn/đã bán hoặc sát lối đi. Vui lòng chọn ghế liền kề.`;
    }
  }
  return null;
}

/** Returns the label of the lone empty seat this selection would leave in a row, if any. */
function findSingleSeatGap(
  rowSeats: ShowtimeSeat[],
  selectedIds: ReadonlySet<string>,
): string | null {
  const ordered = [...rowSeats].sort((a, b) => Number(a.col) - Number(b.col));
  let prevCol: number | null = null;
  let emptyRun = 0;
  let emptySeat: ShowtimeSeat | null = null;
  let prevWasMine = false;

  for (const seat of ordered) {
    const col = Number(seat.col);
    if (prevCol !== null && col > prevCol + 1) {
      // Aisle: a lone empty seat right after one of ours is stranded against it.
      if (emptyRun === 1 && prevWasMine) return emptySeat?.seat_label ?? null;
      emptyRun = 0;
      prevWasMine = false;
    }
    prevCol = col;

    const mine = selectedIds.has(seat.id);
    const occupied = seat.is_booked || mine;
    if (!occupied) {
      emptyRun += 1;
      emptySeat = seat;
    } else {
      if (emptyRun === 1 && (mine || prevWasMine)) return emptySeat?.seat_label ?? null;
      emptyRun = 0;
      prevWasMine = mine;
    }
  }

  if (emptyRun === 1 && prevWasMine) return emptySeat?.seat_label ?? null;
  return null;
}

/** 3.3 – minimum age implied by a movie rating (P/K → 0, T13/C13 → 13, …). */
export function minimumAge(rating: string): number {
  const normalized = rating.toUpperCase();
  if (normalized.includes("18")) return 18;
  if (normalized.includes("16")) return 16;
  if (normalized.includes("13")) return 13;
  return 0;
}
