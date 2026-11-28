"use client";

import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/wiki/site-header";
import { HomeView } from "@/components/wiki/home-view";
import { SectionView } from "@/components/wiki/section-view";
import { CharacterView } from "@/components/wiki/character-view";
import { CharacterEditor } from "@/components/wiki/character-editor";
import { AdminView } from "@/components/wiki/admin-view";
import { DesignerView } from "@/components/wiki/designer-view";
import { ManagerView } from "@/components/wiki/manager-view";
import { parseHash, type Route } from "@/components/wiki/router";

export default function Home() {
  const [route, setRoute] = useState<Route>({ name: "home" });

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    onHash();
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        {route.name === "home" && <HomeView />}
        {route.name === "admin" && <AdminView key="admin" />}
        {route.name === "author" && <SectionView key={`sec-${route.slug}`} slug={route.slug} />}
        {route.name === "character" && <CharacterView key={`char-${route.slug}-${route.charSlug}`} slug={route.slug} charSlug={route.charSlug} />}
        {route.name === "character-edit" && <CharacterEditor key={`edit-${route.slug}-${route.charId}`} slug={route.slug} charId={route.charId} />}
        {route.name === "section-designer" && <DesignerView key={`des-${route.slug}`} slug={route.slug} />}
        {route.name === "section-manager" && <ManagerView key={`mgr-${route.slug}`} slug={route.slug} />}
      </main>
      <footer className="mt-auto border-t border-border bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row">
          <span>Вики персонажей · платформа авторов</span>
          <span>Этап 1: имитация на кодах. Архитектура готова к миграции в Supabase.</span>
        </div>
      </footer>
    </div>
  );
}
