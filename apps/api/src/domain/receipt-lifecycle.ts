export type MatchStatus = "unmatched" | "suggested" | "matched";

export const deriveMatchStatus = (input: {
  matchScoreTotal: number | null;
  matchedTransactionId: string | null;
}): MatchStatus => {
  if (!input.matchScoreTotal) {
    return input.matchedTransactionId ? "suggested" : "unmatched";
  }

  if (input.matchScoreTotal >= 0.85) {
    return "matched";
  }

  if (input.matchScoreTotal >= 0.7) {
    return "suggested";
  }

  return "unmatched";
};
