"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Lock, Mail, Phone, User, UserPlus } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { RhfInput, RhfPassword } from "@/components/FormFields";
import CustomerAuthShell from "@/components/CustomerAuthShell";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(100),
    email: z.string().trim().email("Email chưa đúng định dạng"),
    phone: z.string().trim(),
    password: z.string().min(6, "Mật khẩu ít nhất 6 ký tự"),
    confirmPassword: z.string().min(6, "Vui lòng nhập lại mật khẩu"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function CustomerRegisterPage() {
  const router = useRouter();
  const { refreshUser } = useStore();
  const [error, setError] = useState("");

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone,
          password: values.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Đăng ký thất bại.";
        setError(msg);
        toast.error(msg);
        return;
      }
      await refreshUser();
      toast.success("Tạo tài khoản thành công!");
      router.push("/tai-khoan");
      router.refresh();
    } catch {
      const msg = "Lỗi kết nối máy chủ.";
      setError(msg);
      toast.error(msg);
    }
  });

  return (
    <CustomerAuthShell
      mode="register"
      title="Tạo tài khoản mới"
      subtitle="Lưu sẵn thông tin nhận hàng và theo dõi lịch sử mua Laptop."
      error={error}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <RhfInput
            control={form.control}
            name="name"
            label="Họ và tên"
            required
            size="large"
            autoComplete="name"
            prefix={<User className="h-4 w-4 text-[var(--muted)] mr-1" />}
            placeholder="Nguyễn Văn A"
          />

          <RhfInput
            control={form.control}
            name="phone"
            label="Số điện thoại"
            size="large"
            autoComplete="tel"
            prefix={<Phone className="h-4 w-4 text-[var(--muted)] mr-1" />}
            placeholder="09xx xxx xxx"
          />
        </div>

        <RhfInput
          control={form.control}
          name="email"
          label="Email"
          required
          type="email"
          size="large"
          autoComplete="email"
          prefix={<Mail className="h-4 w-4 text-[var(--muted)] mr-1" />}
          placeholder="email@gmail.com"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <RhfPassword
            control={form.control}
            name="password"
            label="Mật khẩu"
            required
            size="large"
            autoComplete="new-password"
            prefix={<Lock className="h-4 w-4 text-[var(--muted)] mr-1" />}
            placeholder="Ít nhất 6 ký tự"
          />

          <RhfPassword
            control={form.control}
            name="confirmPassword"
            label="Xác nhận mật khẩu"
            required
            size="large"
            autoComplete="new-password"
            prefix={<Lock className="h-4 w-4 text-[var(--muted)] mr-1" />}
            placeholder="Nhập lại mật khẩu"
          />
        </div>

        <button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--amber)] px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-[var(--amber)]/20 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60"
        >
          {form.formState.isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {form.formState.isSubmitting
            ? "Đang tạo tài khoản..."
            : "Hoàn tất đăng ký"}
        </button>

        <p className="text-center text-xs text-[var(--muted)] pt-1">
          Đã có tài khoản?{" "}
          <Link
            href="/tai-khoan/dang-nhap"
            className="text-[var(--cyan)] font-semibold hover:underline"
          >
            Đăng nhập ngay
          </Link>
        </p>
      </form>
    </CustomerAuthShell>
  );
}
