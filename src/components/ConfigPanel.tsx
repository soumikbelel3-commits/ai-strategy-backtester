import { useMemo, useState } from "react";
import { Copy, Check, Braces } from "lucide-react";
import { useStore } from "../store/useStore";

export default function ConfigPanel() {
  const config = useStore((s) => s.config);
  const json = useMemo(() => {
    const { hypothesis, rationale, ...rest } = config;
    return JSON.stringify(rest, null, 2);
  }, [config]);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* noop */
    }
  };

  return (
    <div className="h-full flex flex-col bg-bg-0">
      <div className="h-9 shrink-0 flex items-center gap-2 px-3 border-b border-line-soft bg-bg-1">
        <Braces size={13} className="text-accent" />
        <span className="text-[11.5px] font-mono text-ink-dim">strategy.config.json</span>
        <button
          onClick={copy}
          className="ml-auto flex items-center gap-1.5 h-6 px-2 rounded-md text-[11px] text-ink-faint hover:text-ink hover:bg-bg-3 transition-colors"
        >
          {copied ? <Check size={12} className="text-pos" /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="flex-1 overflow-auto scroll-thin p-4">
        <pre className="font-mono text-[12.5px] leading-[1.7] text-ink whitespace-pre">{colorJson(json)}</pre>
      </div>
    </div>
  );
}

function colorJson(json: string): React.ReactNode {
  return json.split("\n").map((line, i) => {
    const m = line.match(/^(\s*)"([^"]+)":\s*(.*)$/);
    if (m) {
      const [, indent, key, val] = m;
      return (
        <div key={i}>
          {indent}
          <span className="syn-fn">"{key}"</span>
          <span className="text-ink-faint">: </span>
          {colorVal(val)}
        </div>
      );
    }
    return (
      <div key={i} className="text-ink-dim">
        {line}
      </div>
    );
  });
}

function colorVal(val: string): React.ReactNode {
  const trailing = val.endsWith(",") ? "," : "";
  const v = trailing ? val.slice(0, -1) : val;
  let el: React.ReactNode;
  if (/^".*"$/.test(v)) el = <span className="syn-str">{v}</span>;
  else if (/^-?\d/.test(v)) el = <span className="syn-num">{v}</span>;
  else if (v === "true" || v === "false") el = <span className="syn-kw">{v}</span>;
  else el = <span className="text-ink">{v}</span>;
  return (
    <>
      {el}
      <span className="text-ink-faint">{trailing}</span>
    </>
  );
}
