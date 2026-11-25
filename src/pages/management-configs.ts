import type { EntityPageConfig } from "@/pages/entity-management-page";
import { comboService } from "@/services/combo.service";
import { movieService } from "@/services/movie.service";
import { roomService } from "@/services/room.service";
import { showtimeService } from "@/services/showtime.service";
import { userService } from "@/services/user.service";
import type { Combo, CreateComboDTO, UpdateComboDTO } from "@/types/combo.types";
import type { Movie, CreateMovieDTO, UpdateMovieDTO } from "@/types/movie.types";
import type { Room, CreateRoomDTO, UpdateRoomDTO } from "@/types/room.types";
import type { Showtime, CreateShowtimeDTO, UpdateShowtimeDTO } from "@/types/showtime.types";
import type { User, CreateUserDTO, UpdateUserDTO } from "@/types/user.types";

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
    { key: "name", label: "Title", sortable: true },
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
    { key: "name", label: "Title", required: true },
    { key: "type", label: "Type", required: true, placeholder: "e.g. Feature Film" },
    { key: "rated", label: "Age rating", required: true, placeholder: "e.g. PG-13" },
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
      name: values["name"] ?? "",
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
    { key: "cinemaId", label: "Cinema" },
    { key: "roomType", label: "Format", sortable: true },
    { key: "totalSeats", label: "Seats", sortable: true },
  ],
  fields: [
    { key: "name", label: "Room name", required: true },
    { key: "cinemaId", label: "Cinema ID", required: true },
    {
      key: "roomType",
      label: "Room format",
      kind: "select",
      required: true,
      options: ["2D", "3D", "IMAX"],
    },
    { key: "totalSeats", label: "Total seats", kind: "number", required: true },
  ],
  parsePayload: (values) => ({
    cinemaId: values["cinemaId"] ?? "",
    name: values["name"] ?? "",
    roomType: (values["roomType"] ?? "2D") as Room["roomType"],
    totalSeats: Number(values["totalSeats"]),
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
      { key: "movieId", label: "Movie" },
      { key: "roomId", label: "Room" },
      { key: "startTime", label: "Starts", sortable: true },
      { key: "endTime", label: "Ends" },
      {
        key: "price",
        label: "Ticket price",
        sortable: true,
        format: (value) => formatCurrency(Number(value)),
      },
    ],
    fields: [
      { key: "movieId", label: "Movie ID", required: true },
      { key: "roomId", label: "Room ID", required: true },
      { key: "startTime", label: "Start time", kind: "date", required: true },
      { key: "endTime", label: "End time", kind: "date", required: true },
      { key: "price", label: "Base ticket price", kind: "number", required: true },
      { key: "formatId", label: "Format ID", required: true },
    ],
    parsePayload: (values) => ({
      movieId: values["movieId"] ?? "",
      roomId: values["roomId"] ?? "",
      startTime: values["startTime"] ?? "",
      endTime: values["endTime"] ?? "",
      price: Number(values["price"]),
      formatId: values["formatId"] ?? "",
    }),
  };

export const userPageConfig: EntityPageConfig<User, CreateUserDTO, UpdateUserDTO> = {
  resource: "users",
  title: "Customers",
  eyebrow: "MEMBERS",
  description: "Review customer accounts, membership tiers, and loyalty points.",
  iconLabel: "CUSTOMER DIRECTORY",
  emptyTitle: "No customers found",
  emptyDescription: "Registered customers will appear here when the API returns records.",
  service: userService,
  columns: [
    { key: "fullName", label: "Name", sortable: true },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "membershipLevel", label: "Membership" },
    { key: "points", label: "Points", sortable: true },
    { key: "role", label: "Role" },
  ],
  fields: [
    { key: "fullName", label: "Full name", required: true },
    { key: "email", label: "Email", required: true },
    { key: "phone", label: "Phone" },
    {
      key: "role",
      label: "Role",
      kind: "select",
      required: true,
      options: ["ADMIN", "STAFF", "CUSTOMER"],
    },
    { key: "membershipLevel", label: "Membership tier" },
    { key: "points", label: "Points", kind: "number", required: true },
  ],
  parsePayload: (values) => ({
    fullName: values["fullName"] ?? "",
    email: values["email"] ?? "",
    phone: values["phone"] ?? "",
    role: (values["role"] ?? "CUSTOMER") as User["role"],
    points: Number(values["points"]),
    membershipLevel: values["membershipLevel"] ?? "",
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

function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
