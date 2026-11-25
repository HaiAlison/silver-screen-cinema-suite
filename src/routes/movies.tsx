import { createFileRoute } from "@tanstack/react-router";

import { EntityManagementPage } from "@/pages/entity-management-page";
import { moviePageConfig } from "@/pages/management-configs";

export const Route = createFileRoute("/movies")({
  head: () => ({
    meta: [
      { title: "Movies · Screening Room" },
      {
        name: "description",
        content: "Manage movie titles, release dates, formats, and screening status.",
      },
      { property: "og:title", content: "Movie Catalogue · Screening Room" },
      { property: "og:description", content: "Cinema movie catalogue and release management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MoviesRoute,
});

function MoviesRoute() {
  return <EntityManagementPage config={moviePageConfig} />;
}
