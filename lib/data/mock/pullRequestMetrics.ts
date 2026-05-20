import { qualityScoreOnly } from "@/lib/metrics";
import type {
  CiStatus,
  DeploymentStatus,
  PrStatus,
  PullRequestMetric,
  SecurityScanStatus,
} from "@/lib/data/types";
import { allPrSourceRefs } from "@/lib/data/mock/sourceRefs";
import { mockIdentityMap } from "@/lib/data/mock/identityMap";

/**
 * Pull-request mock dataset
 * -----------------------------------------------------------------------
 * 96 fabricated PRs spread across 8 repos and the 12 developer personas
 * from `mockIdentityMap`. PR-level quality scores reuse the same formula
 * as the per-week rollup, sized to a single PR (1 deployment max, no
 * mergeRate bonus). The distribution of statuses, CI outcomes, security
 * scan outcomes, and AI share is hand-tuned to match each persona.
 */

const REPOS = [
  "claims-intake-service",
  "member-portal-web",
  "payment-routing-api",
  "eligibility-rules-engine",
  "provider-data-sync",
  "shared-platform-libs",
  "benefits-authorization-api",
  "care-navigation-ui",
];

const TARGET_BRANCHES = ["main", "release/2026.01", "release/2026.02"];

/** Compact per-PR spec; everything else is derived. */
interface PrSpec {
  developerId: string;
  repo: string;
  title: string;
  status: PrStatus;
  targetBranch: string;
  createdAt: string;
  mergedAt: string | null;
  aiAssistedLines: number;
  totalChangedLines: number;
  bugbotHighFindings: number;
  bugbotMediumFindings: number;
  bugbotLowFindings: number;
  ciStatus: CiStatus;
  securityScanStatus: SecurityScanStatus;
  deploymentStatus: DeploymentStatus;
  reviewerComments: number;
  reworkRequired: boolean;
}

/* -- Pull request specs ------------------------------------------------- */

/* Heavily hand-tuned to reflect each developer's archetype. Numbers chosen
 * to make the per-page filters (repo, dev, status, CI, security) yield
 * meaningful, non-empty result sets. */

