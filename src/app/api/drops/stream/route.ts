import { getDb } from "@/db";
import { productVariants } from "@/db/schema";
import { releaseExpiredReservations } from "@/lib/inventory";
import { getAvailableStock } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      const pushSnapshot = async () => {
        if (closed) return;
        try {
          const db = await getDb();
          await releaseExpiredReservations(db);
          const rows = await db.select().from(productVariants);
          const payload = rows.map((v) => ({
            id: v.id,
            productId: v.productId,
            size: v.size,
            available: getAvailableStock(v.stock, v.reserved),
            reserved: v.reserved,
          }));
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ variants: payload, ts: Date.now() })}\n\n`)
          );
        } catch {
          // ignore transient stream close
        }
      };

      await pushSnapshot();
      timer = setInterval(pushSnapshot, 5000);
    },
    cancel() {
      closed = true;
      if (timer) clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
