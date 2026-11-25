import { createFileRoute } from "@tanstack/react-router";

import { EntityManagementPage } from "@/pages/entity-management-page";
import { roomPageConfig } from "@/pages/management-configs";

export const Route = createFileRoute("/rooms")({
  head: () => ({
    meta: [
      { title: "Screening Rooms · Screening Room" },
      { name: "description", content: "Manage cinema auditoriums, formats, and seat capacity." },
      { property: "og:title", content: "Screening Rooms · Screening Room" },
      { property: "og:description", content: "Cinema auditorium configuration and room capacity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RoomsRoute,
});

function RoomsRoute() {
  return <EntityManagementPage config={roomPageConfig} />;
}
