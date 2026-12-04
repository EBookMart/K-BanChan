import React from "react";
import { Link } from "@/i18n/routing";
import { toInternalPath } from "@/lib/locale-url";

interface CookingMarkdownProps {
  text: string;
}

function renderInline(line: string): React.ReactNode {
  const parts = line.split(/(\*\*.*?\*\*|`.*?`|\[.*?\]\(.*?\))/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-800/80 text-emerald-300 font-mono text-xs"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
      const m = part.match(/^\[(.*?)\]\((.*?)\)$/);
      if (m) {
        const [, label, href] = m;
        if (href.startsWith("http://") || href.startsWith("https://")) {
          return (
            <a
              key={idx}
              href={href}
              target="_blank"
              rel="noopener"
              className="text-emerald-400 hover:underline font-semibold underline-offset-4"
            >
              {label}
            </a>
          );
        }
        return (
          <Link
            key={idx}
            href={toInternalPath(href)}
            className="text-emerald-400 hover:underline font-semibold underline-offset-4"
          >
            {label}
          </Link>
        );
      }
    }
    return part;
  });
}

type Block =
  | { type: "table"; rows: string[] }
  | { type: "heading"; level: 2 | 3 | 4; text: string }
  | { type: "quote"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "checklist"; items: string[] }
  | { type: "paragraph"; text: string };

export default function CookingMarkdown({ text }: CookingMarkdownProps) {
  if (!text) return null;

  const rawLines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];

  let i = 0;
  while (i < rawLines.length) {
    const trimmed = rawLines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      const rows: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith("|")) {
        rows.push(rawLines[i].trim());
        i++;
      }
      blocks.push({ type: "table", rows });
      continue;
    }

    if (trimmed.startsWith("#### ")) {
      blocks.push({ type: "heading", level: 4, text: trimmed.slice(5).trim() });
      i++;
      continue;
    }
    if (trimmed.startsWith("### ")) {
      blocks.push({ type: "heading", level: 3, text: trimmed.slice(4).trim() });
      i++;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      blocks.push({ type: "heading", level: 2, text: trimmed.slice(3).trim() });
      i++;
      continue;
    }

    if (trimmed.startsWith("> ")) {
      const qLines: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith("> ")) {
        qLines.push(rawLines[i].trim().slice(2).trim());
        i++;
      }
      blocks.push({ type: "quote", lines: qLines });
      continue;
    }

    if (/^- \[[ xX]\] /.test(trimmed)) {
      const items: string[] = [];
      while (i < rawLines.length && /^- \[[ xX]\] /.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^- \[[ xX]\] /, ""));
        i++;
      }
      blocks.push({ type: "checklist", items });
      continue;
    }

    if (/^[-•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < rawLines.length && /^[-•]\s+/.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^[-•]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < rawLines.length && /^\d+\.\s+/.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    blocks.push({ type: "paragraph", text: trimmed });
    i++;
  }

  return (
    <div className="space-y-4 text-sm md:text-base text-slate-300 leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === "table") {
          const [headerLine, maybeSep, ...restRows] = block.rows;
          const headers = headerLine
            .split("|")
            .slice(1, -1)
            .map((s) => s.trim());
          const isSep =
            maybeSep && maybeSep.replace(/[\s|:-]/g, "") === "";
          const bodyRows = isSep
            ? restRows
            : maybeSep
              ? [maybeSep, ...restRows]
              : restRows;

          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/40"
            >
              <table className="w-full text-sm text-left text-slate-300 border-collapse">
                <thead className="text-xs text-slate-200 bg-slate-900/90 border-b border-slate-800">
                  <tr>
                    {headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-4 py-3 font-bold whitespace-nowrap"
                      >
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {bodyRows.map((row, rIdx) => {
                    const cells = row
                      .split("|")
                      .slice(1, -1)
                      .map((s) => s.trim());
                    return (
                      <tr
                        key={rIdx}
                        className="hover:bg-slate-800/30 transition-colors"
                      >
                        {cells.map((cell, cIdx) => (
                          <td key={cIdx} className="px-4 py-3 align-top">
                            {renderInline(cell)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === "heading") {
          if (block.level === 2) {
            return (
              <h2
                key={idx}
                className="text-xl font-bold text-white pt-4 pb-2 border-b border-slate-800"
              >
                {renderInline(block.text)}
              </h2>
            );
          }
          if (block.level === 3) {
            return (
              <h3 key={idx} className="text-lg font-bold text-amber-300 pt-2">
                {renderInline(block.text)}
              </h3>
            );
          }
          return (
            <h4 key={idx} className="text-base font-bold text-slate-100 pt-1">
              {renderInline(block.text)}
            </h4>
          );
        }

        if (block.type === "quote") {
          return (
            <blockquote
              key={idx}
              className="rounded-xl border-l-4 border-amber-500/60 bg-slate-900/60 px-4 py-3 text-sm text-slate-300 space-y-1"
            >
              {block.lines.map((line, qIdx) => (
                <p key={qIdx}>{renderInline(line)}</p>
              ))}
            </blockquote>
          );
        }

        if (block.type === "checklist") {
          return (
            <ul key={idx} className="space-y-2">
              {block.items.map((item, cIdx) => (
                <li
                  key={cIdx}
                  className="flex items-start gap-2.5 text-sm text-slate-300"
                >
                  <span className="mt-1 inline-block w-4 h-4 rounded border border-amber-500/50 bg-slate-950 shrink-0" />
                  <span>{renderInline(item)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === "ul") {
          return (
            <ul key={idx} className="space-y-2 list-disc pl-5 text-slate-300">
              {block.items.map((item, uIdx) => (
                <li key={uIdx}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === "ol") {
          return (
            <ol key={idx} className="space-y-2 list-decimal pl-5 text-slate-300">
              {block.items.map((item, oIdx) => (
                <li key={oIdx}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }

        return <p key={idx}>{renderInline(block.text)}</p>;
      })}
    </div>
  );
}
