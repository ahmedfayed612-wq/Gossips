import { DemoBanner } from "@/components/ui/DemoBanner";
import { getCatalog, getCurrentSeason, getDeliveryZones, getQueueState } from "@/lib/data/menu";
import { getDict } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import type { Channel } from "@/lib/client/cart";
import { MenuView } from "./MenuView";

/** Server wrapper shared by /menu and /t/[token]. Light: no brand-layer imports. */
export async function MenuPage({ locale, channel, table, item = null }: { locale: Locale; channel: Channel | null; table: { token: string; label: string } | null; item?: string | null }) {
  const t = getDict(locale);
  const [{ categories }, queue, season] = await Promise.all([getCatalog(), getQueueState(), getCurrentSeason()]);
  // The season's drinks open the menu while the season lasts.
  const ordered = [...categories].sort((a, b) => Number(b.items.some((i) => i.isSeasonal)) - Number(a.items.some((i) => i.isSeasonal)));
  const zones = await getDeliveryZones(queue.branch.id);
  return (
    <>
      <DemoBanner text={t.demo} />
      <MenuView
        locale={locale}
        t={t}
        categories={ordered}
        readyIn={queue.readyInMinutes}
        pickupPaused={queue.pickupPaused}
        deliveryEnabled={queue.branch.deliveryEnabled}
        zones={zones.map((z) => ({ id: z.id, nameAr: z.nameAr, nameEn: z.nameEn, feePiasters: z.feePiasters, minOrderPiasters: z.minOrderPiasters }))}
        table={table}
        initialItem={item}
        initialChannel={channel}
        charm={
          season && season.season.scene.lidCharm !== "none"
            ? { name: locale === "ar" ? season.season.charmNameAr : season.season.charmNameEn, left: season.charmsLeft, itemIds: season.itemIds }
            : null
        }
      />
    </>
  );
}
