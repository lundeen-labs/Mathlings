/**
 * The commit control every manipulative shares: a big, obvious "I'm done" button
 * (a check icon AND words, never colour alone), golden with ink text in the
 * jungle palette. Keeps each renderer's test id.
 */
export default function DoneButton({
  testId,
  onClick,
  disabled = false,
  compact = false,
}: {
  testId: string;
  onClick: () => void;
  disabled?: boolean;
  /** Beside a number pad on a short screen: no room above it, and only as wide as two keys and their gap. */
  compact?: boolean;
}) {
  const size = compact ? "min-h-14 w-full gap-2 px-3 text-xl" : "min-h-16 min-w-48 gap-3 px-8 text-2xl";
  return (
    <div className={compact ? "flex justify-center" : "flex justify-center pt-4 short:pt-2"}>
      <button
        type="button"
        data-testid={testId}
        onClick={onClick}
        disabled={disabled}
        className={`flex ${size} cursor-pointer items-center justify-center rounded-[22px] border-[3px] border-jg-ink bg-jg-golden font-black text-jg-ink shadow-[0_6px_0_var(--color-jg-ink)] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_var(--color-jg-ink)] disabled:cursor-default disabled:opacity-60`}
      >
        <span aria-hidden="true">✓</span>
        Done
      </button>
    </div>
  );
}
