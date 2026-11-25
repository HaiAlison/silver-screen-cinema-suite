import { createFileRoute } from "@tanstack/react-router";

import { BookingsPage } from "@/pages/bookings-page";

export const Route = createFileRoute("/bookings")({
  head: () => ({
    meta: [
      { title: "Bookings · Screening Room" },
      {
        name: "description",
        content: "Review cinema reservations, payment breakdowns, and booking status.",
      },
      { property: "og:title", content: "Booking Operations · Screening Room" },
      { property: "og:description", content: "Cinema reservation operations and payment details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BookingsRoute,
});

function BookingsRoute() {
  return <BookingsPage />;
}
