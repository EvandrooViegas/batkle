import { NextResponse } from 'next/server'
import { connectToMongo } from '@/lib/services/db/mongo'
import { requireUserId } from '@/lib/auth'
import { publicMessage } from '@/lib/services/publicError'
import { loadGuide, updateGuide } from '@/lib/guide'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** GET: the getting-started guide and which of its steps are done. POST { action, step? }: changes it (lib/guide.ts). */
async function handle(request) {
  try {
    const userId = await requireUserId()
    const db = await connectToMongo()
    if (request.method === 'GET') return NextResponse.json(await loadGuide(db, userId), { headers: { 'Cache-Control': 'no-store' } })
    const origin = request.headers.get('origin')
    if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 })
    const body = await request.json().catch(() => null)
    return NextResponse.json(await updateGuide(db, userId, body))
  } catch (error) {
    const status = error?.status || 500
    if (status >= 500) console.error('[guide]', error)
    return NextResponse.json({ error: publicMessage(error?.message, status) }, { status })
  }
}

export const GET = handle
export const POST = handle
