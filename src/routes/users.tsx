import { createFileRoute } from "@tanstack/react-router";

import { CustomersPage } from "@/pages/customers-page";

export const Route = createFileRoute("/users")({
  head: () => ({
    meta: [
      { title: "Customer Directory · Screening Room" },
      {
        name: "description",
        content: "View cinema customers, membership tiers, and loyalty points.",
      },
      { property: "og:title", content: "Customer Directory · Screening Room" },
      {
        property: "og:description",
        content: "Customer profiles and cinema membership management.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UsersRoute,
});

function UsersRoute() {
  return <CustomersPage />;
}
