import { createFileRoute } from "@tanstack/react-router";

import { DashboardPage } from "@/pages/dashboard-page";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cinema Operations Dashboard · Screening Room" },
      {
        name: "description",
        content: "Monitor cinema revenue, reservations, screenings, and customer activity.",
      },
      { property: "og:title", content: "Cinema Operations Dashboard · Screening Room" },
      {
        property: "og:description",
        content: "Cinema performance metrics and the latest booking activity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});
