"use client";

import { type ReactNode } from "react";

export type Route =
  | { name: "home" }
  | { name: "author"; slug: string }
  | { name: "character"; slug: string; charSlug: string }
  | { name: "character-edit"; slug: string; charId: string }
  | { name: "admin" }
  | { name: "section-designer"; slug: string }
  | { name: "section-manager"; slug: string };

export function parseHash(): Route {
  const h = window.location.hash.replace(/^#/, "");
  if (!h) return { name: "home" };
  const parts = h.split("/");
  if (parts[0] === "admin") return { name: "admin" };
  if (parts[0] === "author" && parts[1]) {
    if (parts[2] === "designer") return { name: "section-designer", slug: parts[1] };
    if (parts[2] === "manager") return { name: "section-manager", slug: parts[1] };
    if (parts[2] === "char" && parts[3]) return { name: "character", slug: parts[1], charSlug: parts[3] };
    if (parts[3] === "edit" && parts[2]) return { name: "character-edit", slug: parts[1], charId: parts[2] };
    return { name: "author", slug: parts[1] };
  }
  return { name: "home" };
}

export function navigate(route: Route) {
  let hash = "";
  switch (route.name) {
    case "home": hash = ""; break;
    case "admin": hash = "admin"; break;
    case "author": hash = `author/${route.slug}`; break;
    case "character": hash = `author/${route.slug}/char/${route.charSlug}`; break;
    case "character-edit": hash = `author/${route.slug}/${route.charId}/edit`; break;
    case "section-designer": hash = `author/${route.slug}/designer`; break;
    case "section-manager": hash = `author/${route.slug}/manager`; break;
  }
  window.location.hash = hash;
  if (route.name === "home") window.scrollTo({ top: 0 });
}

export function hashFor(route: Route): string {
  switch (route.name) {
    case "home": return "";
    case "admin": return "admin";
    case "author": return `author/${route.slug}`;
    case "character": return `author/${route.slug}/char/${route.charSlug}`;
    case "character-edit": return `author/${route.slug}/${route.charId}/edit`;
    case "section-designer": return `author/${route.slug}/designer`;
    case "section-manager": return `author/${route.slug}/manager`;
  }
}
