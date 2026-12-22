import { createFileRoute } from "@tanstack/react-router";
import { Screen, useT } from "@/components/AppShell";
import { IconPlusPerson } from "@/components/sketch/Icons";
import { SketchBox } from "@/components/sketch/Sketch";

export const Route = createFileRoute("/friends")({
  head: () => ({
    meta: [
      { title: "Друзья — Быки и Коровы" },
      { name: "description", content: "Приглашай друзей из Телеграма и играй против них." },
      { property: "og:title", content: "Друзья — Быки и Коровы" },
      { property: "og:description", content: "Игра против друзей в реальном времени." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Friends,
});

function Friends() {
  const t = useT();
  return (
    <Screen header={<h1 className="flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("navFriends")}</h1>}>
      <div className="relative flex min-h-9 shrink-0 items-center">
        <button className="p-1 opacity-50" disabled aria-label="add friend">
          <IconPlusPerson size={32} />
        </button>
      </div>
      <SketchBox seed="fr-empty" variant="dashed" className="mt-6 p-6 text-center font-hand text-2xl opacity-80">
        {t("friendsSoon")}
      </SketchBox>
    </Screen>
  );
}
