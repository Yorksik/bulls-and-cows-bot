import { describe, expect, it } from "vitest";
import { mergeHistograms } from "./friend-statistics";
import { chartAxisRange } from "./game";

describe("head-to-head winning moves", () => {
  it("counts both players' winning moves on one axis", () => {
    expect(mergeHistograms({ 3: 2, 5: 1 }, { 3: 1, 7: 4 })).toEqual({ 3: 3, 5: 1, 7: 4 });
  });
  it("starts at the shortest actual win and ends at the longest for either player", () => {
    expect(chartAxisRange(mergeHistograms({ 5: 1 }, { 2: 1, 8: 2 }))).toEqual({ from: 2, to: 8 });
  });
  it("does not turn empty buckets into additional columns", () => {
    expect(mergeHistograms({ 1: 0, 5: 2 }, { 9: 0 })).toEqual({ 5: 2 });
  });
});
