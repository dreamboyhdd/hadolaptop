"use client";

import React from "react";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { DatePicker } from "antd";
import viVN from "antd/es/date-picker/locale/vi_VN";

dayjs.locale("vi");

interface AppointmentDatePickerProps {
  value: string;
  onChange: (nextDate: string) => void;
  id?: string;
  placeholder?: string;
  size?: "middle" | "large";
  className?: string;
}

export function getTodayLocalDateStr(): string {
  return dayjs().format("YYYY-MM-DD");
}

export function formatAppointmentDateVi(dateStr: string): string {
  const parsed = dayjs(dateStr, "YYYY-MM-DD", true);
  return parsed.isValid() ? parsed.format("DD/MM/YYYY") : dateStr;
}

export function AppointmentDatePicker({
  value,
  onChange,
  id,
  placeholder = "Chọn ngày hẹn",
  size = "large",
  className = "!w-full !rounded-xl",
}: AppointmentDatePickerProps) {
  const today = dayjs();
  const nextWeekend =
    today.day() === 6 || today.day() === 0 ? today : today.day(6);

  return (
    <DatePicker
      id={id}
      locale={viVN}
      size={size}
      format="DD/MM/YYYY"
      allowClear={false}
      inputReadOnly
      placeholder={placeholder}
      value={value ? dayjs(value, "YYYY-MM-DD") : null}
      onChange={(date) => onChange(date ? date.format("YYYY-MM-DD") : "")}
      disabledDate={(current) =>
        Boolean(current && current < dayjs().startOf("day"))
      }
      presets={[
        { label: "Hôm nay", value: today },
        { label: "Ngày mai", value: today.add(1, "day") },
        { label: "Cuối tuần", value: nextWeekend },
      ]}
      className={className}
    />
  );
}
