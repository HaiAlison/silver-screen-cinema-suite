export type MovieStatus = "COMING_SOON" | "NOW_SHOWING" | "ENDED";
export type Format = { id: string; name: string };

export interface Movie {
  id: string;
  title: string;
  description?: string;
  type: string;
  rated: string;
  is_active: boolean;
  languages: string[];
  duration_minutes: number;
  release_date: Date;
  countries: string[];
  genres?: string[];
  directors: string[];
  actors: string[];
  trailer_url?: string;
  poster_url?: string;
  display_order?: number;
  format_ids: string[];

}

export type CreateMovieDTO = Omit<Movie, "id">;
export type UpdateMovieDTO = Partial<CreateMovieDTO>;