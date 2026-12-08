/** Mirrors `movie_status_enum` in the database. */
export type MovieStatus = "coming_soon" | "now_showing" | "ended" | "inactive";

export const MOVIE_STATUSES: readonly MovieStatus[] = [
  "coming_soon",
  "now_showing",
  "ended",
  "inactive",
];

export const MOVIE_STATUS_LABELS: Record<MovieStatus, string> = {
  coming_soon: "Coming soon",
  now_showing: "Now showing",
  ended: "Ended",
  inactive: "Inactive",
};

/** Row of the `format` table (`GET /movies/formats`, and `formats` of `GET /movies/:id`). */
export interface ScreeningFormat {
  id: string;
  format_name: string;
  description: string;
  /** Decimal string, e.g. "55000.00". */
  surcharge: string;
  is_active: boolean;
}

/** Prequel or sequel of a movie (SEQUEL_OF), as `GET /movies/:id` embeds it. */
export interface MovieSeriesLink {
  id: string;
  title: string;
  release_date: string;
}

/** `GET /movies` item; field names follow the NestJS API exactly. */
export interface Movie {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  age_rating: string;
  original_language: string | null;
  director: string | null;
  poster_url: string | null;
  trailer_url: string | null;
  status: MovieStatus;
  release_date: string;
  end_date: string | null;
  is_now_showing: boolean;
  total_formats: number;
  max_format_surcharge: string;
  movie_tier: string;
  /** Prequel of this movie (`movie.sequel_of_id`, recursive SEQUEL_OF relationship). */
  sequel_of_id: string | null;
  /** Prequel and sequels; only `GET /movies/:id` returns them. */
  sequel_of?: MovieSeriesLink | null;
  sequels?: MovieSeriesLink[];
  /** Formats the movie supports (movie_format); only `GET /movies/:id` returns them. */
  formats?: ScreeningFormat[];
  /** Create-only inputs; `GET /movies` does not return them. */
  genres?: string[];
  actors?: string[];
  format_ids?: string[];
}

/** Body of `POST /movies/procedure/create` (`sp_insert_movie`). */
export interface CreateMovieDTO {
  title: string;
  description: string;
  duration_minutes: number;
  age_rating: string;
  release_date: string;
  end_date?: string | undefined;
  status?: MovieStatus | undefined;
  original_language?: string | undefined;
  director?: string | undefined;
  poster_url?: string | undefined;
  trailer_url?: string | undefined;
  genres?: string[] | undefined;
  actors?: string[] | undefined;
  format_ids?: string[] | undefined;
  /** Prequel id; the database rejects self links, cycles and a sequel released before it. */
  sequel_of_id?: string | undefined;
}

/**
 * Body of `PATCH /movies/procedure/:id` (`sp_update_movie`). Genres and actors are not updatable
 * there; `format_ids` replaces the movie's formats (omit it to keep them).
 */
export type UpdateMovieDTO = {
  [K in keyof Omit<CreateMovieDTO, "genres" | "actors">]?: CreateMovieDTO[K] | undefined;
} & {
  clear_end_date?: boolean | undefined;
  /** Unlinks the prequel (`sequel_of_id` back to NULL). */
  clear_sequel?: boolean | undefined;
};
