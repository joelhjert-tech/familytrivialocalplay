const optionColors = ['bg-rose-500', 'bg-blue-500', 'bg-amber-400 text-slate-950', 'bg-emerald-500'];
const letters = ['A', 'B', 'C', 'D'];

export function AnswerGrid({
  options,
  disabled,
  selectedIndex,
  correctIndex,
  onAnswer,
}: {
  options: string[];
  disabled?: boolean;
  selectedIndex?: number | null;
  correctIndex?: number | null;
  onAnswer?: (index: number) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((option, index) => {
        const isCorrect = correctIndex != null && index === correctIndex;
        const isWrongPick = correctIndex != null && selectedIndex === index && index !== correctIndex;
        const isLocked = disabled && correctIndex == null && selectedIndex != null && selectedIndex !== index;
        const status = isCorrect ? ' — correct answer' : isWrongPick ? ' — your answer, incorrect' : selectedIndex === index ? ' — selected' : '';

        let color = optionColors[index] ?? 'bg-violet-500';
        if (correctIndex != null) {
          color = isCorrect ? 'bg-emerald-500' : 'bg-red-600';
        } else if (isLocked) {
          color = 'bg-slate-600 text-white/70';
        }

        const isPending = correctIndex == null && selectedIndex === index;
        const isDimmed = correctIndex == null && selectedIndex != null && selectedIndex !== index;

        return (
          <button
            key={`${option}-${index}`}
            type="button"
            className={`answer-button min-h-14 rounded-2xl p-3 text-left text-sm font-bold text-white transition-all duration-150 ${color} ${
              isPending ? 'scale-[1.04] ring-4 ring-white shadow-[0_0_0_6px_rgba(255,255,255,0.25)]' : ''
            } ${isDimmed ? 'opacity-50' : ''}`}
            disabled={disabled}
            aria-pressed={selectedIndex === index}
            aria-label={`Option ${letters[index]}: ${option}${status}`}
            onClick={() => onAnswer?.(index)}
          >
            <span className={`mr-2 inline-grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black text-slate-950 transition-colors ${isPending ? 'bg-white' : 'bg-white/80'}`} aria-hidden="true">
              {letters[index]}
            </span>
            {option}
          </button>
        );
      })}
    </div>
  );
}
