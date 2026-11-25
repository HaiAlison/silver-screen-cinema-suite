# Silver Screen Cinema Suite

Build a production-ready Cinema Management & Booking System web application using React, TypeScript, Tailwind CSS, shadcn/ui, Lucide React, and React Router.

### ⚠️ CRITICAL CONSTRAINTS

- **NO MOCK DATA**: Do NOT hardcode arrays of dummy data inside components or pages.
- **UI + SERVICES FIRST**: All data fetching, mutations, and actions MUST go through a dedicated TypeScript service layer (`src/services/*`) communicating via an Axios/Fetch API client.
- **EMPTY & LOADING STATES**: Every table, list, card grid, and dashboard metric must display proper UI skeletons during loading, graceful error alerts with retry buttons on failure, and clean empty states when arrays return `[]`.
- **TYPE-SAFETY**: Define exhaustive TypeScript interfaces for all backend entities and DTOs in `src/types/*`.

---

### 🛠️ TECH STACK & ARCHITECTURE

- **Framework**: Vite + React 18+ (TypeScript)
- **Styling**: Tailwind CSS + shadcn/ui components (Radix primitives) + Lucide React icons
- **Theme**: Dark/Modern Cinema aesthetic (Charcoal/Zinc slate with CGV red `#E71A0F` / crimson accent)
- **State & Data Fetching**: TanStack Query (React Query) or custom hooks with clean useEffect/aborts
- **HTTP Client**: Axios with base URL configurable via `import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'`
- **Forms & Validation**: React Hook Form + Zod resolvers
- **Notifications**: Sonner or shadcn Toast for API success/error feedback

---

### 📁 PROJECT STRUCTURE TO GENERATE

```text
src/
├── types/                 # Pure TypeScript definitions
│   ├── movie.types.ts
│   ├── cinema.types.ts
│   ├── room.types.ts
│   ├── showtime.types.ts
│   ├── booking.types.ts
│   ├── user.types.ts
│   ├── combo.types.ts
│   ├── promotion.types.ts
│   └── common.types.ts    # PaginatedResponse<T>, ApiError, FilterParams
├── services/              # API Client & endpoint functions
│   ├── api.client.ts      # Axios instance with interceptors, timeout, and base URL
│   ├── movie.service.ts
│   ├── cinema.service.ts
│   ├── room.service.ts
│   ├── showtime.service.ts
│   ├── booking.service.ts
│   ├── user.service.ts
│   ├── combo.service.ts
│   └── report.service.ts  # Stored procedure & function query endpoints
├── components/
│   ├── common/            # DataTable, EmptyState, LoadingSkeleton, ConfirmDialog, StatCard
│   ├── layout/            # Sidebar, Header, Navbar, PageContainer
│   └── forms/             # Modal dialog forms for Create/Edit operations
├── pages/
│   ├── DashboardPage.tsx
│   ├── MoviesPage.tsx
│   ├── ShowtimesPage.tsx
│   ├── RoomsPage.tsx
│   ├── BookingsPage.tsx
│   ├── UsersPage.tsx
│   ├── CombosPage.tsx
│   └── ReportsPage.tsx    # Dedicated screen for Stored Procedures & Functions queries
├── hooks/
└── App.tsx                # React Router setup
```

---

### 🗄️ DOMAIN ENTITIES & INTERFACES (`src/types/`)

Define explicit interfaces for:

