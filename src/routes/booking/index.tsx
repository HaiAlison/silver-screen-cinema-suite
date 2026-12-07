import { createFileRoute } from "@tanstack/react-router";

import { MovieListPage } from "@/pages/booking/movie-list-page";

export const Route = createFileRoute("/booking/")({
  head: () => ({
    meta: [
      { title: "Đặt vé xem phim · Screening Room" },
      {
        name: "description",
        content: "Chọn phim đang chiếu và sắp chiếu, xem lịch chiếu và đặt vé.",
      },
      { property: "og:title", content: "Đặt vé xem phim · Screening Room" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MovieListPage,
});
