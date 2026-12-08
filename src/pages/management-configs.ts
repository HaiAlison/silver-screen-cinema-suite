import type { EntityPageConfig } from "@/pages/entity-management-page";
import { comboService } from "@/services/combo.service";
import { MovieDetailView } from "@/components/movies/movie-detail-view";
import { lookupSources, movieFormatSource } from "@/services/lookup.service";
import { movieService } from "@/services/movie.service";
import { roomService } from "@/services/room.service";
import { showtimeService } from "@/services/showtime.service";
import type { Combo, CreateComboDTO, UpdateComboDTO } from "@/types/combo.types";
import {
  MOVIE_STATUSES,
  MOVIE_STATUS_LABELS,
  type CreateMovieDTO,
  type Movie,
  type MovieStatus,
  type UpdateMovieDTO,
} from "@/types/movie.types";
import type { Room, CreateRoomDTO, UpdateRoomDTO } from "@/types/room.types";
import type { Showtime, CreateShowtimeDTO, UpdateShowtimeDTO } from "@/types/showtime.types";

const AGE_RATINGS = ["P", "K", "C13", "C16", "C18", "T13", "T16", "T18"];
const ROOM_TYPES = [
  { value: "standard", label: "Standard" },
  { value: "imax", label: "IMAX" },
  { value: "4dx", label: "4DX" },
];
const SHOWTIME_LANGUAGES = [
  { value: "vi", label: "Vietnamese (vi)" },
  { value: "en", label: "English (en)" },
  { value: "ko", label: "Korean (ko)" },
  { value: "ja", label: "Japanese (ja)" },
  { value: "zh", label: "Chinese (zh)" },
  { value: "th", label: "Thai (th)" },
  { value: "fr", label: "French (fr)" },
];
const SUBTITLE_TYPES = [
  { value: "subtitled", label: "Subtitled" },
  { value: "dubbed", label: "Dubbed" },
  { value: "original", label: "Original" },
];
const SHOWTIME_STATUSES = ["upcoming", "open", "full", "ended", "cancelled"];
const MEMBERSHIP_LEVELS = [
  { value: "standard", label: "Standard" },
  { value: "vip", label: "VIP" },
  { value: "vvip", label: "VVIP" },
];

/** `datetime-local` value (local time) to the ISO string the API stores. */
function toIsoDateTime(value: string | undefined): string {
  if (!value) return "";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
}

/** `YYYY-MM-DD` part of an API date, or a dash when missing. */
function toDateOnly(value: unknown): string {
  if (value instanceof Date) return value.toISOString().split("T")[0] ?? "—";
  if (typeof value === "string" && value) return value.split("T")[0] ?? value;
  return "—";
}

