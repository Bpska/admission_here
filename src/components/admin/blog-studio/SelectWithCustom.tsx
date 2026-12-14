"use client";

import { useState } from "react";

export interface SelectOptionItem {
  value: string;
  label: string;
}

const CUSTOM_SENTINEL = "__CUSTOM_OPTION__";

interface SelectWithCustomProps {
  /** Current value (or selected preset value when customValue is tracked separately). */
  value: string;
  options: readonly SelectOptionItem[];
  onChange: (nextValue: string) => void;
  /** Optional separate backing value for custom text (used when preset column is a strict DB enum). */
  customValue?: string;
  onCustomChange?: (nextCustom: string) => void;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  customOptionLabel?: string;
  customPlaceholder?: string;
  ariaLabel?: string;
  maxLength?: number;
}

export function SelectWithCustom({
  value,
  options,
  onChange,
  customValue,
  onCustomChange,
  disabled,
  className = "w-full rounded-lg border bg-background px-2.5 py-2",
  inputClassName = "mt-1.5 w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs",
  customOptionLabel = "+ Write custom...",
  customPlaceholder = "Write your custom option...",
  ariaLabel,
  maxLength,
}: SelectWithCustomProps) {
  const separateCustom = onCustomChange !== undefined;
  const hasSeparateCustomText = Boolean(customValue && customValue.trim() !== "");
  const isPreset = options.some((opt) => opt.value === value);

  const [customMode, setCustomMode] = useState<boolean>(() =>
    separateCustom ? hasSeparateCustomText : Boolean(value && !isPreset),
  );

  const showCustomInput = separateCustom
    ? customMode || hasSeparateCustomText
    : !isPreset && (customMode || Boolean(value));

  const selectValue = showCustomInput ? CUSTOM_SENTINEL : value;
  const activeCustomText = separateCustom ? (customValue ?? "") : isPreset ? "" : value;

  return (
    <div className="min-w-0">
      <select
        aria-label={ariaLabel}
        disabled={disabled}
        value={selectValue}
        onChange={(e) => {
          const picked = e.target.value;
          if (picked === CUSTOM_SENTINEL) {
            setCustomMode(true);
            if (separateCustom) {
              onCustomChange?.(customValue ?? "");
            } else if (isPreset) {
              onChange("");
            }
            return;
          }
          setCustomMode(false);
          if (separateCustom) {
            onCustomChange?.("");
          }
          onChange(picked);
        }}
        className={className}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        <option value={CUSTOM_SENTINEL}>{customOptionLabel}</option>
      </select>

      {showCustomInput && (
        <input
          type="text"
          disabled={disabled}
          value={activeCustomText}
          maxLength={maxLength}
          onChange={(e) => {
            if (separateCustom) {
              onCustomChange?.(e.target.value);
            } else {
              onChange(e.target.value);
            }
          }}
          placeholder={customPlaceholder}
          className={inputClassName}
        />
      )}
    </div>
  );
}
