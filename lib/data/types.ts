/**
 * Normalized application-level types for the AI Engineering ROI Dashboard.
 *
 * Every page and component in the app depends ONLY on these types — never on
 * raw provider/API response shapes. The data layer (providers + normalize/*)
 * is responsible for mapping raw source records into these shapes so the UI
 * remains stable as new integrations are added.
 *
 * Today: MockDataProvider fills these out from static seed files.
 * Later:  Cursor APIs + Azure DevOps + CI/CD + security + release providers
 *         populate them via the normalize/* layer.
 */

/** ISO date string in YYYY-MM-DD format representing the start of an ISO week. */
export type WeekStart = string;

/** Lineage record explaining where a single metric ultimately came from. */
export interface SourceRef {
  /** The normalized metric name (e.g. "cursorSpendUsd"). */
  metricName: string;
  /** The originating system in production (e.g. "Cursor Admin API"). */
  sourceSystem: string;
  /** The original field/concept in that system (e.g. "user_spend_usd"). */
  sourceField: string;
  /** How the value is collected (API pull, export, webhook, etc.). */
  collectionMethod: string;
  /** Join keys used to associate this metric with the rest of the row. */
  joinKey: string;
  /** Notes about caveats, retention, sampling, etc. */
  notes?: string;
  /** Documentation URL for the exact API endpoint that returns this field. */
  apiDocsUrl?: string;
}

/**
 * Direct API endpoint reference for a metric: the request shape and the
 * exact field(s) inside the response that populate the displayed value.
 * Rendered as a clickable link in the Data Sources table so reviewers can
 * jump straight from a metric to "where do I actually fetch this".
 */
export interface ApiEndpointRef {
  /** Display label for the endpoint (e.g. "Admin API · /teams/spend"). */
  label: string;
  /** Public documentation URL for the endpoint. */
  docsUrl: string;
  /** HTTP method (GET, POST, etc.). Used to render the call signature. */
  method: "GET" | "POST" | "PATCH" | "DELETE";
  /** Path on `https://api.cursor.com` (e.g. "/teams/spend"). */
  path: string;
  /**
   * The response field(s) that populate the displayed metric. Listed so a
   * reviewer can see exactly which JSON keys to read from the response.
   */
  responseFields: string[];
  /** Availability constraints (e.g. "Enterprise only", "Alpha"). */
  availability?: string;
  /** True if the value must be derived from raw response fields, not read directly. */
  derived?: boolean;
}

/** ROI classification bucket assigned by `classifyDeveloper`. */
export type RoiBucket =
  | "AI power user producing value"
  | "Efficient productive user"
  | "Expensive churn"
  | "Low adoption / monitor"
  | "Investigate"
  | "Coach";

/** PR lifecycle status. */
export type PrStatus = "merged" | "closed" | "open" | "draft";

/** Tri-state CI summary that abstracts customer-specific pipeline outputs. */
export type CiStatus = "passed" | "failed" | "skipped" | "pending";

/** Security scanner summary status. */
export type SecurityScanStatus = "clean" | "warnings" | "blocked" | "not_scanned";

/** Release/deployment outcome relative to a PR's commits. */
export type DeploymentStatus =
  | "deployed_prod"
  | "deployed_stage"
  | "not_deployed"
  | "rolled_back";

/** A single developer-week row of normalized metrics. */
export interface DeveloperWeeklyMetric {
  weekStart: WeekStart;
  developerId: string;
  developerName: string;
  developerEmail: string;
  team: string;
  /** Cursor-sourced fields ----------------------------------------------- */
  cursorSpendUsd: number;
  agentRuns: number;
  premiumModelUsagePct: number;
  aiAssistedCommittedLines: number;
  totalCommittedLines: number;
  /** Calculated from Cursor + SCM join. */
  aiCodeSurvivalRate: number;
  /**
   * Bugbot / automated review findings by severity. The Bugbot Analytics
   * API exposes high / medium / low — there is no `critical` tier in the
   * public response.
   */
  bugbotHighFindings: number;
  bugbotMediumFindings: number;
  bugbotLowFindings: number;
  /** Customer SDLC-sourced fields --------------------------------------- */
  prsOpened: number;
  prsMerged: number;
  mergeRate: number;
  ciFailureRate: number;
  reworkPrs: number;
  productionDeployments: number;
  securityScanFailures: number;
  reviewerCommentCount: number;
  avgPrCycleTimeHours: number;
  /** Derived executive signals ------------------------------------------ */
  qualityScore: number;
  spendPerMergedPr: number;
  roiBucket: RoiBucket;
  recommendedAction: string;
  /** Lineage for each contributing metric. */
  sourceRefs: SourceRef[];
}

