import type { BaseCrudService } from "@/services/base-crud.service";
import { cinemaService } from "@/services/cinema.service";
import { movieService } from "@/services/movie.service";
import { roomService } from "@/services/room.service";
import type { OptionSource, SelectOption } from "@/types/form.types";
import type { ScreeningFormat } from "@/types/movie.types";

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

const surchargeFormatter = new Intl.NumberFormat("vi-VN");

function formatOptions(formats: ScreeningFormat[]): SelectOption[] {
  return formats
    .filter((format) => format.is_active)
    .map((format) => {
      const surcharge = Number(format.surcharge);
      return {
        value: format.id,
        label:
          surcharge > 0
            ? `${format.format_name} · +${surchargeFormatter.format(surcharge)} ₫`
            : format.format_name,
      };
    });
}

/**
 * Formats a showtime of this movie may use: the movie's own formats (movie_format), which the
 * database also enforces in trg_showtime_validate. Undefined until a movie is chosen.
 */
export function movieFormatSource(movieId: string | undefined): OptionSource | undefined {
  if (!movieId) return undefined;
  return {
    key: `movie-formats:${movieId}`,
    load: async () => formatOptions((await movieService.getById(movieId)).formats ?? []),
  };
}

export const lookupSources = {
  movies: crudOptionSource("movies", movieService, (movie) => movie.title),
  /** Movies a new title may continue (SEQUEL_OF); the release year tells remakes apart. */
  prequels: crudOptionSource("movie-prequels", movieService, (movie) =>
    movie.release_date ? `${movie.title} (${movie.release_date.slice(0, 4)})` : movie.title,
  ),
  rooms: crudOptionSource("rooms", roomService, (room) =>
    [room.cinema_name, room.name, room.room_type?.toUpperCase()].filter(Boolean).join(" · "),
  ),
  /** Active formats from the `format` table, for the movie form. */
  formats: {
    key: "formats",
    load: async () => formatOptions(await movieService.listFormats()),
  },
  cinemas: crudOptionSource("cinemas", cinemaService, (cinema) =>
    cinema.city ? `${cinema.name} · ${cinema.city}` : cinema.name,
  ),
} satisfies Record<string, OptionSource>;
