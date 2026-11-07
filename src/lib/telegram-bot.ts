import { z } from "zod";

export const telegramUpdateSchema = z.object({
  update_id: z.number().int().nonnegative(),
  message: z.object({
    chat: z.object({ id: z.number().int(), type: z.string() }),
    text: z.string().max(4096).optional(),
  }).optional(),
});

export function botCommand(text: string | undefined) {
  const command = text?.trim().split(/\s/)[0]?.split("@")[0];
  if (command === "/start") return "start";
  if (command === "/help") return "help";
  if (command === "/play") return "play";
  return "other";
}

export function botReply(command: string) {
  if (command === "help") return "Быки и Коровы: угадай число из четырёх разных цифр. Бык — цифра на своём месте, корова — цифра есть, но место другое. /play — открыть игру.";
  if (command === "start" || command === "play") return "Быки и Коровы\nГотов сыграть? Открой игру кнопкой ниже.";
  return "Открыть игру: /play\nПравила игры: /help";
}