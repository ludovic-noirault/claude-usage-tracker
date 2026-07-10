export interface UsageLimit {
  percentUsed: number;
  resetsLabel: string;
}

export interface ParsedUsage {
  session: UsageLimit;
  weekly: UsageLimit;
}

export interface UsageData extends ParsedUsage {
  lastCheckedAt: string;
  stale: boolean;
}
