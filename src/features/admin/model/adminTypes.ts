export interface AdminCheck {
  isAdmin: boolean;
}

/** GET /admin/stats/donations - both figures are integer cents. */
export interface DonationStats {
  totalDonatedCents: number;
  currentMonthlyCents: number;
}

/** GET /admin/stats/drafts/{draftType} */
export interface DraftStats {
  gameType: string;
  totalGames: number;
  gamesCompleted: number;
}

/** Draft formats with an admin stats endpoint. */
export const DRAFT_STAT_TYPES = ['pyramid', 'classic', 'burn'] as const;
export type DraftStatType = (typeof DRAFT_STAT_TYPES)[number];
