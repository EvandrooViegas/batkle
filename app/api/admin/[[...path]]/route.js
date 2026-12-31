import { NextResponse } from 'next/server'
import { connectToMongo } from '@/lib/services/db/mongo'
import { requireUserId } from '@/lib/auth'
import { requireAdmin } from '@/lib/admin'
import { loadMetrics } from '@/lib/analytics/metrics'
import { createCode, endRedemption, listCodes, setCodeActive } from '@/lib/billing/codes'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const PERIODS = [7, 30, 90]
const noStore = { 'Cache-Control': 'no-store' }

/**
 * The admin dashboard's data, for admin accounts only (ADMIN_EMAILS); anyone else gets a 404.
 *   GET  /api/admin/metrics?days=7|30|90
 *   GET  /api/admin/codes                        → { codes }: access codes, each with who redeemed it
 *   POST /api/admin/codes                        { plan, days | until, uses, credits?, redeemBy?, note?, code? } → { code }
 *   POST /api/admin/codes/:id                    { active } → switches a code off or back on
 *   POST /api/admin/redemptions/:id/end          → ends that person's access now
 */
async function handle(request, { params }) {
  try {
    const userId = await requireUserId()
    const db = await connectToMongo()
    await requireAdmin(db, userId)
    const path = (await params)?.path || []
    const method = request.method
    // Changes come from Batkle's own pages only.
    const from = request.headers.get('origin')
    if (method !== 'GET' && from && from !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 })

    if (path[0] === 'metrics' && path.length === 1 && method === 'GET') {
      const asked = Number(new URL(request.url).searchParams.get('days'))
      return NextResponse.json(await loadMetrics(db, { days: PERIODS.includes(asked) ? asked : 30 }), { headers: noStore })
    }
    if (path[0] === 'codes' && path.length === 1) {
      if (method === 'GET') return NextResponse.json({ codes: await listCodes(db) }, { headers: noStore })
      if (method === 'POST') return NextResponse.json({ code: await createCode(db, userId, await request.json().catch(() => null)) }, { headers: noStore })
    }
    if (path[0] === 'codes' && path.length === 2 && method === 'POST') {
      const body = await request.json().catch(() => null)
      if (typeof body?.active !== 'boolean') return NextResponse.json({ error: 'Say whether the code is on or off.' }, { status: 400 })
      if (!(await setCodeActive(db, path[1], body.active))) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json({ ok: true }, { headers: noStore })
    }
    if (path[0] === 'redemptions' && path.length === 3 && path[2] === 'end' && method === 'POST') {
      await endRedemption(db, path[1])
      return NextResponse.json({ ok: true }, { headers: noStore })
    }
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  } catch (error) {
    const status = error?.status || 500
    if (status >= 500) console.error('[admin]', error)
    const message = status === 404 ? 'Not found'
      : status === 401 ? 'Sign in to continue.'
        : error?.expose && status < 500 ? error.message
          : 'Something went wrong. Please try again.'
    return NextResponse.json({ error: message }, { status })
  }
}

export const GET = handle
export const POST = handle
