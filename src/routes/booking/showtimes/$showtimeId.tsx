import { createFileRoute } from "@tanstack/react-router";

import { ShowtimeBookingPage } from "@/pages/booking/showtime-booking-page";

export const Route = createFileRoute("/booking/showtimes/$showtimeId")({
  head: () => ({
    meta: [
      { title: "Chọn ghế · Screening Room" },
      { name: "description", content: "Chọn ghế, combo bắp nước và thanh toán vé xem phim." },
    ],
  }),
  component: ShowtimeBookingRoute,
});

function ShowtimeBookingRoute() {
  const { showtimeId } = Route.useParams();
  return <ShowtimeBookingPage key={showtimeId} showtimeId={showtimeId} />;
}
