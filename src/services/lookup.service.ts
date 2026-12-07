import type { BaseCrudService } from "@/services/base-crud.service";
import { cinemaService } from "@/services/cinema.service";
import { movieService } from "@/services/movie.service";
import { roomService } from "@/services/room.service";
import type { OptionSource, SelectOption } from "@/types/form.types";

/** Upper bound for one lookup request: dropdown sources are small reference tables. */
const LOOKUP_LIMIT = 500;

/** Builds an option source that reads every record of a CRUD resource and maps it to options. */
export function crudOptionSource<T extends { id: string }>(
  key: string,
  service: Pick<BaseCrudService<T, unknown, unknown>, "getAll">,
  toLabel: (record: T) => string,
): OptionSource {
  return {
    key,
    load: async () => {
      const page = await service.getAll({ offset: 1, limit: LOOKUP_LIMIT });
      return page.results.map((record): SelectOption => ({
        value: String(record.id),
        label: toLabel(record),
      }));
    },
  };
}

export const lookupSources = {
  movies: crudOptionSource("movies", movieService, (movie) => movie.title),
  rooms: crudOptionSource("rooms", roomService, (room) =>
    [room.cinema_name, room.name, room.room_type?.toUpperCase()].filter(Boolean).join(" · "),
  ),
  cinemas: crudOptionSource("cinemas", cinemaService, (cinema) =>
    cinema.city ? `${cinema.name} · ${cinema.city}` : cinema.name,
  ),
} satisfies Record<string, OptionSource>;
