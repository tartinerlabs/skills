// An answer's text, with what's between backticks set as text to type.
export function Answer({ text }: { text: string }) {
  return text.split("`").map((part, index) =>
    index % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts never reorder.
      <code key={index} className="font-mono text-[0.875em] text-foreground">
        {part}
      </code>
    ) : (
      part
    ),
  );
}
