import { z } from "zod";
import { DUEL_CODE } from "./duel";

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

// "/start d_ABC234" is an invitation to a duel.
export function duelInvite(text: string | undefined) {
  const code = text?.trim().match(/^\/start(?:@\w+)?\s+d_(\w+)$/)?.[1]?.toUpperCase();
  return code && DUEL_CODE.test(code) ? code : null;
}

export function botReply(command: string, invited = false) {
  if (invited) return "Тебя зовут на дуэль в «Быки и Коровы»!\nОткрой игру кнопкой ниже.";
  if (command === "help") return "Быки и Коровы: угадай число из четырёх разных цифр. Бык — цифра на своём месте, корова — цифра есть, но место другое. /play — открыть игру.";
  if (command === "start" || command === "play") return "Быки и Коровы\nГотов сыграть? Открой игру кнопкой ниже.";
  return "Открыть игру: /play\nПравила игры: /help";
}