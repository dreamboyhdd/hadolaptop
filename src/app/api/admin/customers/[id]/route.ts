import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const updateCustomerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Họ tên tối thiểu 2 ký tự")
    .max(100, "Họ tên tối đa 100 ký tự"),
  email: z.string().trim().email("Email không hợp lệ").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9]{8,10}$/, "Số điện thoại chưa đúng định dạng Việt Nam")
    .optional()
    .or(z.literal("")),
  defaultAddress: z.string().trim().max(300).optional().default(""),
  newPassword: z
    .string()
    .min(6, "Mật khẩu mới tối thiểu 6 ký tự")
    .max(100)
    .optional()
    .or(z.literal("")),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const customer = await prisma.customerUser.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        googleId: true,
        avatarUrl: true,
        defaultAddress: true,
        createdAt: true,
        updatedAt: true,
        orders: {
          orderBy: { createdAt: "desc" },
          include: {
            items: {
              select: {
                id: true,
                titleSnapshot: true,
                priceSnapshot: true,
                quantity: true,
                upgradeSummary: true,
              },
            },
          },
        },
        appointments: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        cartItems: {
          orderBy: { updatedAt: "desc" },
          include: {
            laptop: {
              select: {
                id: true,
                title: true,
                slug: true,
                price: true,
                coverImageUrl: true,
              },
            },
          },
        },
      },
    });

    if (!customer) {
      return NextResponse.json(
        { error: "Không tìm thấy khách hàng." },
        { status: 404 }
      );
    }

    const recentVisits = await prisma.siteVisitLog.findMany({
      where: { customerUserId: id },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        path: true,
        ipAddress: true,
        location: true,
        deviceLabel: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      customer: {
        ...customer,
        hasGoogle: Boolean(customer.googleId),
        googleId: undefined,
      },
      recentVisits,
    });
  } catch (err) {
    console.error("[GET /api/admin/customers/[id]] failed:", err);
    return NextResponse.json(
      { error: "Không thể tải hồ sơ khách hàng." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.customerUser.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy khách hàng." },
        { status: 404 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = updateCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu chưa hợp lệ." },
        { status: 400 }
      );
    }

    const { name, email, defaultAddress, newPassword } = parsed.data;
    const cleanPhone = parsed.data.phone ? parsed.data.phone : null;

    if (email !== existing.email) {
      const dupEmail = await prisma.customerUser.findUnique({
        where: { email },
        select: { id: true },
      });
      if (dupEmail && dupEmail.id !== id) {
        return NextResponse.json(
          { error: "Email này đã thuộc về tài khoản khác." },
          { status: 409 }
        );
      }
    }

    if (cleanPhone && cleanPhone !== existing.phone) {
      const dupPhone = await prisma.customerUser.findUnique({
        where: { phone: cleanPhone },
        select: { id: true },
      });
      if (dupPhone && dupPhone.id !== id) {
        return NextResponse.json(
          { error: "Số điện thoại này đã thuộc về tài khoản khác." },
          { status: 409 }
        );
      }
    }

    const updateData: {
      name: string;
      email: string;
      phone: string | null;
      defaultAddress: string;
      passwordHash?: string;
    } = {
      name,
      email,
      phone: cleanPhone,
      defaultAddress,
    };

    if (newPassword && newPassword.length >= 6) {
      updateData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    const updated = await prisma.customerUser.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        defaultAddress: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ ok: true, customer: updated });
  } catch (err) {
    console.error("[PATCH /api/admin/customers/[id]] failed:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật thông tin khách hàng." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.customerUser.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy khách hàng." },
        { status: 404 }
      );
    }

    await prisma.customerUser.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/customers/[id]] failed:", err);
    return NextResponse.json(
      { error: "Không thể xóa tài khoản khách hàng." },
      { status: 500 }
    );
  }
}
