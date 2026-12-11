import type { APIRoute } from 'astro';
import { getAdminAccess } from '@/lib/admin';
import { setProductStockStatus } from '@/lib/db';
import { PRODUCT_STOCK_STATUS, type StockStatus } from '@/i18n/stock';

const VALID_STOCK_STATUSES = new Set<StockStatus>(['in_stock', 'low_stock', 'out_of_stock']);

export const PATCH: APIRoute = async ({ request, cookies }) => {
  const { authorized } = await getAdminAccess(cookies);
  if (!authorized) {
    return new Response(JSON.stringify({ error: 'Admin access required.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await request.json();
    const slug = String(body?.slug ?? '').trim();
    const stockStatus = String(body?.stockStatus ?? '').trim() as StockStatus;

    if (!slug || !(slug in PRODUCT_STOCK_STATUS)) {
      return new Response(JSON.stringify({ error: 'Unknown coffee product slug.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!VALID_STOCK_STATUSES.has(stockStatus)) {
      return new Response(JSON.stringify({ error: 'Invalid stock status.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await setProductStockStatus(slug, stockStatus);

    return new Response(
      JSON.stringify({
        ok: true,
        slug,
        stockStatus,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Admin stock update error:', err);
    return new Response(JSON.stringify({ error: 'Could not update stock status.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
