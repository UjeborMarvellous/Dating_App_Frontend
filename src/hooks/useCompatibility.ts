import { useMemo } from 'react';
import type { UserProfile } from '../types';
import {
  getMatchRadarData,
  calculateAnswerSimilarityOnly,
  calculateTraitSimilarityOnly,
} from '../services/matchService';

export interface CompatibilityResult {
  radarData: ReturnType<typeof getMatchRadarData>;
  answerSimilarity: number;
  traitSimilarity: number;
}

/** Memoized compatibility data for a pair of users. Wraps matchService's pure calculators. */
export function useCompatibility(
  userA?: UserProfile | null,
  userB?: UserProfile | null,
): CompatibilityResult | null {
  return useMemo(() => {
    if (!userA || !userB) return null;
    return {
      radarData: getMatchRadarData(userA, userB),
      answerSimilarity: calculateAnswerSimilarityOnly(userA, userB),
      traitSimilarity: calculateTraitSimilarityOnly(userA, userB),
    };
  }, [userA, userB]);
}