1. **Movie**: `id, title, duration, releaseDate, endDate, ageRestriction, description, posterUrl, trailerUrl, status, formats: Format[]`
2. **Cinema & Room**: Cinema (`id, name, address, city`), Room (`id, cinemaId, name, totalSeats, roomType: '2D'|'3D'|'IMAX'`)
3. **Showtime**: `id, movieId, roomId, startTime, endTime, price, formatId`
4. **Seat & SeatType**: `id, roomId, seatRow, seatNumber, seatTypeId, seatType: { name, surcharge }`
5. **Booking**: `id, bookingCode, userId, showtimeId, totalAmount, discountAmount, finalAmount, status: 'PENDING'|'PAID'|'CANCELLED', createdAt, details: BookingDetail[]`
6. **User**: `id, fullName, email, phone, role: 'ADMIN'|'STAFF'|'CUSTOMER', points, membershipLevel`
7. **Combo & Promotion**: Combo (`id, name, price, description, imageUrl`), Promotion (`id, code, discountPercent, maxDiscount, startDate, endDate, minSpend`)

---

### 🌐 SERVICE LAYER SPECIFICATIONS (`src/services/`)

In `src/services/api.client.ts`:

- Set up `axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api', headers: { 'Content-Type': 'application/json' } })`.
- Add response interceptors that normalize API responses and surface backend error messages to the UI.

In each entity service (e.g., `movie.service.ts`, `booking.service.ts`):

- Implement standard CRUD methods:
  - `getAll(params?: QueryParams): Promise<PaginatedResponse<T>>`
  - `getById(id: string): Promise<T>`
  - `create(payload: CreateDTO): Promise<T>`
  - `update(id: string, payload: UpdateDTO): Promise<T>`
  - `delete(id: string): Promise<void>`

In `src/services/report.service.ts` (For Stored Procedures & Database Functions):

- `executeComplexFilterProcedure(filters: { dateFrom?: string, dateTo?: string, cinemaId?: string, minRevenue?: number }): Promise<any[]>`
- `executeAggregationProcedure(params: { groupBy: string, havingThreshold?: number }): Promise<any[]>`
- `callStoredFunction(params: Record<string, any>): Promise<{ result: any }>`

---

### 🖥️ CORE PAGES & UI WORKFLOWS

1. **Dashboard Overview (`/`)**:
   - Metric cards: Total Revenue, Total Bookings, Active Movies, Total Registered Users (connected to service calls, show skeleton loaders while fetching).
   - Recent bookings list with status badges (`Paid`, `Pending`, `Cancelled`).
   - Quick navigation shortcuts.

2. **CRUD Management Screen (e.g. Movies & Rooms / Movies & Showtimes)**:
   - Reusable `DataTable` with:
     - Search input (debounced).
     - Multi-column sorting (e.g. by title, release date, duration).
     - Filter popovers (by status, format, cinema).
     - Pagination controls (`page`, `pageSize`, `total`).
   - "Add New" button opening a clean `Dialog` / `Sheet` modal with React Hook Form validation.
   - Row action menu (Edit, Delete, View details).
   - Destructive action confirmation dialog (`AlertDialog`) before calling the `delete` service.

3. **Database Stored Procedures & Functions Explorer (`/reports` or `/queries`)**:
   - A dedicated UI designed to test and view backend SQL Stored Procedures & Functions:
     - **Query Section 1 (Procedure with WHERE/HAVING filters)**: Interactive parameter input form (Date pickers, dropdowns, min/max sliders), a "Run Query" action button, and a dynamic results table.
     - **Query Section 2 (Aggregations & Group By)**: Visual representation with simple bar/line chart or summary data grid.
     - **Function Calculation Runner**: Form to pass parameters into custom database functions and display the computed scalar/table outputs with execution status indicators.

4. **Booking Operations (`/bookings`)**:
   - Overview of customer reservations with filter by date range, cinema, and status.
   - Details modal showing seats reserved, combos attached, and payment breakdown.

---

### 🎨 UI & UX POLISH

- Render high quality empty states (`<EmptyState icon={Film} title="No movies found" description="Try adjusting your search or add a new movie." />`).
- Toast notifications on every mutation (e.g., `"Movie created successfully"`, `"Error: Foreign key constraint violation"` from backend).
- Responsive layout: Collapsible desktop sidebar + mobile drawer navigation.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d960fe7d-bd6b-40ce-9bf7-b90e1b818539).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
