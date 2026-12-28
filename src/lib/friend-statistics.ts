import { z } from "zod";

const side = z.object({ wins: z.number(), gaveUp: z.number(), histogram: z.record(z.string(), z.number()), avg: z.number().nullable(), shortest: z.number().nullable(), longest: z.number().nullable() });
export const friendStatisticsSchema = z.object({
  total: z.number(), draws: z.number(), me: side, friend: side,
  recent: z.array(z.object({ code: z.string(), at: z.string(), outcome: z.enum(["win", "loss", "draw"]), myMoves: z.number(), friendMoves: z.number(), myResult: z.string().nullable(), friendResult: z.string().nullable() })),
});
export type FriendStatistics = z.infer<typeof friendStatisticsSchema> & { name: string };

// The shared axis covers both players' actual winning moves, without extra columns.
export function mergeHistograms(a: Record<number, number>, b: Record<number, number>) {
  const result: Record<number, number> = {};
  for (const values of [a, b]) for (const [move, count] of Object.entries(values)) {
    if (count > 0) result[Number(move)] = (result[Number(move)] ?? 0) + count;
  }
  return result;
}
