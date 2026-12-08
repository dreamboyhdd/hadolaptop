"use client";

import React from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Input, InputNumber, Select } from "antd";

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

export function RhfInput<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
  className,
  disabled,
  type = "text",
  size,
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
          <Input
            {...field}
            value={field.value ?? ""}
            type={type}
            disabled={disabled}
            placeholder={placeholder}
            size={size}
            prefix={prefix}
            autoComplete={autoComplete}
            status={fieldState.error ? "error" : ""}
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

export function RhfPassword<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
  className,
  disabled,
  size,
  prefix,
  autoComplete,
}: BaseFieldProps<T>) {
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
          <Input.Password
            {...field}
            value={field.value ?? ""}
            disabled={disabled}
            placeholder={placeholder}
            size={size}
            prefix={prefix}
            autoComplete={autoComplete}
            status={fieldState.error ? "error" : ""}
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

export function RhfTextArea<T extends FieldValues>({
  control,
  name,
  label,
  required,
  placeholder,
  className,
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
          <Input.TextArea
            {...field}
            value={field.value ?? ""}
            rows={rows}
            placeholder={placeholder}
            status={fieldState.error ? "error" : ""}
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
      render={({ field, fieldState }) => (
        <div className={className}>
          {label && (
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              {label} {required && <span className="text-[var(--amber)]">*</span>}
            </label>
          )}
          <InputNumber
            value={field.value === "" || field.value === undefined ? null : Number(field.value)}
            onChange={(val) => field.onChange(val)}
            onBlur={field.onBlur}
            min={min}
            step={step}
            placeholder={placeholder}
            status={fieldState.error ? "error" : ""}
            className="!w-full"
            formatter={numberFormatter}
            parser={numberParser}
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

export function RhfSelect<T extends FieldValues>({
  control,
  name,
  label,
  required,
  options,
  placeholder,
  className,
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
          <Select
            value={field.value}
            onChange={(val) => field.onChange(val)}
            onBlur={field.onBlur}
            options={options}
            placeholder={placeholder}
            status={fieldState.error ? "error" : ""}
            className="!w-full"
            getPopupContainer={(trigger) => trigger.parentElement || document.body}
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
