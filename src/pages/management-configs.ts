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

export const moviePageConfig: EntityPageConfig<Movie, CreateMovieDTO, UpdateMovieDTO> = {
  resource: "movies",
  title: "Movies",
  eyebrow: "CATALOGUE",
  description: "Manage titles currently on screen and in the release pipeline.",
  iconLabel: "FILM LIBRARY",
  emptyTitle: "No movies found",
  emptyDescription: "Try adjusting your search or add a movie to the catalogue.",
  service: movieService,
  statusFilter: true,
  columns: [
    { key: "title", label: "Title", sortable: true },
    { key: "duration", label: "Runtime", sortable: true, format: (value) => `${value} min` },
    { key: "releaseDate", label: "Release date", sortable: true },
    { key: "status", label: "Status" },
    { key: "formats", label: "Formats" },
  ],
  fields: [
    { key: "title", label: "Title", required: true },
    { key: "duration", label: "Runtime (minutes)", kind: "number", required: true },
    { key: "releaseDate", label: "Release date", kind: "date", required: true },
    { key: "endDate", label: "Last screening date", kind: "date", required: true },
    { key: "ageRestriction", label: "Age restriction", placeholder: "e.g. PG-13" },
    { key: "status", label: "Status", kind: "select", required: true, options: ["COMING_SOON", "NOW_SHOWING", "ENDED"] },
    { key: "posterUrl", label: "Poster URL" },
    { key: "trailerUrl", label: "Trailer URL" },
    { key: "description", label: "Synopsis", kind: "textarea" },
  ],
  parsePayload: (values) => ({
    title: values.title ?? "",
    duration: Number(values.duration),
    releaseDate: values.releaseDate ?? "",
    endDate: values.endDate ?? "",
    ageRestriction: values.ageRestriction ?? "",
    description: values.description ?? "",
    posterUrl: values.posterUrl ?? "",
    trailerUrl: values.trailerUrl ?? "",
    status: (values.status ?? "COMING_SOON") as Movie["status"],
    formats: [],
  }),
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
    { key: "roomType", label: "Room format", kind: "select", required: true, options: ["2D", "3D", "IMAX"] },
    { key: "totalSeats", label: "Total seats", kind: "number", required: true },
  ],
  parsePayload: (values) => ({ cinemaId: values.cinemaId ?? "", name: values.name ?? "", roomType: (values.roomType ?? "2D") as Room["roomType"], totalSeats: Number(values.totalSeats) }),
};

export const showtimePageConfig: EntityPageConfig<Showtime, CreateShowtimeDTO, UpdateShowtimeDTO> = {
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
    { key: "price", label: "Ticket price", sortable: true, format: (value) => formatCurrency(Number(value)) },
  ],
  fields: [
    { key: "movieId", label: "Movie ID", required: true },
    { key: "roomId", label: "Room ID", required: true },
    { key: "startTime", label: "Start time", kind: "date", required: true },
    { key: "endTime", label: "End time", kind: "date", required: true },
    { key: "price", label: "Base ticket price", kind: "number", required: true },
    { key: "formatId", label: "Format ID", required: true },
  ],
  parsePayload: (values) => ({ movieId: values.movieId ?? "", roomId: values.roomId ?? "", startTime: values.startTime ?? "", endTime: values.endTime ?? "", price: Number(values.price), formatId: values.formatId ?? "" }),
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
    { key: "role", label: "Role", kind: "select", required: true, options: ["ADMIN", "STAFF", "CUSTOMER"] },
    { key: "membershipLevel", label: "Membership tier" },
    { key: "points", label: "Points", kind: "number", required: true },
  ],
  parsePayload: (values) => ({ fullName: values.fullName ?? "", email: values.email ?? "", phone: values.phone ?? "", role: (values.role ?? "CUSTOMER") as User["role"], points: Number(values.points), membershipLevel: values.membershipLevel ?? "" }),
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
    { key: "price", label: "Price", sortable: true, format: (value) => formatCurrency(Number(value)) },
  ],
  fields: [
    { key: "name", label: "Combo name", required: true },
    { key: "price", label: "Price", kind: "number", required: true },
    { key: "imageUrl", label: "Image URL" },
    { key: "description", label: "Description", kind: "textarea" },
  ],
  parsePayload: (values) => ({ name: values.name ?? "", price: Number(values.price), description: values.description ?? "", imageUrl: values.imageUrl ?? "" }),
};

function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}