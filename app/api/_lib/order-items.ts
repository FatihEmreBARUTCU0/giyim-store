import { createAdminClient } from "@/app/api/_lib/supabase-admin";

import { assertCouponAvailableForUser } from "@/lib/coupon-usage";
import { calculateDiscount, findCoupon } from "@/lib/coupons";

import { calculateShipping } from "@/lib/pricing";



export type OrderItemInput = {

  productId: string;

  quantity: number;

  size?: string;

};



type ProductRow = {

  id: string;

  name: string;

  price: number;

  stock: number;

  is_active: boolean;

};



export type ValidatedOrderItem = {

  product_id: string;

  name: string;

  quantity: number;

  unit_price: number;

  size: string | null;

};



export type OrderCalculation = {

  orderItems: ValidatedOrderItem[];

  subtotal: number;

  discount: number;

  shipping: number;

  totalAmount: number;

  totalAmountKurus: number;

};



export type StoredOrderItem = ValidatedOrderItem & {

  stock: number;

  is_active: boolean;

};



export function validateItemsInput(items: OrderItemInput[]): string | null {

  if (!Array.isArray(items) || items.length === 0) {

    return "Sepet boş olamaz.";

  }



  for (const item of items) {

    if (!item.productId?.trim()) {

      return "Geçersiz ürün bilgisi.";

    }

    if (!Number.isInteger(item.quantity) || item.quantity < 1) {

      return "Geçersiz ürün adedi.";

    }

  }



  return null;

}



export function toKurus(amount: number): number {

  return Math.round(amount * 100);

}



function aggregateQuantitiesByProduct(

  items: OrderItemInput[],

): Map<string, number> {

  const totals = new Map<string, number>();



  for (const item of items) {

    totals.set(

      item.productId,

      (totals.get(item.productId) ?? 0) + item.quantity,

    );

  }



  return totals;

}



export async function validateAndCalculateOrder(

  items: OrderItemInput[],

  couponCode?: string | null,

  userId?: string | null,

): Promise<{ data?: OrderCalculation; error?: string; status?: number }> {

  const itemsError = validateItemsInput(items);

  if (itemsError) {

    return { error: itemsError, status: 400 };

  }



  let supabase;

  try {

    supabase = createAdminClient();

  } catch {

    return { error: "Sunucu yapılandırması eksik.", status: 500 };

  }



  const productIds = [...new Set(items.map((item) => item.productId))];

  const aggregatedQuantities = aggregateQuantitiesByProduct(items);



  const { data: products, error: productsError } = await supabase

    .from("products")

    .select("id, name, price, stock, is_active")

    .in("id", productIds);



  if (productsError || !products) {

    return { error: "Ürün bilgileri alınamadı.", status: 500 };

  }



  const productMap = new Map(

    (products as ProductRow[]).map((product) => [product.id, product]),

  );



  for (const [productId, totalQuantity] of aggregatedQuantities) {

    const product = productMap.get(productId);



    if (!product) {

      return { error: "Sepetteki bir ürün bulunamadı.", status: 400 };

    }



    if (!product.is_active) {

      return {

        error: `"${product.name}" artık satışta değil.`,

        status: 400,

      };

    }



    if (product.stock <= 0) {

      return { error: `"${product.name}" stokta yok.`, status: 400 };

    }



    if (totalQuantity > product.stock) {

      return {

        error: `"${product.name}" için yeterli stok yok. Mevcut: ${product.stock}`,

        status: 400,

      };

    }

  }



  const orderItems: ValidatedOrderItem[] = [];

  let subtotal = 0;



  for (const item of items) {

    const product = productMap.get(item.productId)!;

    subtotal += product.price * item.quantity;

    orderItems.push({

      product_id: product.id,

      name: product.name,

      quantity: item.quantity,

      unit_price: product.price,

      size: item.size?.trim() || null,

    });

  }



  let discount = 0;

  if (couponCode?.trim()) {

    const coupon = findCoupon(couponCode);

    if (!coupon) {

      return { error: "Geçersiz kupon kodu.", status: 400 };

    }

    const couponLimitError = await assertCouponAvailableForUser(coupon, userId);
    if (couponLimitError.error) {
      return {
        error: couponLimitError.error,
        status: couponLimitError.status ?? 400,
      };
    }

    discount = calculateDiscount(subtotal, coupon);

  }



  const subtotalAfterDiscount = Math.max(0, subtotal - discount);

  const shipping = calculateShipping(subtotalAfterDiscount, items.length);

  const totalAmount = subtotalAfterDiscount + shipping;

  const totalAmountKurus = toKurus(totalAmount);



  if (totalAmountKurus < 1) {

    return { error: "Geçersiz sipariş tutarı.", status: 400 };

  }



  return {

    data: {

      orderItems,

      subtotal,

      discount,

      shipping,

      totalAmount,

      totalAmountKurus,

    },

  };

}



export async function loadStoredOrderItems(

  orderId: string,

): Promise<{ data?: StoredOrderItem[]; error?: string; status?: number }> {

  let supabase;

  try {

    supabase = createAdminClient();

  } catch {

    return { error: "Sunucu yapılandırması eksik.", status: 500 };

  }



  const { data: rows, error } = await supabase

    .from("order_items")

    .select(

      "product_id, quantity, unit_price, size, products(name, stock, is_active)",

    )

    .eq("order_id", orderId);



  if (error || !rows) {

    return { error: "Sipariş ürünleri alınamadı.", status: 500 };

  }



  if (rows.length === 0) {

    return { error: "Sipariş ürünleri bulunamadı.", status: 400 };

  }



  const items: StoredOrderItem[] = [];

  const stockTotals = new Map<string, number>();



  for (const row of rows) {

    const productData = row.products as

      | { name: string; stock: number; is_active: boolean }

      | { name: string; stock: number; is_active: boolean }[]

      | null;



    const product = Array.isArray(productData) ? productData[0] : productData;



    if (!product) {

      return { error: "Siparişteki bir ürün bulunamadı.", status: 400 };

    }



    if (!product.is_active) {

      return {

        error: `"${product.name}" artık satışta değil.`,

        status: 400,

      };

    }



    stockTotals.set(

      row.product_id,

      (stockTotals.get(row.product_id) ?? 0) + row.quantity,

    );



    items.push({

      product_id: row.product_id,

      name: product.name,

      quantity: row.quantity,

      unit_price: Number(row.unit_price),

      size: row.size ?? null,

      stock: product.stock,

      is_active: product.is_active,

    });

  }



  for (const item of items) {

    const totalQty = stockTotals.get(item.product_id) ?? item.quantity;

    if (item.stock <= 0) {

      return { error: `"${item.name}" stokta yok.`, status: 400 };

    }

    if (totalQty > item.stock) {

      return {

        error: `"${item.name}" için yeterli stok yok. Mevcut: ${item.stock}`,

        status: 400,

      };

    }

  }



  return { data: items };

}



export function parseOrderAddress(address: string): Record<string, string> {

  try {

    const parsed = JSON.parse(address) as Record<string, string>;

    return parsed && typeof parsed === "object" ? parsed : {};

  } catch {

    return {};

  }

}



export function isOrderFulfillmentComplete(

  address: string,

  paymentIntentId: string,

): boolean {

  const parsed = parseOrderAddress(address);

  return (

    parsed.payment_intent_id === paymentIntentId &&

    Boolean(parsed.streetAddress?.trim())

  );

}


