export type ScanRow = {
  id: string;
  input: string;
  safe: boolean;
  threats: string[];
  confidence: number;
  flaggedSegment: string | null;
  detectionLayer: string;
  latencyMs: number;
  createdAt: string;
};

export type Verdict = "all" | "flagged" | "safe";
export type DateRange = "today" | "7days" | "30days";
export type ViewMode = "table" | "feed";
