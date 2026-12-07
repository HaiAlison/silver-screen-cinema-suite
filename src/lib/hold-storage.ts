/**
 * Persists an open seat hold per showtime in localStorage so a page refresh (or reopening the
 * tab within the hold window) resumes the same pending booking instead of losing it.
 * Only identifiers and UI choices are stored; the booking itself is re-read from the API.
 */

export type StoredHoldStep = "combos" | "checkout";

export interface StoredHold {
  /** Logged-in account that created the hold (staff may hold for another customer). */
  ownerId: string;
  bookingId: string;
  bookingCode: string;
  deadline: number;
  seatIds: string[];
  attachedComboIds: string[];
  comboQuantities: Record<string, number>;
  step: StoredHoldStep;
}

const keyFor = (showtimeId: string) => `booking-hold:${showtimeId}`;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadStoredHold(showtimeId: string): StoredHold | null {
  const store = storage();
  const raw = store?.getItem(keyFor(showtimeId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredHold;
    if (!parsed.bookingId || !parsed.bookingCode || !(parsed.deadline > Date.now())) {
      store?.removeItem(keyFor(showtimeId));
      return null;
    }
    return parsed;
  } catch {
    store?.removeItem(keyFor(showtimeId));
    return null;
  }
}

export function saveStoredHold(showtimeId: string, hold: StoredHold): void {
  storage()?.setItem(keyFor(showtimeId), JSON.stringify(hold));
}

export function clearStoredHold(showtimeId: string): void {
  storage()?.removeItem(keyFor(showtimeId));
}
