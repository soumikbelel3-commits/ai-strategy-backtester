import { useMemo, useState } from "react";
import { Copy, Check, FileCode2 } from "lucide-react";
import { useStore } from "../store/useStore";
import { generateCode } from "../lib/codegen";

export default function CodePanel() {
  const config = useStore((s) => s.config);
  const code = useMemo(() => generateCode(config), [config]);
  const [copied, setCopied] = useState(false);
  const lines = code.split("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="h-full flex flex-col bg-bg-0">
      <div className="h-9 shrink-0 flex items-center gap-2 px-3 border-b border-line-soft bg-bg-1">
        <FileCode2 size={13} className="text-accent" />
        <span className="text-[11.5px] font-mono text-ink-dim">
          {classToFile(config.name)}.py
        </span>
        <button
          onClick={copy}
          className="ml-auto flex items-center gap-1.5 h-6 px-2 rounded-md text-[11px] text-ink-faint hover:text-ink hover:bg-bg-3 transition-colors"
        >
          {copied ? <Check size={12} className="text-pos" /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="flex-1 overflow-auto scroll-thin code-scroll">
        <table className="w-full border-collapse font-mono text-[12.5px] leading-[1.65]">
          <tbody>
            {lines.map((line, i) => (
              <tr key={i} className="hover:bg-white/[0.02]">
                <td className="select-none text-right pr-3 pl-3 text-ink-faint/60 w-12 align-top tnum">
                  {i + 1}
                </td>
                <td className="pr-4 whitespace-pre align-top">{highlight(line)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function classToFile(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

// Lightweight Python-ish syntax highlighter (token-based, display only).
const KEYWORDS = new Set([
  "from", "import", "class", "def", "return", "if", "self", "dict", "None", "and", "or", "not",
]);

function highlight(line: string): React.ReactNode {
  if (line.trimStart().startsWith("#")) {
    return <span className="text-ink-faint italic">{line}</span>;
  }
  const tokens = line.split(/(\s+|[(),.:=#"]|\b)/g).filter((t) => t !== "");
  return tokens.map((tok, i) => {
    if (KEYWORDS.has(tok)) return <span key={i} className="syn-kw">{tok}</span>;
    if (/^"[^"]*"$/.test(tok) || tok === '"') return <span key={i} className="syn-str">{tok}</span>;
    if (/^\d+(\.\d+)?$/.test(tok)) return <span key={i} className="syn-num">{tok}</span>;
    if (/^(ta|Strategy|indicators|edgebuild)$/.test(tok)) return <span key={i} className="syn-type">{tok}</span>;
    if (/^(signal|risk|cross_above|cross_below|crossed|ema|sma|rsi|macd|bollinger|highest|lowest|hold|supertrend|stochastic|keltner|adx)$/.test(tok))
      return <span key={i} className="syn-fn">{tok}</span>;
    return <span key={i} className="text-ink">{tok}</span>;
  });
}