const PR_SPECS: PrSpec[] = [
  // Avery Stone — clean, merged, deployed
  prMerged("dev-avery-stone", "payment-routing-api", "Reduce p99 latency on refund endpoint", "2025-12-02", "2025-12-03", 240, 360, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 6 }),
  prMerged("dev-avery-stone", "payment-routing-api", "Add idempotency keys to settlement worker", "2025-12-05", "2025-12-06", 280, 410, [0,0,1,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 7 }),
  prMerged("dev-avery-stone", "shared-platform-libs", "Cache currency conversion lookups", "2025-12-09", "2025-12-10", 190, 290, [0,0,0,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 5 }),
  prMerged("dev-avery-stone", "payment-routing-api", "Standardize retry policy on payout failures", "2025-12-15", "2025-12-16", 310, 470, [0,1,1,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 8 }),
  prMerged("dev-avery-stone", "benefits-authorization-api", "Improve metric tagging on auth checks", "2025-12-22", "2025-12-23", 220, 340, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 6 }),
  prMerged("dev-avery-stone", "payment-routing-api", "Backfill currency code on legacy ledgers", "2026-01-05", "2026-01-06", 260, 380, [0,0,1,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 7 }),
  prMerged("dev-avery-stone", "shared-platform-libs", "Expose typed error codes to consumers", "2026-01-12", "2026-01-13", 200, 310, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 5 }),
  prMerged("dev-avery-stone", "payment-routing-api", "Add structured logging to settlement worker", "2026-01-19", "2026-01-20", 230, 350, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 6 }),

  // Blake Rivera — high-risk PRs
  prOpen("dev-blake-rivera", "member-portal-web", "Rewrite member dashboard with AI-generated SSR layer", "2025-12-02", 720, 980, [2,3,4,4], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 14, rework: true }),
  prClosed("dev-blake-rivera", "member-portal-web", "Replace useEffect chains with experimental hook", "2025-12-04", 540, 720, [1,2,3,3], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 11, rework: true }),
  prMerged("dev-blake-rivera", "care-navigation-ui", "Add provider search caching", "2025-12-06", "2025-12-09", 320, 480, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 9 }),
  prOpen("dev-blake-rivera", "member-portal-web", "Bulk re-render member cards via streaming RSC", "2025-12-10", 640, 890, [1,3,3,4], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 13, rework: true }),
  prClosed("dev-blake-rivera", "member-portal-web", "Replace state management with experimental store", "2025-12-12", 480, 660, [1,2,3,3], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 10, rework: true }),
  prMerged("dev-blake-rivera", "member-portal-web", "Improve mobile nav animations", "2025-12-16", "2025-12-22", 280, 420, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 8 }),
  prOpen("dev-blake-rivera", "member-portal-web", "AI-assisted refactor of identity provider hooks", "2025-12-29", 600, 820, [2,3,4,4], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 13, rework: true }),
  prClosed("dev-blake-rivera", "care-navigation-ui", "Speculative redesign of care plan widget", "2026-01-05", 410, 580, [1,2,3,3], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 10, rework: true }),
  prMerged("dev-blake-rivera", "member-portal-web", "Fix accessibility regressions on member home", "2026-01-12", "2026-01-15", 240, 360, [0,1,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 8 }),
  prOpen("dev-blake-rivera", "member-portal-web", "AI-rewrite of saved searches", "2026-01-19", 580, 800, [1,3,3,4], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 12, rework: true }),

  // Casey Monroe — efficient, mostly merged
  prMerged("dev-casey-monroe", "claims-intake-service", "Validate adjudicator codes on intake", "2025-12-02", "2025-12-03", 120, 360, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 5 }),
  prMerged("dev-casey-monroe", "claims-intake-service", "Reject duplicate claim submissions", "2025-12-06", "2025-12-07", 140, 420, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 4 }),
  prMerged("dev-casey-monroe", "claims-intake-service", "Index claim id on intake table", "2025-12-09", "2025-12-10", 80, 280, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 3 }),
  prMerged("dev-casey-monroe", "claims-intake-service", "Add audit log on intake errors", "2025-12-16", "2025-12-17", 150, 430, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 5 }),
  prMerged("dev-casey-monroe", "claims-intake-service", "Cache ICD code lookups", "2025-12-22", "2025-12-23", 110, 340, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 4 }),
  prMerged("dev-casey-monroe", "claims-intake-service", "Improve error messaging on validation failures", "2026-01-06", "2026-01-07", 130, 380, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 5 }),
  prMerged("dev-casey-monroe", "claims-intake-service", "Add metric for duplicate claim rejections", "2026-01-12", "2026-01-13", 90, 290, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 3 }),
  prMerged("dev-casey-monroe", "claims-intake-service", "Roll up intake errors to monitoring dashboard", "2026-01-19", "2026-01-20", 100, 320, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 3 }),

  // Devon Hart — limited adoption
  prMerged("dev-devon-hart", "eligibility-rules-engine", "Fix typo in eligibility rule descriptions", "2025-12-04", "2025-12-08", 20, 180, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 2 }),
  prOpen("dev-devon-hart", "eligibility-rules-engine", "Add new spousal coverage rule", "2025-12-15", 35, 240, [0,0,0,1], { ci: "passed", sec: "clean", dep: "not_deployed", comments: 3 }),
  prMerged("dev-devon-hart", "eligibility-rules-engine", "Refresh inline docs for plan year rollover", "2025-12-22", "2026-01-05", 25, 200, [0,0,0,0], { ci: "passed", sec: "clean", dep: "not_deployed", comments: 2 }),
  prOpen("dev-devon-hart", "eligibility-rules-engine", "Investigate Medicare advantage flag", "2026-01-12", 40, 260, [0,0,1,1], { ci: "passed", sec: "clean", dep: "not_deployed", comments: 3 }),
  prMerged("dev-devon-hart", "eligibility-rules-engine", "Add validation around plan effective date", "2026-01-19", "2026-01-21", 30, 220, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 3 }),

  // Elliot Vega — large AI-heavy PRs, mixed quality
  prMerged("dev-elliot-vega", "member-portal-web", "Reorganize routing for member dashboard", "2025-12-02", "2025-12-05", 580, 820, [0,2,3,4], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 16 }),
  prClosed("dev-elliot-vega", "member-portal-web", "AI-generated experiment of plan switcher", "2025-12-04", 720, 980, [1,3,3,5], { ci: "failed", sec: "clean", dep: "not_deployed", comments: 18, rework: true }),
  prMerged("dev-elliot-vega", "care-navigation-ui", "Bulk replace deprecated UI primitives", "2025-12-08", "2025-12-12", 640, 880, [0,2,3,4], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 15 }),
  prOpen("dev-elliot-vega", "member-portal-web", "Refactor saved searches with AI suggestions", "2025-12-15", 690, 940, [1,2,3,5], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 17, rework: true }),
  prMerged("dev-elliot-vega", "care-navigation-ui", "Migrate care planner to new design system", "2025-12-22", "2025-12-28", 720, 980, [0,2,3,4], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 18 }),
  prClosed("dev-elliot-vega", "member-portal-web", "Speculative streaming list virtualization", "2026-01-05", 540, 740, [1,2,3,4], { ci: "failed", sec: "clean", dep: "not_deployed", comments: 14, rework: true }),
  prMerged("dev-elliot-vega", "member-portal-web", "Add error boundaries around member home", "2026-01-12", "2026-01-15", 480, 690, [0,2,2,4], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 13 }),
  prMerged("dev-elliot-vega", "member-portal-web", "Improve loading states on member home", "2026-01-19", "2026-01-21", 510, 720, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 12 }),

  // Finley Brooks — improving over time
  prClosed("dev-finley-brooks", "claims-intake-service", "AI rewrite of intake validation", "2025-12-02", 580, 780, [2,3,4,4], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 24, rework: true }),
  prClosed("dev-finley-brooks", "claims-intake-service", "Replace validators with AI-generated chain", "2025-12-04", 460, 640, [1,3,3,4], { ci: "failed", sec: "warnings", dep: "not_deployed", comments: 21, rework: true }),
  prMerged("dev-finley-brooks", "claims-intake-service", "Add observability for intake retries", "2025-12-10", "2025-12-15", 420, 590, [0,2,3,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 15 }),
  prMerged("dev-finley-brooks", "claims-intake-service", "Refactor intake worker to share validators", "2025-12-16", "2025-12-19", 360, 510, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 11 }),
  prMerged("dev-finley-brooks", "claims-intake-service", "Add unit tests for validator edge cases", "2025-12-22", "2025-12-24", 280, 430, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 9 }),
  prMerged("dev-finley-brooks", "claims-intake-service", "Reduce intake worker memory footprint", "2026-01-05", "2026-01-07", 240, 380, [0,1,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 8 }),
  prMerged("dev-finley-brooks", "claims-intake-service", "Add retries with backoff to intake worker", "2026-01-12", "2026-01-13", 220, 360, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 6 }),
  prMerged("dev-finley-brooks", "claims-intake-service", "Improve intake worker shutdown handling", "2026-01-19", "2026-01-20", 200, 340, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 5 }),

  // Jordan Vale — context-heavy, mixed merges
  prMerged("dev-jordan-vale", "shared-platform-libs", "Refactor logging configuration", "2025-12-04", "2025-12-09", 280, 420, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 11 }),
  prOpen("dev-jordan-vale", "shared-platform-libs", "Explore unified config library", "2025-12-09", 310, 460, [0,2,3,3], { ci: "failed", sec: "clean", dep: "not_deployed", comments: 14, rework: true }),
  prMerged("dev-jordan-vale", "provider-data-sync", "Document scheduler interface", "2025-12-15", "2025-12-19", 240, 380, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 10 }),
  prClosed("dev-jordan-vale", "shared-platform-libs", "Speculative dependency upgrade", "2025-12-22", 290, 430, [0,2,2,3], { ci: "failed", sec: "clean", dep: "not_deployed", comments: 12, rework: true }),
  prMerged("dev-jordan-vale", "provider-data-sync", "Add tracing around sync orchestrator", "2026-01-05", "2026-01-08", 260, 400, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 11 }),
  prMerged("dev-jordan-vale", "shared-platform-libs", "Document expected env vars for libs", "2026-01-12", "2026-01-14", 220, 360, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 10 }),
  prOpen("dev-jordan-vale", "shared-platform-libs", "Investigate config refresh hooks", "2026-01-19", 250, 390, [0,1,2,3], { ci: "pending", sec: "not_scanned", dep: "not_deployed", comments: 9 }),

  // Morgan Ellis — quiet, very clean
  prMerged("dev-morgan-ellis", "provider-data-sync", "Add idempotent key to sync job", "2025-12-03", "2025-12-04", 130, 380, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 5 }),
  prMerged("dev-morgan-ellis", "provider-data-sync", "Refactor scheduler timezone handling", "2025-12-08", "2025-12-09", 110, 320, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 4 }),
  prMerged("dev-morgan-ellis", "provider-data-sync", "Backfill missing provider taxonomy fields", "2025-12-15", "2025-12-16", 150, 410, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 5 }),
  prMerged("dev-morgan-ellis", "provider-data-sync", "Index lookup table on tax id", "2025-12-22", "2025-12-23", 90, 280, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 3 }),
  prMerged("dev-morgan-ellis", "provider-data-sync", "Improve error messages on sync failures", "2026-01-05", "2026-01-06", 120, 340, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 4 }),
  prMerged("dev-morgan-ellis", "provider-data-sync", "Tighten sync worker shutdown handling", "2026-01-12", "2026-01-13", 100, 310, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 3 }),
  prMerged("dev-morgan-ellis", "provider-data-sync", "Add metrics for sync skips", "2026-01-19", "2026-01-20", 110, 330, [0,0,0,1], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 3 }),

  // Riley Quinn — good merges but security flags
  prMerged("dev-riley-quinn", "eligibility-rules-engine", "Add caching layer to rules evaluator", "2025-12-03", "2025-12-04", 190, 410, [0,1,2,2], { ci: "passed", sec: "warnings", dep: "deployed_stage", comments: 8 }),
  prMerged("dev-riley-quinn", "eligibility-rules-engine", "Improve rule audit trail", "2025-12-09", "2025-12-10", 220, 460, [0,1,2,2], { ci: "passed", sec: "warnings", dep: "deployed_stage", comments: 9 }),
  prMerged("dev-riley-quinn", "eligibility-rules-engine", "Refactor benefits lookup", "2025-12-15", "2025-12-16", 210, 440, [0,1,2,2], { ci: "passed", sec: "blocked", dep: "deployed_stage", comments: 9 }),
  prOpen("dev-riley-quinn", "eligibility-rules-engine", "Add SSN-aware rule loader", "2025-12-22", 240, 480, [0,1,2,3], { ci: "passed", sec: "blocked", dep: "not_deployed", comments: 10 }),
  prMerged("dev-riley-quinn", "eligibility-rules-engine", "Improve external lookup retries", "2026-01-05", "2026-01-06", 200, 420, [0,1,2,2], { ci: "passed", sec: "warnings", dep: "deployed_stage", comments: 8 }),
  prMerged("dev-riley-quinn", "eligibility-rules-engine", "Improve eligibility cache eviction", "2026-01-12", "2026-01-13", 230, 470, [0,1,2,3], { ci: "passed", sec: "warnings", dep: "deployed_stage", comments: 10 }),
  prOpen("dev-riley-quinn", "eligibility-rules-engine", "Add encryption boundary docs", "2026-01-19", 180, 380, [0,1,2,2], { ci: "passed", sec: "warnings", dep: "not_deployed", comments: 7 }),

  // Taylor Knox — premium-heavy, average quality
  prMerged("dev-taylor-knox", "provider-data-sync", "Premium-model assisted refactor of ingest", "2025-12-02", "2025-12-04", 380, 580, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 11 }),
  prClosed("dev-taylor-knox", "provider-data-sync", "Speculative migration to new sync framework", "2025-12-08", 420, 620, [0,2,3,4], { ci: "failed", sec: "clean", dep: "not_deployed", comments: 13, rework: true }),
  prMerged("dev-taylor-knox", "provider-data-sync", "Use premium-model assist to rewrite mapper", "2025-12-15", "2025-12-17", 400, 600, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 11 }),
  prMerged("dev-taylor-knox", "provider-data-sync", "Refactor data validators", "2025-12-22", "2025-12-23", 360, 540, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 10 }),
  prMerged("dev-taylor-knox", "provider-data-sync", "Add ingestion benchmarks", "2026-01-05", "2026-01-07", 380, 570, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 11 }),
  prClosed("dev-taylor-knox", "provider-data-sync", "AI rewrite of legacy queue manager", "2026-01-12", 410, 610, [0,2,3,4], { ci: "failed", sec: "clean", dep: "not_deployed", comments: 12, rework: true }),
  prMerged("dev-taylor-knox", "provider-data-sync", "Tighten retries in ingest pipeline", "2026-01-19", "2026-01-21", 370, 560, [0,1,2,3], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 11 }),

  // Cameron Lee — team lead style, strong reviews
  prMerged("dev-cameron-lee", "shared-platform-libs", "Promote logging utilities to v3", "2025-12-02", "2025-12-04", 250, 470, [0,0,1,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 12 }),
  prMerged("dev-cameron-lee", "shared-platform-libs", "Add lint rules for repo conventions", "2025-12-08", "2025-12-09", 220, 420, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 10 }),
  prMerged("dev-cameron-lee", "shared-platform-libs", "Standardize repository boundary types", "2025-12-15", "2025-12-17", 260, 480, [0,1,1,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 13 }),
  prMerged("dev-cameron-lee", "shared-platform-libs", "Improve typed error code system", "2025-12-22", "2025-12-23", 240, 450, [0,0,1,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 12 }),
  prMerged("dev-cameron-lee", "shared-platform-libs", "Add docs for shared logging utilities", "2026-01-05", "2026-01-07", 200, 380, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 11 }),
  prMerged("dev-cameron-lee", "shared-platform-libs", "Improve auth utilities ergonomics", "2026-01-12", "2026-01-13", 230, 430, [0,0,1,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 12 }),
  prMerged("dev-cameron-lee", "shared-platform-libs", "Add internal monitoring helpers", "2026-01-19", "2026-01-20", 220, 410, [0,0,1,3], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 12 }),

  // Parker Hayes — ramping up
  prClosed("dev-parker-hayes", "payment-routing-api", "First exploration of payouts repo", "2025-12-03", 30, 220, [0,0,0,1], { ci: "passed", sec: "clean", dep: "not_deployed", comments: 4 }),
  prClosed("dev-parker-hayes", "payment-routing-api", "Investigate retry config", "2025-12-10", 45, 260, [0,0,0,1], { ci: "passed", sec: "clean", dep: "not_deployed", comments: 5 }),
  prMerged("dev-parker-hayes", "payment-routing-api", "Add doc comments to retry config", "2025-12-16", "2025-12-19", 75, 320, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 6 }),
  prMerged("dev-parker-hayes", "payment-routing-api", "Add basic unit tests for retry helper", "2026-01-05", "2026-01-07", 120, 390, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 7 }),
  prMerged("dev-parker-hayes", "payment-routing-api", "Tidy logging in payment dispatcher", "2026-01-12", "2026-01-14", 180, 440, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_stage", comments: 8 }),
  prMerged("dev-parker-hayes", "payment-routing-api", "Add metrics for retry exhaustion", "2026-01-19", "2026-01-21", 220, 470, [0,0,1,2], { ci: "passed", sec: "clean", dep: "deployed_prod", comments: 8 }),
];

