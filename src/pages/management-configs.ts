import type { EntityPageConfig } from "@/pages/entity-management-page";
import { comboService } from "@/services/combo.service";
import { lookupSources } from "@/services/lookup.service";
import { movieService } from "@/services/movie.service";
import { roomService } from "@/services/room.service";
import { showtimeService } from "@/services/showtime.service";
import type { Combo, CreateComboDTO, UpdateComboDTO } from "@/types/combo.types";
import type { Movie, CreateMovieDTO, UpdateMovieDTO } from "@/types/movie.types";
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
      format: (value) =>
        value instanceof Date
          ? (value.toISOString().split("T")[0] ?? "")
          : typeof value === "string"
            ? (value.split("T")[0] ?? "")
            : "—",
    },
    { key: "type", label: "Type" },
    { key: "rated", label: "Rated" },
    {
      key: "is_active",
      label: "Active",
      format: (value) => (value ? "Active" : "Inactive"),
    },
  ],
  fields: [
    { key: "title", label: "Title", required: true },
    { key: "type", label: "Type", required: true, placeholder: "e.g. Feature Film" },
    { key: "rated", label: "Age rating", kind: "select", required: true, options: AGE_RATINGS },
    { key: "duration_minutes", label: "Runtime (minutes)", kind: "number", required: true },
    { key: "release_date", label: "Release date", kind: "date", required: true },
    {
      key: "is_active",
      label: "Status",
      kind: "select",
      required: true,
      options: ["ACTIVE", "INACTIVE"],
    },
    { key: "genres", label: "Genres", placeholder: "e.g. Action, Sci-Fi" },
    { key: "languages", label: "Languages", placeholder: "e.g. English, Vietnamese" },
    { key: "directors", label: "Directors", placeholder: "e.g. Christopher Nolan" },
    { key: "actors", label: "Actors", placeholder: "e.g. Leonardo DiCaprio" },
    { key: "countries", label: "Countries", placeholder: "e.g. United States" },
    { key: "format_ids", label: "Format IDs", placeholder: "e.g. 2D, IMAX" },
    { key: "poster_url", label: "Poster URL" },
    { key: "trailer_url", label: "Trailer URL" },
    { key: "description", label: "Synopsis", kind: "textarea" },
  ],
  parsePayload: (values) => {
    const payload: CreateMovieDTO = {
      title: values["title"] ?? "",
      description: values["description"] ?? "",
      type: values["type"] ?? "",
      rated: values["rated"] ?? "",
      is_active: values["is_active"] !== "INACTIVE" && values["is_active"] !== "false",
      languages: parseList(values["languages"]),
      duration_minutes: Number(values["duration_minutes"] ?? 0),
      release_date: values["release_date"] ? new Date(values["release_date"]) : new Date(),
      countries: parseList(values["countries"]),
      genres: parseList(values["genres"]),
      directors: parseList(values["directors"]),
      actors: parseList(values["actors"]),
      trailer_url: values["trailer_url"] ?? "",
      poster_url: values["poster_url"] ?? "",
      format_ids: parseList(values["format_ids"]),
    };
    if (values["display_order"]) {
      payload.display_order = Number(values["display_order"]);
    }
    return payload;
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
    columns: [
      { key: "movie_name", label: "Movie", sortable: true },
      { key: "cinema_name", label: "Cinema" },
      { key: "room_name", label: "Room" },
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
