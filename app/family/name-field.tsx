import { useTypedEarly } from "../typed-early";

/** One name box, the same everywhere in the hub. */
export default function NameField({ id, label, hint, value, onChange }: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void }) {
  const box = useTypedEarly<HTMLInputElement>(onChange);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-xl font-bold">{label}</label>
      {hint && <p id={`${id}-hint`} className="-mt-1">{hint}</p>}
      <input
        ref={box}
        id={id}
        type="text"
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        maxLength={60}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-14 w-full rounded-2xl border-2 border-indigo-400 bg-indigo-50/60 px-4 text-xl outline-none focus:border-indigo-700 focus:bg-white focus:ring-4 focus:ring-indigo-200"
      />
    </div>
  );
}