/* -- spec builders ------------------------------------------------------ */

type FindingsTuple = [number, number, number];

interface OutcomeShape {
  ci: CiStatus;
  sec: SecurityScanStatus;
  dep: DeploymentStatus;
  comments: number;
  rework?: boolean;
}

function prMerged(
  developerId: string,
  repo: string,
  title: string,
  createdAt: string,
  mergedAt: string,
  aiAssistedLines: number,
  totalChangedLines: number,
  findings: FindingsTuple,
  outcome: OutcomeShape,
): PrSpec {
  return buildSpec(developerId, repo, title, createdAt, mergedAt, "merged", aiAssistedLines, totalChangedLines, findings, outcome);
}

function prOpen(
  developerId: string,
  repo: string,
  title: string,
  createdAt: string,
  aiAssistedLines: number,
  totalChangedLines: number,
  findings: FindingsTuple,
  outcome: OutcomeShape,
): PrSpec {
  return buildSpec(developerId, repo, title, createdAt, null, "open", aiAssistedLines, totalChangedLines, findings, outcome);
}

function prClosed(
  developerId: string,
  repo: string,
  title: string,
  createdAt: string,
  aiAssistedLines: number,
  totalChangedLines: number,
  findings: FindingsTuple,
  outcome: OutcomeShape,
): PrSpec {
  return buildSpec(developerId, repo, title, createdAt, null, "closed", aiAssistedLines, totalChangedLines, findings, outcome);
}

