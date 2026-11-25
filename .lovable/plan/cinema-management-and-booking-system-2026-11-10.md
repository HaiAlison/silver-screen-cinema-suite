# Cinema management and booking system

## Goal

Replace the starter screen with a production-oriented cinema operations dashboard and management screens. All business data comes from the configured HTTP API; never display invented records or metrics. Until a real API is available, screens show honest loading, empty, or retryable error states.

## What to build

- Set a charcoal-and-crimson cinema operations theme and shared responsive shell with collapsible navigation, a mobile drawer, header, and page content.
- Create typed domain entities, API errors, pagination, filters, create/update payloads, and response DTOs for movies, cinemas, rooms, showtimes, seats, bookings, users, combos, promotions, and reports.
- Add a configurable Fetch API client and typed service modules for entity CRUD, dashboard data, booking details, and report procedure/function requests. Normalize server errors for the UI; do not add local demo fallbacks.
- Build the dashboard with API-backed metric cards and recent bookings; movie, room, showtime, booking, user, and combo management screens; and a reports screen for filters, aggregation, and function calls.
- Provide reusable loading skeletons, retryable error messages, useful empty states, search/filter/sort/pagination controls, validated create/edit dialogs, delete confirmation, and success/error notifications.
- Set unique page metadata on every content route and replace the starter placeholder at `/`.

## Technical approach

- Preserve the existing TanStack Start/Router and React 19 setup rather than introducing React Router or a second app entry point.
- Use TanStack Query for server-state fetching, mutations, caching, loading/error states, and invalidation. Route files live in `src/routes`; shared page UI and service/type modules live under `src/components`, `src/services`, and `src/types`.
- Use the Fetch API rather than adding Axios, matching the requested configurable base URL and avoiding an unnecessary dependency.
- API endpoints are not specified and no backend is connected. Use consistent REST resource endpoints and keep configuration in `VITE_API_BASE_URL`; failed requests must remain visible and retryable rather than being hidden by fallback data.  
  **Apply SOLID Architecture**: Enforce Single Responsibility by decoupling view components (`src/components`), server-state hooks (`src/hooks`), domain services (`src/services`), and granular TypeScript DTO contracts (`src/types`).
- **Base CRUD Repository Pattern**: Create a generic `BaseCrudService<TEntity, TCreate, TFilter TUpdate,>` class/factory that domain services (`movie.service.ts`, `room.service.ts`, etc.) extend or compose to standardize pagination, filtering, and CRUD operations.
- **HTTP Client Adapter & Singleton**: Build a centralized Fetch/HTTP client adapter that standardizes headers, base URL configuration (`VITE_API_BASE_URL`), timeout handling, and error normalization into a consistent `ApiError` structure.
- **Query Key Factory & Custom Hooks**: Implement a centralized TanStack Query Key Factory and dedicated domain hooks (`useMovieQueries`, `useBookingMutations`) to keep components free of direct service/cache wiring.
- **Open/Closed Shared UI Boundaries**: Build a generic, reusable `<AsyncDataView>` (handling loading skeletons, retryable error states, and empty states) and a generic `<CrudDataTable<T>>` so management screens can be composed declaratively.

## Validation

- Run the existing routing test and check the latest preview build log.
- Open the running app and verify navigation, responsive shell, loading/error behavior against the unconfigured API, and the empty state when an endpoint returns an empty collection.
