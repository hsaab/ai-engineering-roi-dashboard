import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * MarkdownContent — narrow, executive-friendly markdown renderer.
 *
 * The chat backend can return GFM-flavoured markdown (lists, links, tables,
 * inline code). We intentionally restrict the rendered set to nodes that fit
 * inside a chat bubble — no images, no raw HTML, no headings larger than a
 * paragraph emphasis. This keeps the chat visually consistent regardless of
 * whether it appears in the side panel or the full-page experience.
 */
export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="prose-chat">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>
          ),
          li: ({ children }) => <li>{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="text-sky-700 underline-offset-2 hover:underline"
            >
              {children}
            </a>
          ),
          code: ({ children, className }) => {
            // react-markdown sets `className` only for fenced code blocks;
            // inline code arrives without one.
            const isInline = !className;
            return isInline ? (
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[12px] text-foreground">
                {children}
              </code>
            ) : (
              <code className={className}>{children}</code>
            );
          },
          pre: ({ children }) => (
            <pre className="mb-2 overflow-x-auto rounded-md border border-border bg-slate-50 p-2 text-[12px] last:mb-0">
              {children}
            </pre>
          ),
          // Demote markdown headings to bold paragraphs so they don't blow
          // out the visual hierarchy of the surrounding chat surface.
          h1: ({ children }) => (
            <p className="mb-2 mt-1 font-semibold text-foreground">{children}</p>
          ),
          h2: ({ children }) => (
            <p className="mb-2 mt-1 font-semibold text-foreground">{children}</p>
          ),
          h3: ({ children }) => (
            <p className="mb-1 mt-1 font-semibold text-foreground">{children}</p>
          ),
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted-foreground">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border border-border px-2 py-1 font-medium">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border border-border px-2 py-1">{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
