import { BaseCrudService } from "@/services/base-crud.service";
import type { Cinema, CreateCinemaDTO, UpdateCinemaDTO } from "@/types/cinema.types";

export const cinemaService = new BaseCrudService<Cinema, CreateCinemaDTO, UpdateCinemaDTO>(
  "cinemas",
);
