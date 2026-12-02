export type Language = 'fr' | 'ar';

export type Screen = 'login' | 'upload' | 'impact' | 'operation';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export type CauseId =
  | 'pens'
  | 'books'
  | 'backpacks'
  | 'clothes_tablets'
  | 'school_bus';

export type AllocationMap = Record<CauseId, number>;

export interface MilestoneStatus {
  id: CauseId;
  thresholdDt: number;
  unlocked: boolean;
}

export interface ContributorSummary {
  id: string;
  name: string;
  totalDt: number;
  donationsCount: number;
  lastDonatedAt: string;
  isDemo?: boolean;
  isCurrentUser?: boolean;
}

export interface UserDonationSummary {
  totalDt: number;
  donationsCount: number;
}

export interface ImpactState {
  demoTotalsByCause: AllocationMap;
  demoTotalCollectiveDt: number;
  demoCollectiveGoalDt: number;
  demoBusGoalDt: number;
  demoDonorCount: number;
  milestones: MilestoneStatus[];
  contributors: ContributorSummary[];
  myDonations?: UserDonationSummary;
}

export interface ReceiptAnalyzeResponse {
  status: 'ok' | 'no_donation_line' | 'unreadable';
  amountDt: number;
  foundDonationLine: boolean;
  matchedLine: string;
  ticketHash: string | null;
  fileHash: string;
  allocationToken?: string;
}

export interface ActiveReceipt {
  amountDt: number;
  matchedLine: string;
  ticketHash: string | null;
  fileHash: string | null;
  allocationToken?: string;
  isSample: boolean;
}
