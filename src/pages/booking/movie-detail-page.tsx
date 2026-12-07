import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Clock, Globe, MapPin, PlayCircle, User } from "lucide-react";

import { BookingLayout } from "@/components/booking/booking-layout";
import { AgeRatingBadge, MoviePoster } from "@/components/booking/movie-poster";
import { EmptyState, QueryError } from "@/components/booking/query-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCatalogMovie, useMovieShowtimes } from "@/hooks/booking-flow-queries";
import {
  dayTabParts,
  formatDuration,
  formatShortDate,
  formatTime,
  formatVnd,
  languageLabel,
  localDayKey,
} from "@/lib/booking-format";
import { cn } from "@/lib/utils";
import type { CatalogMovie } from "@/types/booking-flow.types";
import type { Showtime } from "@/types/showtime.types";

const UNBOOKABLE = new Set(["full", "ended", "cancelled"]);

export function MovieDetailPage({ movieId }: { movieId: string }) {
  const movie = useCatalogMovie(movieId);

  return (
    <BookingLayout>
      <Link
        to="/booking"
        className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Tất cả phim
      </Link>
      {movie.isLoading ? (
        <div className="grid gap-8 md:grid-cols-[260px_1fr]">
          <Skeleton className="aspect-[2/3] w-full" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      ) : movie.error ? (
        <QueryError error={movie.error} onRetry={() => void movie.refetch()} />
      ) : movie.data ? (
        <>
          <MovieInfo movie={movie.data} />
          <ShowtimePicker movie={movie.data} />
        </>
      ) : null}
    </BookingLayout>
  );
}

function MovieInfo({ movie }: { movie: CatalogMovie }) {
  return (
    <section className="grid gap-8 md:grid-cols-[260px_1fr]">
      <MoviePoster title={movie.title} src={movie.poster_url} className="max-w-[260px]" />
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <AgeRatingBadge rating={movie.age_rating} />
          {movie.status === "coming_soon" && <Badge variant="secondary">Sắp chiếu</Badge>}
        </div>
        <h1 className="mt-3 font-display text-4xl font-bold uppercase leading-tight tracking-wide">
          {movie.title}
        </h1>
        <dl className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <InfoRow icon={Clock} label="Thời lượng" value={formatDuration(movie.duration_minutes)} />
          <InfoRow
            icon={CalendarDays}
            label="Khởi chiếu"
            value={formatShortDate(movie.release_date)}
          />
          <InfoRow icon={User} label="Đạo diễn" value={movie.director ?? "—"} />
          <InfoRow icon={Globe} label="Ngôn ngữ" value={languageLabel(movie.original_language)} />
        </dl>
        {movie.formats && movie.formats.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {movie.formats.map((format) => (
              <Badge key={format.id} variant="outline" className="rounded-sm">
                {format.format_name}
              </Badge>
            ))}
          </div>
        )}
        {movie.description && (
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {movie.description}
          </p>
        )}
        {movie.trailer_url && (
          <a
            href={movie.trailer_url}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <PlayCircle className="size-4" />
            Xem trailer
          </a>
        )}
      </div>
    </section>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-4 text-muted-foreground" />
      <dt className="text-muted-foreground">{label}:</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function ShowtimePicker({ movie }: { movie: CatalogMovie }) {
  const showtimes = useMovieShowtimes(movie);
  const days = useMemo(() => {
    const keys = new Set(
      (showtimes.data ?? []).map((showtime) => localDayKey(showtime.start_time)),
    );
    return [...keys].sort();
  }, [showtimes.data]);
  const [selectedDay, setSelectedDay] = useState<string>("");

  useEffect(() => {
    if (days.length > 0 && !days.includes(selectedDay)) setSelectedDay(days[0] ?? "");
  }, [days, selectedDay]);

  const byCinema = useMemo(() => {
    const groups = new Map<string, { cinema: string; items: Showtime[] }>();
    for (const showtime of showtimes.data ?? []) {
      if (localDayKey(showtime.start_time) !== selectedDay) continue;
      const group = groups.get(showtime.cinema_id) ?? { cinema: showtime.cinema_name, items: [] };
      group.items.push(showtime);
      groups.set(showtime.cinema_id, group);
    }
    return [...groups.values()];
  }, [showtimes.data, selectedDay]);

  return (
    <section className="mt-12" aria-labelledby="showtimes-heading">
      <h2
        id="showtimes-heading"
        className="border-b border-border pb-3 font-display text-2xl font-semibold uppercase tracking-wide"
      >
        Lịch chiếu
      </h2>
      {showtimes.isLoading ? (
        <div className="mt-5 space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : showtimes.error ? (
        <div className="mt-5">
          <QueryError error={showtimes.error} onRetry={() => void showtimes.refetch()} />
        </div>
      ) : days.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="Chưa có suất chiếu"
            description="Phim này hiện chưa có suất chiếu sắp tới. Vui lòng quay lại sau."
          />
        </div>
      ) : (
        <>
          <div
            className="mt-5 flex gap-2 overflow-x-auto pb-2"
            role="tablist"
            aria-label="Ngày chiếu"
          >
            {days.map((day) => {
              const parts = dayTabParts(day);
              const active = day === selectedDay;
              return (
                <button
                  key={day}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDay(day)}
                  className={cn(
                    "flex min-w-16 flex-col items-center rounded-md border px-3 py-2 transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:border-foreground/40",
                  )}
                >
                  <span className="text-xs uppercase">{parts.weekday}</span>
                  <span className="font-display text-2xl font-bold leading-none">{parts.day}</span>
                  <span className="text-xs">{parts.month}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 space-y-4">
            {byCinema.map((group) => (
              <div key={group.cinema} className="rounded-md border border-border p-4">
                <h3 className="flex items-center gap-2 font-semibold">
                  <MapPin className="size-4 text-primary" />
                  {group.cinema}
                </h3>
                <div className="mt-3 flex flex-wrap gap-3">
                  {group.items.map((showtime) => (
                    <ShowtimeChip key={showtime.id} showtime={showtime} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function ShowtimeChip({ showtime }: { showtime: Showtime }) {
  const disabled =
    UNBOOKABLE.has(showtime.status) || !showtime.is_active || showtime.available_seats <= 0;
  const content = (
    <>
      <span className="font-display text-xl font-bold leading-none">
        {formatTime(showtime.start_time)}
      </span>
      <span className="mt-1 text-[11px] text-muted-foreground">
        {showtime.room_name} · {formatVnd(showtime.base_price)}
      </span>
      <span className="text-[11px] text-muted-foreground">
        {disabled ? statusLabel(showtime.status) : `${showtime.available_seats} ghế trống`}
      </span>
    </>
  );
  const base = "flex min-w-32 flex-col items-start rounded-md border px-3 py-2 text-left";

  if (disabled) {
    return (
      <span className={cn(base, "cursor-not-allowed border-border opacity-50")} aria-disabled>
        {content}
      </span>
    );
  }
  return (
    <Link
      to="/booking/showtimes/$showtimeId"
      params={{ showtimeId: showtime.id }}
      className={cn(
        base,
        "border-border transition-colors hover:border-primary hover:bg-primary/5",
      )}
    >
      {content}
    </Link>
  );
}

function statusLabel(status: string): string {
  switch (status) {
    case "full":
      return "Hết vé";
    case "cancelled":
      return "Đã hủy";
    case "ended":
      return "Đã kết thúc";
    default:
      return "Không khả dụng";
  }
}
