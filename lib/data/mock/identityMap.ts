import type { IdentityMapRecord } from "@/lib/data/types";

/**
 * Identity mapping seed data
 * -----------------------------------------------------------------------
 * In production, mapping a Cursor user to their DevOps activity is non-
 * trivial — Cursor identity is usually a corporate email, while Git
 * commit author may differ (work email vs personal vs service account),
 * and Azure DevOps uses identity descriptors that are not interchangeable
 * with email addresses. This table is the join key directory.
 *
 * All names are fabricated demo personas. Do not treat as customer data.
 */
export const mockIdentityMap: IdentityMapRecord[] = [
  {
    developerId: "dev-avery-stone",
    displayName: "Avery Stone",
    team: "Payments",
    cursorUserEmail: "avery.stone@example-health.test",
    azureDevOpsUserEmail: "avery.stone@example-health.test",
    azureDevOpsDescriptor: "aad.f8a23c11-avery-stone",
    gitAuthorEmail: "avery.stone@example-health.test",
  },
  {
    developerId: "dev-blake-rivera",
    displayName: "Blake Rivera",
    team: "Member Portal",
    cursorUserEmail: "blake.rivera@example-health.test",
    azureDevOpsUserEmail: "blake.rivera@example-health.test",
    azureDevOpsDescriptor: "aad.42c1d8e3-blake-rivera",
    gitAuthorEmail: "blake.rivera@example-health.test",
  },
  {
    developerId: "dev-casey-monroe",
    displayName: "Casey Monroe",
    team: "Claims Platform",
    cursorUserEmail: "casey.monroe@example-health.test",
    azureDevOpsUserEmail: "casey.monroe@example-health.test",
    azureDevOpsDescriptor: "aad.9e0fb227-casey-monroe",
    gitAuthorEmail: "casey.monroe@example-health.test",
  },
  {
    developerId: "dev-devon-hart",
    displayName: "Devon Hart",
    team: "Eligibility",
    cursorUserEmail: "devon.hart@example-health.test",
    azureDevOpsUserEmail: "devon.hart@example-health.test",
    azureDevOpsDescriptor: "aad.71fa2a90-devon-hart",
    gitAuthorEmail: "devon.hart@example-health.test",
  },
  {
    developerId: "dev-elliot-vega",
    displayName: "Elliot Vega",
    team: "Member Portal",
    cursorUserEmail: "elliot.vega@example-health.test",
    azureDevOpsUserEmail: "elliot.vega@example-health.test",
    azureDevOpsDescriptor: "aad.55b13e7a-elliot-vega",
    gitAuthorEmail: "elliot.vega@example-health.test",
  },
  {
    developerId: "dev-finley-brooks",
    displayName: "Finley Brooks",
    team: "Claims Platform",
    cursorUserEmail: "finley.brooks@example-health.test",
    azureDevOpsUserEmail: "finley.brooks@example-health.test",
    azureDevOpsDescriptor: "aad.0a1b2c3d-finley-brooks",
    gitAuthorEmail: "finley.brooks@example-health.test",
  },
  {
    developerId: "dev-jordan-vale",
    displayName: "Jordan Vale",
    team: "Developer Platform",
    cursorUserEmail: "jordan.vale@example-health.test",
    azureDevOpsUserEmail: "jordan.vale@example-health.test",
    azureDevOpsDescriptor: "aad.4f6a0b8e-jordan-vale",
    gitAuthorEmail: "jordan.vale@example-health.test",
  },
  {
    developerId: "dev-morgan-ellis",
    displayName: "Morgan Ellis",
    team: "Data Services",
    cursorUserEmail: "morgan.ellis@example-health.test",
    azureDevOpsUserEmail: "morgan.ellis@example-health.test",
    azureDevOpsDescriptor: "aad.b237d491-morgan-ellis",
    gitAuthorEmail: "morgan.ellis@example-health.test",
  },
  {
    developerId: "dev-riley-quinn",
    displayName: "Riley Quinn",
    team: "Eligibility",
    cursorUserEmail: "riley.quinn@example-health.test",
    azureDevOpsUserEmail: "riley.quinn@example-health.test",
    azureDevOpsDescriptor: "aad.6cd1ef72-riley-quinn",
    gitAuthorEmail: "riley.quinn@example-health.test",
  },
  {
    developerId: "dev-taylor-knox",
    displayName: "Taylor Knox",
    team: "Data Services",
    cursorUserEmail: "taylor.knox@example-health.test",
    azureDevOpsUserEmail: "taylor.knox@example-health.test",
    azureDevOpsDescriptor: "aad.f04ac28a-taylor-knox",
    gitAuthorEmail: "taylor.knox@example-health.test",
  },
  {
    developerId: "dev-cameron-lee",
    displayName: "Cameron Lee",
    team: "Developer Platform",
    cursorUserEmail: "cameron.lee@example-health.test",
    azureDevOpsUserEmail: "cameron.lee@example-health.test",
    azureDevOpsDescriptor: "aad.81d2b3c4-cameron-lee",
    gitAuthorEmail: "cameron.lee@example-health.test",
  },
  {
    developerId: "dev-parker-hayes",
    displayName: "Parker Hayes",
    team: "Payments",
    cursorUserEmail: "parker.hayes@example-health.test",
    azureDevOpsUserEmail: "parker.hayes@example-health.test",
    azureDevOpsDescriptor: "aad.93e8d4c1-parker-hayes",
    gitAuthorEmail: "parker.hayes@example-health.test",
  },
];