function parseList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export const moviePageConfig: EntityPageConfig<Movie, CreateMovieDTO, UpdateMovieDTO> = {
  resource: "movies",
  title: "Movies",
  eyebrow: "CATALOGUE",
  description: "Manage titles currently on screen and in the release pipeline.",
  iconLabel: "FILM LIBRARY",
  emptyTitle: "No movies found",
  emptyDescription: "Try adjusting your search or add a movie to the catalogue.",
  service: movieService,
  DetailView: MovieDetailView,
  // The list rows carry no formats; the edit form needs them pre-ticked.
  loadEditRecord: async (record) => {
    const movie = await movieService.getById(record.id);
    return { ...record, ...movie, format_ids: (movie.formats ?? []).map((format) => format.id) };
  },
  columns: [
    { key: "title", label: "Title", sortable: true },
    {
      key: "duration_minutes",
      label: "Runtime",
      sortable: true,
      format: (value) => `${value ?? 0} min`,
    },
    {
      key: "release_date",
      label: "Release date",
      sortable: true,
      format: (value) => toDateOnly(value),
    },
    { key: "end_date", label: "End date", format: (value) => toDateOnly(value) },
    { key: "age_rating", label: "Rated" },
    {
      key: "status",
      label: "Status",
      sortable: true,
      format: (value) => MOVIE_STATUS_LABELS[value as MovieStatus] ?? String(value ?? "—"),
    },
    {
      key: "is_now_showing",
      label: "On screen",
      format: (value) => (value ? "Yes" : "No"),
    },
  ],
  fields: [
    { key: "title", label: "Title", required: true },
    {
      key: "age_rating",
      label: "Age rating",
      kind: "select",
      required: true,
      options: AGE_RATINGS,
    },
    { key: "duration_minutes", label: "Runtime (minutes)", kind: "number", required: true },
    { key: "release_date", label: "Release date", kind: "date", required: true },
    { key: "end_date", label: "End date", kind: "date" },
    {
      key: "status",
      label: "Status",
      kind: "select",
      required: true,
      options: MOVIE_STATUSES.map((value) => ({ value, label: MOVIE_STATUS_LABELS[value] })),
    },
    { key: "original_language", label: "Original language", placeholder: "e.g. vi, en, ko" },
    { key: "director", label: "Director", placeholder: "e.g. Denis Villeneuve" },
    {
      key: "sequel_of_id",
      label: "Sequel of",
      kind: "select",
      source: lookupSources.prequels,
      placeholder: "Not a sequel",
    },
    {
      key: "format_ids",
      label: "Screening formats",
      kind: "multiselect",
      required: true,
      source: lookupSources.formats,
      placeholder: "No active formats in the format table",
    },
    {
      key: "genres",
      label: "Genres",
      createOnly: true,
      placeholder: "e.g. Hành động, Khoa học viễn tưởng",
    },
    {
      key: "actors",
      label: "Actors",
      createOnly: true,
      placeholder: "e.g. Timothee Chalamet, Zendaya",
    },
    { key: "poster_url", label: "Poster URL" },
    { key: "trailer_url", label: "Trailer URL" },
    { key: "description", label: "Synopsis", kind: "textarea", required: true },
  ],
  parsePayload: (values) => {
    const optional = (key: string) => values[key]?.trim() || undefined;
    const list = (key: string) => {
      const items = parseList(values[key]);
      return items.length ? items : undefined;
    };
    return {
      title: values["title"]?.trim() ?? "",
      description: values["description"]?.trim() ?? "",
      duration_minutes: Number(values["duration_minutes"] ?? 0),
      age_rating: values["age_rating"] ?? "",
      release_date: values["release_date"] ?? "",
      end_date: optional("end_date"),
      status: (values["status"] || "coming_soon") as MovieStatus,
      original_language: optional("original_language"),
      director: optional("director"),
      poster_url: optional("poster_url"),
      trailer_url: optional("trailer_url"),
      genres: list("genres"),
      actors: list("actors"),
      format_ids: list("format_ids"),
      sequel_of_id: optional("sequel_of_id"),
    };
  },
};

export const roomPageConfig: EntityPageConfig<Room, CreateRoomDTO, UpdateRoomDTO> = {
  resource: "rooms",
  title: "Rooms",
  eyebrow: "VENUE SETUP",
  description: "Keep screening rooms and seating capacities up to date.",
  iconLabel: "AUDITORIUMS",
  emptyTitle: "No rooms found",
  emptyDescription: "Add a screening room after connecting the cinema catalogue.",
  service: roomService,
  columns: [
    { key: "name", label: "Room", sortable: true },
    { key: "cinema_name", label: "Cinema" },
    { key: "room_type", label: "Format", sortable: true },
    { key: "total_seats", label: "Seats", sortable: true },
  ],
  fields: [
    { key: "name", label: "Room name", required: true },
    {
      key: "cinema_id",
      label: "Cinema",
      kind: "select",
      required: true,
      source: lookupSources.cinemas,
    },
    {
      key: "room_type",
      label: "Room format",
      kind: "select",
      required: true,
      options: ROOM_TYPES,
    },
  ],
  parsePayload: (values) => ({
    cinema_id: values["cinema_id"] ?? "",
    name: values["name"] ?? "",
    room_type: (values["room_type"] || "standard") as Room["room_type"],
  }),
};

