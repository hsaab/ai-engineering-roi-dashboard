/**
 * Footer — persistent disclaimer about data lineage. Mirrors the language
 * the README uses so the same message appears regardless of where the
 * executive enters the dashboard.
 */
export function Footer() {
  return (
    <footer className="border-t border-border bg-slate-50/60 px-6 py-4 text-xs text-muted-foreground">
      Prototype dashboard using representative data. Cursor metrics would come from Cursor APIs.
      PR, CI/CD, security, deployment, and work-item outcomes would come from customer SDLC
      systems such as Azure DevOps, Azure Pipelines, security scanners, and release tooling.
    </footer>
  );
}
