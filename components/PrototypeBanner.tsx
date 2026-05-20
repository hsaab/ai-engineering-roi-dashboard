/**
 * PrototypeBanner — persistent disclaimer surfaced at the top of every
 * page so an executive (or a customer reviewer) is never confused about
 * whether they are looking at production data.
 *
 * Wording is intentionally explicit:
 *   - This is not an official product screen.
 *   - This is not claiming Cursor has all this data out of the box.
 *   - Today, this app uses representative seed data.
 *   - In production, Cursor data would be joined with customer SDLC data.
 */
export function PrototypeBanner() {
  return (
    <div className="border-b border-amber-200 bg-amber-50/80 px-6 py-2.5 text-xs text-amber-900">
      <span className="font-semibold">Prototype</span>
      <span className="ml-2 text-amber-900/85">
        Representative seed data only. Not an official Cursor product screen. In production,
        Cursor metrics would be joined with customer DevOps data (Azure DevOps, CI/CD, security
        scanners, release tooling, work items).
      </span>
    </div>
  );
}