function buildSpec(
  developerId: string,
  repo: string,
  title: string,
  createdAt: string,
  mergedAt: string | null,
  status: PrStatus,
  aiAssistedLines: number,
  totalChangedLines: number,
  findings: FindingsTuple,
  outcome: OutcomeShape,
): PrSpec {
  return {
    developerId,
    repo,
    title,
    status,
    targetBranch: pickBranch(repo),
    createdAt,
    mergedAt,
    aiAssistedLines,
    totalChangedLines,
    bugbotHighFindings: findings[0],
    bugbotMediumFindings: findings[1],
    bugbotLowFindings: findings[2],
    ciStatus: outcome.ci,
    securityScanStatus: outcome.sec,
    deploymentStatus: outcome.dep,
    reviewerComments: outcome.comments,
    reworkRequired: Boolean(outcome.rework),
  };
}

function pickBranch(repo: string): string {
  // Deterministic but mixed across PRs.
  const hash = simpleHash(repo);
  return TARGET_BRANCHES[hash % TARGET_BRANCHES.length];
}

function simpleHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function deterministicCommitShas(prKey: string): string[] {
  // 1-3 commit SHAs derived from the PR key so they're stable across renders.
  const baseHash = simpleHash(prKey).toString(16).padStart(10, "0");
  const count = (simpleHash(prKey) % 3) + 1;
  const shas: string[] = [];
  for (let i = 0; i < count; i++) {
    const tail = simpleHash(prKey + ":" + i).toString(16).padStart(10, "0");
    shas.push((baseHash + tail).slice(0, 40));
  }
  return shas;
}

