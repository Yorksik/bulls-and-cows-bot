import { createFileRoute } from "@tanstack/react-router";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox } from "@/components/sketch/Sketch";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Чат — Быки и Коровы" },
      { name: "description", content: "Переписка с друзьями прямо в игре." },
      { property: "og:title", content: "Чат — Быки и Коровы" },
      { property: "og:description", content: "Переписка с друзьями прямо в игре." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Chat,
});

function Chat() {
  const t = useT();
  return (
    <Screen header={<h1 className="flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("navChat")}</h1>}>
      <SketchBox seed="chat-empty" variant="dashed" className="mt-6 p-6 text-center font-hand text-2xl opacity-80">
        {t("chatSoon")}
      </SketchBox>
    </Screen>
  );
}
