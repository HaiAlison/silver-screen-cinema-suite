import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/pages/login-page";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In · Screening Room Cinema" },
      { name: "description", content: "Sign in to Screening Room cinema operations suite." },
      { property: "og:title", content: "Sign In · Screening Room Cinema" },
      {
        property: "og:description",
        content: "Cinema operations and box office management sign in.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});
