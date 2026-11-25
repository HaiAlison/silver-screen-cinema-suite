import { createFileRoute } from "@tanstack/react-router";

import { EntityManagementPage } from "@/pages/entity-management-page";
import { showtimePageConfig } from "@/pages/management-configs";

export const Route = createFileRoute("/showtimes")({
  head: () => ({
    meta: [
      { title: "Showtime Schedule · Screening Room" },
      {
        name: "description",
        content: "Schedule movie screenings and manage rooms, times, and ticket prices.",
      },
      { property: "og:title", content: "Showtime Schedule · Screening Room" },
      {
        property: "og:description",
        content: "Cinema screening times, room assignments, and ticket prices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ShowtimesRoute,
});

function ShowtimesRoute() {
  return <EntityManagementPage config={showtimePageConfig} />;
}
