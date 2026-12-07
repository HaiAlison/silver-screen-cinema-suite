import { createFileRoute } from "@tanstack/react-router";

import { MovieDetailPage } from "@/pages/booking/movie-detail-page";

export const Route = createFileRoute("/booking/movies/$movieId")({
  head: () => ({
    meta: [
      { title: "Lịch chiếu · Screening Room" },
      { name: "description", content: "Thông tin phim và lịch chiếu theo ngày, theo rạp." },
    ],
  }),
  component: MovieDetailRoute,
});

function MovieDetailRoute() {
  const { movieId } = Route.useParams();
  return <MovieDetailPage key={movieId} movieId={movieId} />;
}
