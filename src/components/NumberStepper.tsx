import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface NumberStepperProps {
  id?: string;
  /** Accessible name, e.g. "Level" — used for the input and both buttons. */
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

const INTEGER = /^-?\d+$/;

/**
 * A − [ n ] + control. The buttons cover the common case (one-step changes on a
 * phone without opening the keyboard); the field still accepts typed values.
 */
export const NumberStepper: React.FC<NumberStepperProps> = ({
  id,
  label,
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
}) => {
  const clamp = (n: number): number => Math.min(max, Math.max(min, n));
  const [text, setText] = useState<string>(String(value));
  const [isFocused, setIsFocused] = useState<boolean>(false);

  // Follow outside changes (buttons, other fields) unless the user is mid-typing.
  useEffect(() => {
    if (!isFocused) setText(String(value));
  }, [value, isFocused]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const next = e.target.value;
    setText(next);
    if (INTEGER.test(next.trim())) onChange(clamp(parseInt(next, 10)));
  };

  const buttonClass =
    'inline-flex items-center justify-center w-9 h-10 shrink-0 bg-gray-300 text-gray-700 dark:bg-gray-600 dark:text-white disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="inline-flex items-stretch">
      <button
        type="button"
        className={`${buttonClass} rounded-l`}
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus size={16} />
      </button>
      <input
        id={id}
        type="text"
        inputMode={min >= 0 ? 'numeric' : 'text'}
        aria-label={id ? undefined : label}
        value={text}
        onChange={handleTextChange}
        onFocus={(e) => {
          setIsFocused(true);
          e.target.select();
        }}
        onBlur={() => setIsFocused(false)}
        className="w-12 h-10 text-center dark:bg-gray-800 border-y border-gray-300 dark:border-gray-600"
      />
      <button
        type="button"
        className={`${buttonClass} rounded-r`}
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        <Plus size={16} />
      </button>
    </div>
  );
};
