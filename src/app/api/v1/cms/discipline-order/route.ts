import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { isSameSiteRequest } from "@/lib/security";
import { revalidatePublicPaths } from "@/lib/public-sync";
import {
  getAdminDisciplineOrderData,
  saveAdminDisciplineOrder,
} from "@/lib/academic-disciplines";

export const runtime = "nodejs";

const SaveSchema = z.object({
  items: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(120),
        sortOrder: z.number().int().min(1).max(500),
        isActive: z.boolean().default(true),
      }),
    )
    .max(200),
});

export async function GET() {
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json(
      { error: "Colleges admin access required." },
      { status: 403 },
    );
  }
  const items = await getAdminDisciplineOrderData();
  return NextResponse.json({ items });
}

export async function PATCH(request: Request) {
  if (!isSameSiteRequest(request)) {
    return NextResponse.json({ error: "Same-site requests only." }, { status: 403 });
  }
  const access = await checkAdminAccess("colleges");
  if (!access.allowed) {
    return NextResponse.json(
      { error: "Colleges admin access required." },
      { status: 403 },
    );
  }

  try {
    const parsed = SaveSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid card order payload." },
        { status: 400 },
      );
    }

    await saveAdminDisciplineOrder(parsed.data.items);
    await revalidatePublicPaths([{ path: "/", type: "layout" }]);
    const updated = await getAdminDisciplineOrderData();
    return NextResponse.json({ success: true, items: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to save Academic Discipline order." },
      { status: 500 },
    );
  }
}
