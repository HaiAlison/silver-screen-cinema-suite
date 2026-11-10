export type MovieStatus = "COMING_SOON" | "NOW_SHOWING" | "ENDED";
export type Format = { id: string; name: string };

export interface Movie {
  id: string;
  title: string;
  duration: number;
  releaseDate: string;
  endDate: string;
  ageRestriction: string;
  description: string;
  posterUrl: string;
  trailerUrl: string;
  status: MovieStatus;
  formats: Format[];
}

export type CreateMovieDTO = Omit<Movie, "id">;
export type UpdateMovieDTO = Partial<CreateMovieDTO>;