/** Build the final normalized PR records from the compact specs. */
export const mockPullRequestMetrics: PullRequestMetric[] = PR_SPECS.map(
  (spec, idx) => {
    const identity = mockIdentityMap.find(
      (id) => id.developerId === spec.developerId,
    );
    if (!identity) {
      throw new Error(
        `No identity for ${spec.developerId} — add to identityMap.ts.`,
      );
    }

    const prNumber = 10000 + idx;
    const prId = `${spec.repo}#${prNumber}`;
    const aiSharePct =
      spec.totalChangedLines > 0
        ? spec.aiAssistedLines / spec.totalChangedLines
        : 0;

    const qualityScore = qualityScoreOnly({
      bugbotHighFindings: spec.bugbotHighFindings,
      bugbotMediumFindings: spec.bugbotMediumFindings,
      bugbotLowFindings: spec.bugbotLowFindings,
      ciFailureRate: spec.ciStatus === "failed" ? 1 : 0,
      reworkPrs: spec.reworkRequired ? 1 : 0,
      securityScanFailures: spec.securityScanStatus === "blocked" ? 1 : 0,
      reviewerCommentCount: spec.reviewerComments,
      productionDeployments: spec.deploymentStatus === "deployed_prod" ? 1 : 0,
      mergeRate: spec.status === "merged" ? 1 : 0,
    });

    return {
      prId,
      externalPrUrl: `https://dev.azure.com/example-health/_git/${spec.repo}/pullrequest/${prNumber}`,
      title: spec.title,
      developerId: spec.developerId,
      developerName: identity.displayName,
      developerEmail: identity.cursorUserEmail,
      team: identity.team,
      repo: spec.repo,
      createdAt: spec.createdAt,
      mergedAt: spec.mergedAt,
      status: spec.status,
      targetBranch: spec.targetBranch,
      commitShas: deterministicCommitShas(prId),
      aiAssistedLines: spec.aiAssistedLines,
      totalChangedLines: spec.totalChangedLines,
      aiSharePct,
      bugbotHighFindings: spec.bugbotHighFindings,
      bugbotMediumFindings: spec.bugbotMediumFindings,
      bugbotLowFindings: spec.bugbotLowFindings,
      ciStatus: spec.ciStatus,
      securityScanStatus: spec.securityScanStatus,
      deploymentStatus: spec.deploymentStatus,
      reviewerComments: spec.reviewerComments,
      reworkRequired: spec.reworkRequired,
      qualityScore,
      sourceRefs: allPrSourceRefs,
    };
  },
);

/** Export the canonical repo list for filter dropdowns. */
export const mockRepos = REPOS;
