import { useState } from "react";
import { focusAndSelectOnMount } from "@/utils/focus-and-select-on-mount";
import { formatTimeMs, getNudgeAmount, parseTimeMs } from "@/utils/sync-helpers";

// -- Interfaces ---------------------------------------------------------------

interface TimeNudgeInputProps {
  value: number;
  currentTime: number;
  canDecrease: boolean;
  canIncrease: boolean;
  onNudge: (delta: number) => void;
  onSetTime: (newTime: number) => void;
}

// -- Components ---------------------------------------------------------------

const TimeNudgeInput: React.FC<TimeNudgeInputProps> = ({
  value,
  currentTime,
  canDecrease,
  canIncrease,
  onNudge,
  onSetTime,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditValue(formatTimeMs(value));
  };

  const handleCommit = () => {
    const parsed = parseTimeMs(editValue);
    if (parsed !== null) {
      onSetTime(parsed);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      handleCommit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsEditing(false);
    } else if (e.key === "Tab") {
      e.preventDefault();
      setEditValue(formatTimeMs(currentTime));
    }
  };

  const handleNudgeClick = (e: React.MouseEvent, delta: number) => {
    e.stopPropagation();
    onNudge(delta);
  };

  return (
    <span className="flex items-center font-mono text-[10.5px] font-normal leading-4 tabular-nums">
      <button
        type="button"
        onClick={(e) => canDecrease && handleNudgeClick(e, -getNudgeAmount())}
        aria-label="Nudge earlier"
        className={`relative min-w-5 rounded px-[3px] touch-manipulation transition-[background-color,scale] active:scale-90 active:bg-(--layer-2) max-[720px]:min-h-8 max-[720px]:min-w-7 ${
          canDecrease
            ? "text-(--muted) hover:text-composer-text hover:bg-(--layer-2) cursor-pointer"
            : "text-(--muted) opacity-30 cursor-not-allowed"
        }`}
      >
        -
      </button>
      {isEditing ? (
        <input
          ref={focusAndSelectOnMount}
          type="text"
          aria-label="Edit time"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleCommit}
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
          className="w-16 px-1 text-center border rounded select-text bg-(--well) border-(--lit-ring) text-composer-accent-text focus:outline-none"
        />
      ) : (
        <button
          type="button"
          onClick={handleStartEdit}
          className="px-0.5 text-composer-accent-text hover:underline cursor-text touch-manipulation"
        >
          {formatTimeMs(value)}
        </button>
      )}
      <button
        type="button"
        onClick={(e) => canIncrease && handleNudgeClick(e, getNudgeAmount())}
        aria-label="Nudge later"
        className={`relative min-w-5 rounded px-[3px] touch-manipulation transition-[background-color,scale] active:scale-90 active:bg-(--layer-2) max-[720px]:min-h-8 max-[720px]:min-w-7 ${
          canIncrease
            ? "text-(--muted) hover:text-composer-text hover:bg-(--layer-2) cursor-pointer"
            : "text-(--muted) opacity-30 cursor-not-allowed"
        }`}
      >
        +
      </button>
    </span>
  );
};

// -- Exports ------------------------------------------------------------------

export { TimeNudgeInput };
