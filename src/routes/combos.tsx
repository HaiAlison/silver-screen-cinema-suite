import { createFileRoute } from "@tanstack/react-router";

import { EntityManagementPage } from "@/pages/entity-management-page";
import { comboPageConfig } from "@/pages/management-configs";

export const Route = createFileRoute("/combos")({
  head: () => ({
    meta: [
      { title: "Concessions · Screening Room" },
      { name: "description", content: "Manage cinema food and beverage combo offers and prices." },
      { property: "og:title", content: "Concessions · Screening Room" },
      { property: "og:description", content: "Cinema concession combos and pricing management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CombosRoute,
});

function CombosRoute() {
  return <EntityManagementPage config={comboPageConfig} />;
}