/** A single normalized PR-level record. */
export interface PullRequestMetric {
  prId: string;
  externalPrUrl: string;
  title: string;
  developerId: string;
  developerName: string;
  developerEmail: string;
  team: string;
  repo: string;
  createdAt: string;
  mergedAt: string | null;
  status: PrStatus;
  targetBranch: string;
  commitShas: string[];
  /** Cursor-sourced AI attribution. */
  aiAssistedLines: number;
  totalChangedLines: number;
  aiSharePct: number;
  /** Bugbot / automated review findings (high / medium / low — no `critical` in the public API). */
  bugbotHighFindings: number;
  bugbotMediumFindings: number;
  bugbotLowFindings: number;
  /** Customer SDLC-sourced quality outcomes. */
  ciStatus: CiStatus;
  securityScanStatus: SecurityScanStatus;
  deploymentStatus: DeploymentStatus;
  reviewerComments: number;
  reworkRequired: boolean;
  /** Derived. */
  qualityScore: number;
  sourceRefs: SourceRef[];
}

/** Roll-up of developer-weekly metrics into a single team-week row. */
export interface TeamWeeklyMetric {
  weekStart: WeekStart;
  team: string;
  totalSpendUsd: number;
  spendAtRiskUsd: number;
  prsOpened: number;
  prsMerged: number;
  mergeRate: number;
  aiAssistedCommittedLines: number;
  aiCodeSurvivalRate: number;
  avgQualityScore: number;
  securityScanFailures: number;
  productionDeployments: number;
  spendPerMergedPr: number;
  recommendedAction: string;
}

/** Executive-level numbers shown on the Overview hero cards. */
export interface ExecutiveSummary {
  windowLabel: string;
  totalSpendUsd: number;
  spendAtRiskUsd: number;
  prsMergedInfluencedByAi: number;
  aiAssistedCommittedLines: number;
  averageQualityScore: number;
  aiCodeSurvivalRate: number;
  powerUserCount: number;
  hotspotCount: number;
  estimatedSavingsOpportunityUsd: number;
  insights: string[];
}

/** Mapping of one displayed metric to its source-of-truth in production. */
export interface DataSourceDefinition {
  metric: string;
  prototypeField: string;
  currentDemoSource: string;
  realWorldSource: string;
  collectionMethod: string;
  joinKeys: string[];
  caveats: string;
  ownerSystem: string;
  /**
   * Direct API endpoint references for this metric. Empty when the metric
   * comes from a customer SDLC system without a single canonical Cursor
   * endpoint (e.g. CI pipelines, security scanners, release tooling).
   */
  apiEndpoints?: ApiEndpointRef[];
}

/** Single row in the identity-mapping table. */
export interface IdentityMapRecord {
  developerId: string;
  displayName: string;
  team: string;
  cursorUserEmail: string;
  azureDevOpsUserEmail: string;
  azureDevOpsDescriptor: string;
  gitAuthorEmail: string;
}

/** Recommendation card shown on the Recommended Actions page. */
export interface RecommendationCard {
  id: string;
  group: "Expand" | "Coach" | "Control" | "Investigate";
  target: string;
  team: string;
  reason: string;
  supportingMetrics: string[];
  recommendedAction: string;
  expectedOutcome: string;
  sourceSignals: string[];
}

/** Self-documenting definition of the Quality Score formula. */
export interface QualityScoreDefinition {
  base: number;
  description: string;
  components: Array<{
    label: string;
    expression: string;
    rationale: string;
  }>;
  caveats: string;
}

/** Full payload returned by `getDashboardData`. UI consumes only this. */
export interface DashboardData {
  developerWeeklyMetrics: DeveloperWeeklyMetric[];
  pullRequestMetrics: PullRequestMetric[];
  teamWeeklyMetrics: TeamWeeklyMetric[];
  executiveSummary: ExecutiveSummary;
  dataSources: DataSourceDefinition[];
  qualityScoreDefinition: QualityScoreDefinition;
  recommendations: RecommendationCard[];
  identityMap: IdentityMapRecord[];
}
