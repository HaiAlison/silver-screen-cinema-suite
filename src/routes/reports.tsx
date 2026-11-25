import { createFileRoute } from "@tanstack/react-router";

import { ReportsPage } from "@/pages/reports-page";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports & Queries · Screening Room" },
      {
        name: "description",
        content: "Run cinema revenue filters, grouped reports, and database function queries.",
      },
      { property: "og:title", content: "Reports & Queries · Screening Room" },
      {
        property: "og:description",
        content: "Cinema reporting procedures, aggregates, and function runner.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportsRoute,
});

function ReportsRoute() {
  return <ReportsPage />;
}
