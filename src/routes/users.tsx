import { createFileRoute } from "@tanstack/react-router";

import { EntityManagementPage } from "@/pages/entity-management-page";
import { userPageConfig } from "@/pages/management-configs";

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
  return <EntityManagementPage config={userPageConfig} />;
}
