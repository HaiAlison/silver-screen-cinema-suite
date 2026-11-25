import { BaseCrudService } from "@/services/base-crud.service";
import type { Showtime, CreateShowtimeDTO, UpdateShowtimeDTO } from "@/types/showtime.types";

export const showtimeService = new BaseCrudService<Showtime, CreateShowtimeDTO, UpdateShowtimeDTO>(
  "showtimes",
);
