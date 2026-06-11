import type { SupabaseClient } from "@supabase/supabase-js";

type StockItem = {
  product_id: string;
  quantity: number;
};

export function aggregateStockItems(items: StockItem[]): StockItem[] {
  const totals = new Map<string, number>();

  for (const item of items) {
    totals.set(
      item.product_id,
      (totals.get(item.product_id) ?? 0) + item.quantity,
    );
  }

  return Array.from(totals.entries()).map(([product_id, quantity]) => ({
    product_id,
    quantity,
  }));
}

export async function decrementOrderStock(
  supabase: SupabaseClient,
  items: StockItem[],
): Promise<boolean> {
  const aggregated = aggregateStockItems(items);
  const decremented: StockItem[] = [];

  for (const item of aggregated) {
    const { error } = await supabase.rpc("decrement_product_stock", {
      p_product_id: item.product_id,
      p_quantity: item.quantity,
    });

    if (error) {
      console.error("[stock] decrement_product_stock başarısız:", {
        productId: item.product_id,
        quantity: item.quantity,
        rpcError: error.message ?? error,
      });
      if (decremented.length > 0) {
        await incrementOrderStock(supabase, decremented);
      }
      return false;
    }

    decremented.push(item);
  }

  return true;
}

export async function incrementOrderStock(
  supabase: SupabaseClient,
  items: StockItem[],
): Promise<void> {
  const aggregated = aggregateStockItems(items);

  for (const item of aggregated) {
    const { error } = await supabase.rpc("increment_product_stock", {
      p_product_id: item.product_id,
      p_quantity: item.quantity,
    });

    if (error) {
      console.error("[stock] increment_product_stock rollback hatası:", {
        productId: item.product_id,
        quantity: item.quantity,
        rpcError: error.message ?? error,
      });
    }
  }
}
