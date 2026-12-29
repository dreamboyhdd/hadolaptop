"use client";

import React, { useState } from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { ChevronDown, Eye, EyeOff } from "lucide-react";

interface BaseFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  size?: "small" | "middle" | "large";
  prefix?: React.ReactNode;
  autoComplete?: string;
}

const SIZE_CLASSES: Record<"small" | "middle" | "large", string> = {
  small: "h-8 text-xs px-2.5",
  middle: "h-10 text-sm px-3",
  large: "h-11 text-sm px-3.5",
};

function getInputBoxClass(hasError: boolean, disabled?: boolean) {
  return `w-full flex items-center gap-2 rounded-[10px] border bg-[var(--input-bg)] text-[var(--text)] transition-colors focus-within:ring-2 ${
    hasError
      ? "border-[var(--red)] focus-within:border-[var(--red)] focus-within:ring-rose-500/20"
      : "border-[var(--border)] hover:border-[var(--cyan-border)] focus-within:border-[var(--cyan)] focus-within:ring-cyan-400/20"
  } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`;
}

export function RhfInput<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
  className,
  disabled,
  type = "text",
  size = "middle",
  prefix,
  autoComplete,
}: BaseFieldProps<T> & { type?: string }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={className}>
          {label && (
            <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
              {label} {required && <span className="text-[var(--amber)]">*</span>}
            </label>
          )}
          <div className={`${getInputBoxClass(Boolean(fieldState.error), disabled)} ${SIZE_CLASSES[size]}`}>
            {prefix && <span className="shrink-0 text-[var(--muted)]">{prefix}</span>}
            <input
              {...field}
              value={field.value ?? ""}
              type={type}
              disabled={disabled}
              placeholder={placeholder}
              autoComplete={autoComplete}
              className="w-full min-w-0 bg-transparent text-inherit outline-none placeholder:text-[var(--muted)]/80"
            />
          </div>
          {fieldState.error?.message && (
            <p className="mt-1 text-[11px] text-[var(--red)]">
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}

export function RhfPassword<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
  className,
  disabled,
  size = "middle",
  prefix,
  autoComplete,
}: BaseFieldProps<T>) {
  const [visible, setVisible] = useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={className}>
          {label && (
            <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
              {label} {required && <span className="text-[var(--amber)]">*</span>}
            </label>
          )}
          <div className={`${getInputBoxClass(Boolean(fieldState.error), disabled)} ${SIZE_CLASSES[size]}`}>
            {prefix && <span className="shrink-0 text-[var(--muted)]">{prefix}</span>}
            <input
              {...field}
              value={field.value ?? ""}
              type={visible ? "text" : "password"}
              disabled={disabled}
              placeholder={placeholder}
              autoComplete={autoComplete}
              className="w-full min-w-0 bg-transparent text-inherit outline-none placeholder:text-[var(--muted)]/80"
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="shrink-0 text-[var(--muted)] hover:text-[var(--text)] transition-colors"
            >
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldState.error?.message && (
            <p className="mt-1 text-[11px] text-[var(--red)]">
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}

export function RhfTextArea<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
  className,
  disabled,
  rows = 3,
}: BaseFieldProps<T> & { rows?: number }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={className}>
          {label && (
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              {label} {required && <span className="text-[var(--amber)]">*</span>}
            </label>
          )}
          <textarea
            {...field}
            value={field.value ?? ""}
            rows={rows}
            disabled={disabled}
            placeholder={placeholder}
            className={`${getInputBoxClass(Boolean(fieldState.error), disabled)} px-3 py-2 text-sm outline-none placeholder:text-[var(--muted)]/80`}
          />
          {fieldState.error?.message && (
            <p className="mt-1 text-[11px] text-[var(--red)]">
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}

export function RhfNumber<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
  className,
  disabled,
  min = 0,
  step = 1,
  formatter,
  parser,
  currency = false,
}: BaseFieldProps<T> & {
  min?: number;
  step?: number;
  formatter?: (val: number | string | undefined) => string;
  parser?: (val: string | undefined) => number | string;
  currency?: boolean;
}) {
  const numberFormatter =
    formatter ??
    (currency
      ? (val: number | string | undefined) =>
          val === undefined || val === null || val === ""
            ? ""
            : `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
      : undefined);
  const numberParser =
    parser ??
    (currency
      ? (val: string | undefined) =>
          Number((val || "").replace(/\./g, "").replace(/\D/g, "")) || ""
      : undefined);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const displayValue =
          field.value === "" || field.value === undefined || field.value === null
            ? ""
            : numberFormatter
            ? numberFormatter(field.value)
            : String(field.value);

        return (
          <div className={className}>
            {label && (
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                {label} {required && <span className="text-[var(--amber)]">*</span>}
              </label>
            )}
            <div className={`${getInputBoxClass(Boolean(fieldState.error), disabled)} h-10 px-3 text-sm`}>
              <input
                type={numberFormatter ? "text" : "number"}
                inputMode="numeric"
                min={min}
                step={step}
                disabled={disabled}
                placeholder={placeholder}
                value={displayValue}
                onBlur={field.onBlur}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === "") {
                    field.onChange(null);
                    return;
                  }
                  if (numberParser) {
                    const parsed = numberParser(raw);
                    field.onChange(parsed === "" ? null : Number(parsed));
                  } else {
                    const num = Number(raw);
                    field.onChange(Number.isFinite(num) ? num : null);
                  }
                }}
                className="w-full min-w-0 bg-transparent text-inherit outline-none placeholder:text-[var(--muted)]/80"
              />
            </div>
            {fieldState.error?.message && (
              <p className="mt-1 text-[11px] text-[var(--red)]">
                {fieldState.error.message}
              </p>
            )}
          </div>
        );
      }}
    />
  );
}

export function RhfSelect<T extends FieldValues>({
  control,
  name,
  label,
  required,
  options,
  placeholder,
  className,
  disabled,
}: BaseFieldProps<T> & {
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={className}>
          {label && (
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              {label} {required && <span className="text-[var(--amber)]">*</span>}
            </label>
          )}
          <div className={`relative ${getInputBoxClass(Boolean(fieldState.error), disabled)} h-10 px-3 text-sm`}>
            <select
              value={field.value ?? ""}
              onChange={(e) => field.onChange(e.target.value)}
              onBlur={field.onBlur}
              disabled={disabled}
              className="w-full appearance-none bg-transparent pr-6 text-inherit outline-none cursor-pointer"
            >
              {placeholder && (
                <option value="" className="bg-[var(--bg)] text-[var(--muted)]">
                  {placeholder}
                </option>
              )}
              {options.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  className="bg-[var(--bg)] text-[var(--text)]"
                >
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          </div>
          {fieldState.error?.message && (
            <p className="mt-1 text-[11px] text-[var(--red)]">
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}
