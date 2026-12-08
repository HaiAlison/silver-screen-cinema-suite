import { ExternalLink, PlayCircle } from "lucide-react";

import { AgeRatingBadge, MoviePoster } from "@/components/booking/movie-poster";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useEntityDetail } from "@/hooks/cinema-queries";
import { formatShortDate, formatVnd } from "@/lib/booking-format";
import { movieService } from "@/services/movie.service";
import { MOVIE_STATUS_LABELS, type Movie, type MovieSeriesLink } from "@/types/movie.types";

/**
 * Body of the movie "View details" dialog. The list row is shown at once; the supported
 * formats come from `GET /movies/:id`, the only endpoint that returns them.
 */
export function MovieDetailView({ record }: { record: Movie }) {
  const detail = useEntityDetail("movies", movieService, record.id);
  const movie = detail.data ?? record;

  return (
    <div className="grid gap-6 sm:grid-cols-[200px_1fr]">
      <div className="space-y-3">
        <MoviePoster title={movie.title} src={movie.poster_url} className="w-full max-w-[200px]" />
        {movie.poster_url && (
          <a
            href={movie.poster_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ExternalLink className="size-3.5" />
            Open poster image
          </a>
        )}
      </div>

      <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <AgeRatingBadge rating={movie.age_rating || "P"} />
          <Badge variant="secondary">{MOVIE_STATUS_LABELS[movie.status] ?? movie.status}</Badge>
        </div>

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <Info label="Runtime" value={`${movie.duration_minutes} min`} />
          <Info label="Original language" value={movie.original_language?.toUpperCase()} />
          <Info label="Release date" value={formatShortDate(movie.release_date)} />
          <Info label="End date" value={movie.end_date ? formatShortDate(movie.end_date) : null} />
          <Info label="Director" value={movie.director} />
        </dl>

        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Supported formats
          </h3>
          {detail.isPending ? (
            <div className="flex gap-2">
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-8 w-28" />
            </div>
          ) : detail.error ? (
            <p className="text-sm text-destructive">
              Could not load formats: {detail.error.message}
            </p>
          ) : movie.formats && movie.formats.length > 0 ? (
            <ul className="divide-y divide-border rounded-md border border-border">
              {[...movie.formats]
                .sort((a, b) => Number(a.surcharge) - Number(b.surcharge))
                .map((format) => (
                  <li key={format.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {format.format_name}
                        {!format.is_active && (
                          <Badge variant="outline" className="ml-2 text-[10px]">
                            Inactive
                          </Badge>
                        )}
                      </p>
                      {format.description && (
                        <p className="truncate text-xs text-muted-foreground">
                          {format.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                      {Number(format.surcharge) > 0
                        ? `+${formatVnd(format.surcharge)}`
                        : "No surcharge"}
                    </span>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">This movie has no screening formats.</p>
          )}
        </section>

        {(movie.sequel_of || (movie.sequels && movie.sequels.length > 0)) && (
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Series
            </h3>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {movie.sequel_of && <Info label="Prequel" value={seriesLabel(movie.sequel_of)} />}
              {movie.sequels && movie.sequels.length > 0 && (
                <Info label="Sequels" value={movie.sequels.map(seriesLabel).join(", ")} />
              )}
            </dl>
          </section>
        )}

        {movie.description && (
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Synopsis
            </h3>
            <p className="whitespace-pre-line text-sm leading-relaxed">{movie.description}</p>
          </section>
        )}

        {movie.trailer_url && (
          <a
            href={movie.trailer_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <PlayCircle className="size-4" />
            Watch trailer
          </a>
        )}
      </div>
    </div>
  );
}

function seriesLabel(link: MovieSeriesLink): string {
  return link.release_date ? `${link.title} (${link.release_date.slice(0, 4)})` : link.title;
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value || "—"}</dd>
    </div>
  );
}
