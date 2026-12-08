export type ShowtimeStatus = "upcoming" | "open" | "full" | "ended" | "cancelled" | (string & {});

/** Raw showtime record as returned by `GET /showtimes`. */
export interface ShowtimeApiRecord {
  showtime_id: string;
  movie_id: string;
  movie_name: string;
  cinema_id: string;
  cinema_name: string;
  room_id: string;
  room_name: string;
  start_time: string;
  end_time: string;
  language: string;
  subtitle_type: string | null;
  status: ShowtimeStatus;
  base_price: string;
  available_seats: number;
  is_active: boolean;
  /** Screening format; must be one the movie supports (movie_format). */
  format_id: string | null;
  format_name: string | null;
}

/** Showtime used by the UI: API record plus an `id` alias of `showtime_id`. */
export interface Showtime extends ShowtimeApiRecord {
  id: string;
}

export interface CreateShowtimeDTO {
  movie_id: string;
  room_id: string;
  start_time: string;
  end_time: string;
  language: string;
  subtitle_type: string | null;
  base_price: number;
  status?: ShowtimeStatus;
  is_active?: boolean;
  /** Omitted: the database picks the movie's cheapest format (create) or keeps the current one (update). */
  format_id?: string;
}

export type UpdateShowtimeDTO = Partial<CreateShowtimeDTO>;
