/**
 * The commit control every manipulative shares: a big, obvious "I'm done" button
 * (a check icon AND words, never colour alone). Keeps each renderer's test id.
 */
export default function DoneButton({
  testId,
  onClick,
  disabled = false,
}: {
  testId: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex justify-center pt-4">
      <button
        type="button"
        data-testid={testId}
        onClick={onClick}
        disabled={disabled}
        className="flex min-h-16 min-w-48 items-center justify-center gap-3 rounded-2xl border-3 border-[#00456b] bg-[#0072B2] px-8 text-2xl font-black text-white shadow-[0_6px_0_#00456b] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_2px_0_#00456b] disabled:opacity-50"
      >
        <span aria-hidden="true">✓</span>
        Done
      </button>
    </div>
  );
}
