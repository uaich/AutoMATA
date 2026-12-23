"use client";

interface QuickInsertBarProps {
  onInsert: (snippet: string) => void;
  disabled?: boolean;
}

const SNIPPETS = [
  { label: "⟨ , ⟩", title: "Insert vector brackets", snippet: String.raw`\langle #0, #?, #? \rangle` },
  { label: "a/b", title: "Insert fraction", snippet: String.raw`\frac{#0}{#?}` },
  { label: "√", title: "Insert square root", snippet: String.raw`\sqrt{#0}` },
  { label: "xⁿ", title: "Insert exponent", snippet: String.raw`^{#0}` },
  { label: "π", title: "Insert pi", snippet: String.raw`\pi` },
  { label: "eˣ", title: "Insert exponential", snippet: String.raw`e^{#0}` },
] as const;

export function QuickInsertBar({ onInsert, disabled = false }: QuickInsertBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Math symbol helpers">
      <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-[#8E96AB]">
        Insert
      </span>
      {SNIPPETS.map((item) => (
        <button
          key={item.label}
          type="button"
          title={item.title}
          aria-label={item.title}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onInsert(item.snippet)}
          className="rounded-md border border-[#232736] bg-[#161923] px-2.5 py-1 font-mono text-xs text-[#F3F4F6] transition-colors hover:border-[#C8A85A]/60 hover:text-[#DFC278] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
