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
    ],
  }),
  component: Friends,
});

function Friends() {
  const t = useT();
  return (
    <Screen>
      <div className="flex items-center gap-3 py-2">
        <button className="relative p-1 opacity-50" disabled aria-label="add friend">
          <IconPlusPerson size={32} />
        </button>
        <h1 className="font-hand text-4xl font-bold">{t("navFriends")}</h1>
      </div>
      <SketchBox seed="fr-empty" variant="dashed" className="mt-6 p-6 text-center font-hand text-2xl opacity-80">
        {t("friendsSoon")}
      </SketchBox>
    </Screen>
  );
}
