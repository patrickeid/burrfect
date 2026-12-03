import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const businessName = String(body.businessName ?? '').trim();
    const contactName = String(body.contactName ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const businessType = String(body.businessType ?? 'cafe').trim();
    const weeklyVolume = String(body.weeklyVolume ?? '').trim();
    const message = String(body.message ?? '').trim();

    if (!businessName || !contactName || !email) {
      return new Response(
        JSON.stringify({ error: 'Business name, contact name, and email are required.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const db = await getDb();
    await db.execute({
      sql: `INSERT INTO wholesale_inquiries (
        business_name, contact_name, email, phone, business_type, weekly_volume, message
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [businessName, contactName, email, phone, businessType, weeklyVolume, message],
    });

    return new Response(
      JSON.stringify({
        ok: true,
        message: 'Thanks for reaching out! Our roastery team will reply within 1 business day.',
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Wholesale inquiry error:', err);
    return new Response(JSON.stringify({ error: 'Could not submit inquiry right now.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
