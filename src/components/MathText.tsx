import { memo, useMemo } from "react";
import katex from "katex";

interface MathTextProps {
  text: string;
  className?: string;
}

interface Segment {
  kind: "text" | "math";
  content: string;
}

function splitMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  while (i < input.length) {
    const start = input.indexOf("$", i);
    if (start === -1) {
      if (i < input.length) {
        segments.push({ kind: "text", content: input.slice(i) });
      }
      break;
    }
    if (start > i) {
      segments.push({ kind: "text", content: input.slice(i, start) });
    }
    const end = input.indexOf("$", start + 1);
    if (end === -1) {
      segments.push({ kind: "text", content: input.slice(start) });
      break;
    }
    segments.push({ kind: "math", content: input.slice(start + 1, end) });
    i = end + 1;
  }
  return segments;
}

function renderKatexHtml(expr: string): string {
  const normalized = expr.replace(/−/g, "-");
  return katex.renderToString(normalized, {
    throwOnError: false,
    strict: false,
    displayMode: false,
  });
}

export const MathText = memo(function MathText({ text, className }: MathTextProps) {
  const rendered = useMemo(() => {
    const segments = splitMathSegments(text);
    return segments.map((seg, idx) => {
      if (seg.kind === "text") {
        return { key: idx, kind: "text" as const, value: seg.content };
      }
      return { key: idx, kind: "math" as const, value: renderKatexHtml(seg.content) };
    });
  }, [text]);

  return (
    <span className={className}>
      {rendered.map((item) =>
        item.kind === "text" ? (
          <span key={item.key}>{item.value}</span>
        ) : (
          <span
            key={item.key}
            className="inline-block align-baseline"
            dangerouslySetInnerHTML={{ __html: item.value }}
          />
        )
      )}
    </span>
  );
});