export const showtimePageConfig: EntityPageConfig<Showtime, CreateShowtimeDTO, UpdateShowtimeDTO> =
  {
    resource: "showtimes",
    title: "Showtimes",
    eyebrow: "SCHEDULE",
    description: "Schedule film screenings and manage format-specific ticket prices.",
    iconLabel: "SCREENING SCHEDULE",
    emptyTitle: "No showtimes found",
    emptyDescription: "Add a screening to start building the cinema schedule.",
    service: showtimeService,
    statusOptions: SHOWTIME_STATUSES.map((value) => ({
      value,
      label: value.charAt(0).toUpperCase() + value.slice(1),
    })),
    columns: [
      { key: "movie_name", label: "Movie", sortable: true },
      { key: "cinema_name", label: "Cinema" },
      { key: "room_name", label: "Room" },
      { key: "format_name", label: "Format", format: (value) => String(value ?? "—") },
      {
        key: "start_time",
        label: "Starts",
        sortable: true,
        format: (value) => formatDateTime(value),
      },
      { key: "end_time", label: "Ends", format: (value) => formatDateTime(value) },
      {
        key: "language",
        label: "Language",
        format: (value, record) =>
          record.subtitle_type
            ? `${String(value ?? "")} · ${record.subtitle_type}`
            : String(value ?? "—"),
      },
      {
        key: "base_price",
        label: "Base price",
        sortable: true,
        format: (value) => formatVnd(Number(value)),
      },
      { key: "available_seats", label: "Seats left", sortable: true },
      { key: "status", label: "Status", sortable: true },
      {
        key: "is_active",
        label: "Active",
        format: (value) => (value ? "Active" : "Inactive"),
      },
    ],
    fields: [
      {
        key: "movie_id",
        label: "Movie",
        kind: "select",
        required: true,
        source: lookupSources.movies,
      },
      {
        key: "format_id",
        label: "Format",
        kind: "select",
        dependsOn: "movie_id",
        source: (values) => movieFormatSource(values["movie_id"]),
        placeholder: "Cheapest format the movie supports",
      },
      {
        key: "room_id",
        label: "Room",
        kind: "select",
        required: true,
        source: lookupSources.rooms,
      },
      { key: "start_time", label: "Start time", kind: "datetime", required: true },
      { key: "end_time", label: "End time", kind: "datetime", required: true },
      {
        key: "language",
        label: "Language",
        kind: "select",
        required: true,
        options: SHOWTIME_LANGUAGES,
      },
      { key: "subtitle_type", label: "Subtitle type", kind: "select", options: SUBTITLE_TYPES },
      { key: "base_price", label: "Base ticket price (VND)", kind: "number", required: true },
      {
        key: "status",
        label: "Status",
        kind: "select",
        required: true,
        options: SHOWTIME_STATUSES,
      },
    ],
    parsePayload: (values) => ({
      movie_id: values["movie_id"] ?? "",
      room_id: values["room_id"] ?? "",
      start_time: toIsoDateTime(values["start_time"]),
      end_time: toIsoDateTime(values["end_time"]),
      language: values["language"] ?? "",
      subtitle_type: values["subtitle_type"] ? values["subtitle_type"] : null,
      base_price: Number(values["base_price"]),
      status: values["status"] || "open",
      ...(values["format_id"] ? { format_id: values["format_id"] } : {}),
    }),
  };

export const comboPageConfig: EntityPageConfig<Combo, CreateComboDTO, UpdateComboDTO> = {
  resource: "combos",
  title: "Combos",
  eyebrow: "CONCESSIONS",
  description: "Manage food and beverage bundles available with a booking.",
  iconLabel: "FOOD & DRINK",
  emptyTitle: "No combos found",
  emptyDescription: "Add a concession bundle to make it available at checkout.",
  service: comboService,
  columns: [
    { key: "name", label: "Combo", sortable: true },
    { key: "description", label: "Description" },
    {
      key: "price",
      label: "Price",
      sortable: true,
      format: (value) => formatCurrency(Number(value)),
    },
  ],
  fields: [
    { key: "name", label: "Combo name", required: true },
    { key: "price", label: "Price", kind: "number", required: true },
    { key: "imageUrl", label: "Image URL" },
    { key: "description", label: "Description", kind: "textarea" },
  ],
  parsePayload: (values) => ({
    name: values["name"] ?? "",
    price: Number(values["price"]),
    description: values["description"] ?? "",
    imageUrl: values["imageUrl"] ?? "",
  }),
};

function formatDateTime(value: unknown): string {
  if (typeof value !== "string" || !value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(parsed);
}

function formatVnd(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
