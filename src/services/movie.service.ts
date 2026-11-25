import { BaseCrudService } from "@/services/base-crud.service";
import type { Movie, CreateMovieDTO, UpdateMovieDTO } from "@/types/movie.types";

export const movieService = new BaseCrudService<Movie, CreateMovieDTO, UpdateMovieDTO>("movies");
