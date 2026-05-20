import { sourceMap } from "@/lib/sourceMap";
import type { DataSourceDefinition } from "@/lib/data/types";

/**
 * The mock provider's data source definitions are intentionally just a
 * re-export of the central `sourceMap` so the Data Sources page and the
 * provider stay in sync. Real providers would augment this list with
 * provider-specific notes (status, retention, scopes, etc.).
 */
export const mockDataSources: DataSourceDefinition[] = sourceMap;
