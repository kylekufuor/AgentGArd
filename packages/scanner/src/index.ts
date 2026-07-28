export { scan } from "./orchestrate.js";
export { runLLMScan } from "./llm.js";
export {
  runFable,
  runFableJSON,
  isFableConfigured,
  FableNotConfiguredError,
  FableApiError,
  FABLE_MODEL,
} from "./fable.js";
export type { FableOptions, FableResult, FableEffort } from "./fable.js";
export { analyzeThreat } from "./analyze.js";
export { fableVerdict } from "./fable-verdict.js";
export type { FableVerdict } from "./fable-verdict.js";
export { profileAgentRisk } from "./profile.js";
export type {
  RiskProfile,
  RiskLevel,
  RecommendedConfig,
  TopThreat,
  SampleAttack,
} from "./profile.js";
export type {
  ThreatAnalysis,
  ThreatAnalysisInput,
  ThreatTechnique,
  ThreatSeverity,
  SuggestedPattern,
} from "./analyze.js";
export type { LLMResult, ScanPayload, ScanResult, DetectionLayer, ScanSurface } from "./types.js";
