import { apiClient } from "@/services/api.client";
import { BaseCrudService } from "@/services/base-crud.service";
import type { CreateMovieDTO, Movie, ScreeningFormat, UpdateMovieDTO } from "@/types/movie.types";

/**
 * Reads go through `GET /movies`; writes go through the stored-procedure
 * endpoints, which run the movie triggers (status vs. scheduled showtimes, formats).
 */
class MovieService extends BaseCrudService<Movie, CreateMovieDTO, UpdateMovieDTO> {
  constructor() {
    super("movies");
  }

  override create(payload: CreateMovieDTO): Promise<Movie> {
    return apiClient.post<Movie>("/movies/procedure/create", payload);
  }

  override update(id: string, payload: UpdateMovieDTO): Promise<Movie> {
    const { title, description, duration_minutes, age_rating, release_date, end_date } = payload;
    const body: UpdateMovieDTO = {
      title,
      description,
      duration_minutes,
      age_rating,
      release_date,
      end_date,
      // An emptied end date in the edit form must clear the stored one.
      clear_end_date: payload.clear_end_date ?? !end_date,
      status: payload.status,
      original_language: payload.original_language,
      director: payload.director,
      poster_url: payload.poster_url,
      trailer_url: payload.trailer_url,
      format_ids: payload.format_ids?.length ? payload.format_ids : undefined,
      sequel_of_id: payload.sequel_of_id,
      // An emptied prequel in the edit form must unlink the stored one.
      clear_sequel: payload.clear_sequel ?? !payload.sequel_of_id,
    };
    return apiClient.patch<Movie>(`/movies/procedure/${encodeURIComponent(id)}`, body);
  }

  /** Every format that is not deleted, cheapest surcharge first (inactive ones included). */
  listFormats(): Promise<ScreeningFormat[]> {
    return apiClient.get<ScreeningFormat[]>("/movies/formats");
  }

  override delete(id: string): Promise<void> {
    return apiClient.delete(`/movies/procedure/${encodeURIComponent(id)}`);
  }
}

export const movieService = new MovieService();
