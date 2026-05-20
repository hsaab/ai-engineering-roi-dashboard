import { ExternalLink } from "lucide-react";

import { SourceBadge } from "@/components/SourceBadge";
import { Badge } from "@/components/ui/badge";
import type { ApiEndpointRef, DataSourceDefinition } from "@/lib/data/types";

interface DataSourceTableProps {
  rows: DataSourceDefinition[];
}

/**
 * Read-only table rendering of the metric-to-source map. Sortable columns
 * are intentionally not added — the canonical order in `sourceMap.ts` is
 * meaningful (Cursor-owned first, then DevOps, then derived).
 */
export function DataSourceTable({ rows }: DataSourceTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Metric</th>
            <th className="px-3 py-2 font-medium">Prototype field</th>
            <th className="px-3 py-2 font-medium">Current demo source</th>
            <th className="px-3 py-2 font-medium">Real-world source</th>
            <th className="px-3 py-2 font-medium">API endpoint</th>
            <th className="px-3 py-2 font-medium">Collection method</th>
            <th className="px-3 py-2 font-medium">Join keys</th>
            <th className="px-3 py-2 font-medium">Caveats</th>
            <th className="px-3 py-2 font-medium">Owner system</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={`${row.metric}-${row.prototypeField}`} className="align-top">
              <td className="px-3 py-3 font-medium text-foreground">{row.metric}</td>
              <td className="px-3 py-3 font-mono text-xs text-foreground/80">{row.prototypeField}</td>
              <td className="px-3 py-3 text-foreground/80">{row.currentDemoSource}</td>
              <td className="px-3 py-3 text-foreground/80">{row.realWorldSource}</td>
              <td className="px-3 py-3 text-foreground/80">
                <ApiEndpointList endpoints={row.apiEndpoints} />
              </td>
              <td className="px-3 py-3 text-foreground/80">{row.collectionMethod}</td>
              <td className="px-3 py-3 text-foreground/80">
                <div className="flex flex-wrap gap-1">
                  {row.joinKeys.map((key) => (
                    <span
                      key={key}
                      className="rounded-md border border-border bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-foreground/80"
                    >
                      {key}
                    </span>
                  ))}
                </div>
              </td>
              <td className="px-3 py-3 text-foreground/80">{row.caveats}</td>
              <td className="px-3 py-3">
                <SourceBadge source={row.ownerSystem} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Render the list of API endpoints associated with a metric. Each endpoint
 * shows its method + path, the docs link, the specific response field(s)
 * to read, and availability/derived flags so reviewers can immediately see
 * whether the value is a direct read or has to be computed.
 */
function ApiEndpointList({ endpoints }: { endpoints?: ApiEndpointRef[] }) {
  if (!endpoints || endpoints.length === 0) {
    return (
      <span className="text-[11px] italic text-muted-foreground">
        Customer SDLC — no single Cursor endpoint
      </span>
    );
  }

  return (
    <ul className="space-y-2">
      {endpoints.map((endpoint) => (
        <li key={`${endpoint.method}-${endpoint.path}`} className="space-y-1">
          <a
            href={endpoint.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-mono text-foreground transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-900"
          >
            <span className="font-semibold text-sky-700 group-hover:text-sky-900">
              {endpoint.method}
            </span>
            <span>{endpoint.path}</span>
            <ExternalLink className="h-3 w-3 opacity-60 group-hover:opacity-100" aria-hidden />
          </a>
          <div className="flex flex-wrap gap-1">
            {endpoint.responseFields.slice(0, 4).map((field) => (
              <span
                key={field}
                className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700"
                title={field}
              >
                {field}
              </span>
            ))}
            {endpoint.responseFields.length > 4 && (
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                +{endpoint.responseFields.length - 4} more
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {endpoint.availability && (
              <Badge variant="muted" className="text-[10px]">
                {endpoint.availability}
              </Badge>
            )}
            {endpoint.derived && (
              <Badge variant="warning" className="text-[10px]">
                Derived
              </Badge>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
