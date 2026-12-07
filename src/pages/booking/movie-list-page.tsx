import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Clock, Ticket } from "lucide-react";

import { BookingLayout } from "@/components/booking/booking-layout";
import { AgeRatingBadge, MoviePoster } from "@/components/booking/movie-poster";
import { EmptyState, QueryError } from "@/components/booking/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useCatalogMovies } from "@/hooks/booking-flow-queries";
import { formatShortDate } from "@/lib/booking-format";
import { cn } from "@/lib/utils";
import type { CatalogMovie } from "@/types/booking-flow.types";

type Tab = "now_showing" | "coming_soon";

const tabs: Array<{ value: Tab; label: string }> = [
  { value: "now_showing", label: "Phim đang chiếu" },
  { value: "coming_soon", label: "Phim sắp chiếu" },
];

export function MovieListPage() {
  const [tab, setTab] = useState<Tab>("now_showing");
  const movies = useCatalogMovies();

  const visible = useMemo(
    () =>
      (movies.data ?? []).filter((movie) =>
        tab === "now_showing"
          ? movie.status === "now_showing" || movie.is_now_showing
          : movie.status === "coming_soon",
      ),
    [movies.data, tab],
  );

  return (
    <BookingLayout>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border">
        <div className="flex gap-6" role="tablist" aria-label="Danh mục phim">
          {tabs.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setTab(item.value)}
              className={cn(
                "-mb-px border-b-2 pb-3 font-display text-xl font-semibold uppercase tracking-wide transition-colors",
                tab === item.value
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {movies.isLoading ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="aspect-[2/3] w-full" />
              <Skeleton className="h-5 w-3/4" />
            </div>
          ))}
        </div>
      ) : movies.error ? (
        <QueryError error={movies.error} onRetry={() => void movies.refetch()} />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Chưa có phim"
          description={
            tab === "now_showing"
              ? "Hiện chưa có phim nào đang chiếu."
              : "Hiện chưa có phim nào sắp chiếu."
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((movie) => (
            <MovieCard key={movie.id} movie={movie} bookable={tab === "now_showing"} />
          ))}
        </div>
      )}
    </BookingLayout>
  );
}

function MovieCard({ movie, bookable }: { movie: CatalogMovie; bookable: boolean }) {
  return (
    <Link
      to="/booking/movies/$movieId"
      params={{ movieId: movie.id }}
      className="group block focus-visible:outline-none"
    >
      <div className="relative">
        <MoviePoster
          title={movie.title}
          src={movie.poster_url}
          className="transition-transform duration-200 group-hover:-translate-y-1 group-focus-visible:ring-2 group-focus-visible:ring-ring"
        />
        <AgeRatingBadge rating={movie.age_rating} className="absolute left-2 top-2" />
        <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/80 to-transparent p-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            <Ticket className="size-4" />
            {bookable ? "Mua vé" : "Xem chi tiết"}
          </span>
        </div>
      </div>
      <h3 className="mt-3 line-clamp-2 font-semibold leading-snug group-hover:text-primary">
        {movie.title}
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" />
        {movie.duration_minutes} phút
        <span aria-hidden>·</span>
        {bookable
          ? `Khởi chiếu ${formatShortDate(movie.release_date)}`
          : formatShortDate(movie.release_date)}
      </p>
    </Link>
  );
}
