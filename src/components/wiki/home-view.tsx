"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Users } from "lucide-react";
import { navigate } from "./router";
import { toast } from "sonner";

interface AuthorCard {
  id: string;
  slug: string;
  nickname: string;
  avatar: string | null;
  bio: string | null;
  characterCount: number;
}

export function HomeView() {
  const [authors, setAuthors] = useState<AuthorCard[] | null>(null);

  useEffect(() => {
    fetch("/api/authors")
      .then((r) => r.json())
      .then((d) => setAuthors(d.authors ?? []))
      .catch(() => { toast.error("Не удалось загрузить авторов"); setAuthors([]); });
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="mb-12 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
          <BookOpen className="h-3.5 w-3.5" /> Платформа вики-разделов разных авторов
        </div>
        <h1 className="mb-3 text-4xl font-bold tracking-tight sm:text-5xl">
          Каталог авторов и их вселенных
        </h1>
        <p className="mx-auto max-w-2xl text-base text-muted-foreground">
          Каждый автор ведёт свой раздел с персонажами, локациями и лором.
          Подайте заявку, чтобы получить собственное вики-пространство с продвинутым редактором статей.
        </p>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Разделы авторов</h2>
          {authors && <span className="text-xs text-muted-foreground">{authors.length} {plural(authors.length, ["раздел", "раздела", "разделов"])}</span>}
        </div>

        {!authors ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-44 rounded-lg" />
            ))}
          </div>
        ) : authors.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <Users className="h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Пока нет ни одного раздела. Подайте заявку — станьте первым!</p>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {authors.map((a) => (
              <button
                key={a.id}
                onClick={() => navigate({ name: "author", slug: a.slug })}
                className="group text-left"
              >
                <Card className="flex h-full flex-col gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 border">
                      {a.avatar ? <AvatarImage src={a.avatar} alt={a.nickname} /> : null}
                      <AvatarFallback>{a.nickname.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold">{a.nickname}</h3>
                      <p className="text-xs text-muted-foreground">{a.characterCount} {plural(a.characterCount, ["запись", "записи", "записей"])}</p>
                    </div>
                  </div>
                  {a.bio && <p className="line-clamp-2 text-sm text-muted-foreground">{a.bio}</p>}
                  <Badge variant="secondary" className="mt-auto w-fit">Открыть раздел →</Badge>
                </Card>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function plural(n: number, forms: [string, string, string]): string {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return forms[1];
  return forms[2];
}
