import { createFileRoute } from "@tanstack/react-router";

import { BookingDetailPage } from "@/pages/booking/booking-detail-page";

export const Route = createFileRoute("/booking/orders/$bookingId")({
  head: () => ({
    meta: [
      { title: "Chi tiết vé · Screening Room" },
      { name: "description", content: "Thông tin vé, bắp nước và thanh toán của đơn đặt vé." },
    ],
  }),
  component: BookingDetailRoute,
});

function BookingDetailRoute() {
  const { bookingId } = Route.useParams();
  return <BookingDetailPage key={bookingId} bookingId={bookingId} />;
}
