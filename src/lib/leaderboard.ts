export interface EvalEntry {
  submissionId: string;
  judgeId: string;
  practicalityScore: number;
  environmentalImpactScore: number;
  creativityScore: number;
  presentationScore: number;
  totalScore: number;
}

export interface SubmissionSummary {
  id: string;
  submissionCode: string;
  ideaTitle: string;
  category: string;
  createdAt: string;
}

export interface LeaderboardRow extends SubmissionSummary {
  evaluationCount: number;
  averageTotal: number | null;
  averageEnvironmentalImpact: number | null;
  rank: number;
}

/**
 * Computes ranked leaderboard across judges.
 * Tie-break rule:
 * 1. Higher average total score (descending)
 * 2. Higher average environmental impact score (descending)
 * 3. Earlier submission timestamp (ascending)
 */
export function computeLeaderboard(
  submissions: SubmissionSummary[],
  evaluations: EvalEntry[]
): LeaderboardRow[] {
  const bySub = new Map<string, EvalEntry[]>();
  for (const ev of evaluations) {
    const list = bySub.get(ev.submissionId) ?? [];
    list.push(ev);
    bySub.set(ev.submissionId, list);
  }

  const rows: Omit<LeaderboardRow, "rank">[] = submissions.map((s) => {
    const evs = bySub.get(s.id) ?? [];
    if (evs.length === 0) {
      return {
        ...s,
        evaluationCount: 0,
        averageTotal: null,
        averageEnvironmentalImpact: null,
      };
    }
    const sumTotal = evs.reduce((acc, e) => acc + e.totalScore, 0);
    const sumEnv = evs.reduce((acc, e) => acc + e.environmentalImpactScore, 0);
    return {
      ...s,
      evaluationCount: evs.length,
      averageTotal: Math.round((sumTotal / evs.length) * 100) / 100,
      averageEnvironmentalImpact: Math.round((sumEnv / evs.length) * 100) / 100,
    };
  });

  rows.sort((a, b) => {
    const aScore = a.averageTotal ?? -1;
    const bScore = b.averageTotal ?? -1;
    if (bScore !== aScore) return bScore - aScore;

    const aEnv = a.averageEnvironmentalImpact ?? -1;
    const bEnv = b.averageEnvironmentalImpact ?? -1;
    if (bEnv !== aEnv) return bEnv - aEnv;

    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  return rows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));
}
