import { notFound } from "next/navigation";
import { Board } from "@/components/admin/Board";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/page";
import { getBoard } from "@/lib/data/board";
import { getQueueState } from "@/lib/data/menu";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function BoardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const staff = await requirePage("board:view", locale);
  const queue = await getQueueState();
  const orders = await getBoard(queue.branch.id);
  return (
    <Board
      locale={locale}
      t={getDict(locale)}
      initial={{
        orders,
        pickupPausedUntil: queue.pickupPaused ? (queue.branch.pickupPausedUntil?.toISOString() ?? null) : null,
        lateThresholdMinutes: queue.branch.lateThresholdMinutes,
        readyInMinutes: queue.readyInMinutes,
      }}
      can={{ cancel: can(staff.role, "order:cancel"), paid: can(staff.role, "order:mark_paid"), pause: can(staff.role, "pickup:pause") }}
    />
  );
}
