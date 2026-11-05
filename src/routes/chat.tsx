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
    ],
  }),
  component: Chat,
});

function Chat() {
  const t = useT();
  return (
    <Screen>
      <h1 className="py-2 font-hand text-4xl font-bold">{t("navChat")}</h1>
      <SketchBox seed="chat-empty" variant="dashed" className="mt-6 p-6 text-center font-hand text-2xl opacity-80">
        {t("chatSoon")}
      </SketchBox>
    </Screen>
  );
}
