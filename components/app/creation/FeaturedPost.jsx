'use client'

import { CalendarClock, Check, Loader2, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { appButton } from '../ui'
import UpgradeNotice from '../billing/UpgradeNotice'
import { ScheduleLine, approvalAction } from '../schedule/ScheduleStatus'
import { StageBar } from './StageBar'
import { SlideCarousel } from './SlideCarousel'
import { editorHref } from './PostThumb'
import { wordsFor } from './surface'
import { PostRating } from './PostRating'
import { useBrandAccess } from '../AppShell'

const PHASE_LABEL = { building: 'Building now', ready: 'Post ready', failed: 'Needs attention', idea: 'New idea' }

/**
 * The idea the user is working on: live build progress, its slides, and the next actions. A ready post leads with
 * its approval step (`approval`: { state, entry }, see scheduleState): approve it, then schedule it. A built post can be
 * liked or disliked (`rating`, `onRate`), which shapes the next ones. Someone who can only view the brand sees the
 * post, its progress and its slides, without the actions.
 */
export function FeaturedPost({ idea, status, approval, onApproval, onPreview, onBuild, onRetry, onRebuild, onNewVersion, rating = null, onRate, limit = null, className = '' }) {
  const w = wordsFor(idea)
  const { phase, canvas, steps, error, slides } = status
  const building = phase === 'building'
  const { canEdit } = useBrandAccess()
  const href = editorHref(canvas)
  const action = canEdit && phase === 'ready' && approval ? approvalAction(approval.state) : null
  // Until a post is scheduled, approving or scheduling it is the next step; after that, editing is.
  const approvalFirst = action && ['unapproved', 'changed', 'approved'].includes(approval.state)
  const expected = slides || status.copy?.slides?.length || (idea.format === 'carousel' ? 5 : 1)
  // Rebuilding with the same copy makes the same slides, at one credit each.
  const keptSlides = status.copy?.slides?.length || 1
  const meta = [phase === 'ready' ? `${w.Noun} ready` : PHASE_LABEL[phase], idea.format === 'carousel' ? w.several : w.single, idea.pillar].filter(Boolean).join(' · ')

  return (
    <section
      aria-labelledby="featured-post-title"
      className={cn('overflow-hidden rounded-2xl bg-bk-ink text-bk-cream shadow-bk-pop lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] dark:ring-1 dark:ring-inset dark:ring-white/10', className)}
    >
      {/* Keyed by idea, so switching the featured idea eases in instead of jumping. */}
      <div key={idea.id} className="p-5 motion-safe:animate-bk-page sm:p-7">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-bk-butter" aria-live="polite">
          <span aria-hidden="true" className={cn('size-1.5 rounded-full bg-bk-butter', building && 'motion-safe:animate-pulse')} />
          {meta}
        </p>
        <h2 id="featured-post-title" className="mt-3 line-clamp-3 font-bk-display text-[clamp(19px,1.7vw,24px)] font-bold leading-[1.15] tracking-[-0.025em]">
          {idea.topic}
        </h2>
        {idea.hook && <p className="mt-2.5 line-clamp-2 text-[13.5px] italic leading-relaxed text-bk-cream/75">“{idea.hook}”</p>}
        {phase === 'ready' && approval && <ScheduleLine state={approval.state} entry={approval.entry} tone="dark" className="mt-3" />}

        {phase !== 'idea' && <StageBar steps={steps} tone="dark" className="mt-5" />}
        {phase === 'failed' && (limit
          ? <UpgradeNotice error={limit} className="mt-4 text-bk-cream" />
          : error && <p className="mt-3 line-clamp-3 text-[13px] text-[#F0826F]">{error}</p>)}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {phase === 'idea' && canEdit && (
            <button type="button" onClick={onBuild} className={appButton('primary', 'md')}>Generate {w.noun}</button>
          )}
          {phase === 'failed' && !limit && canEdit && (
            <button type="button" onClick={onRetry} className={appButton('primary', 'md')}><RefreshCw className="size-3.5" />Retry</button>
          )}
          {phase === 'failed' && href && canEdit && (
            <a href={href} target="_blank" rel="noopener noreferrer" className={appButton('onDark', 'md')}>Open last {w.noun}</a>
          )}
          {approvalFirst && (
            <button type="button" data-guide="approve" onClick={onApproval} className={appButton('primary', 'md')}>
              {action.kind === 'approve' ? <Check className="size-4" strokeWidth={3} /> : <CalendarClock className="size-4" />}{action.label}
            </button>
          )}
          {(phase === 'ready' || phase === 'building') && (
            href
              ? canEdit && <a href={href} target="_blank" rel="noopener noreferrer" data-guide="open-editor" className={appButton(approvalFirst ? 'onDark' : 'primary', 'md')}>Open in editor</a>
              : <span className={appButton('primary', 'md', 'pointer-events-none opacity-80')}><Loader2 className="size-3.5 animate-spin" />Building…</span>
          )}
          {action && !approvalFirst && (
            <button type="button" onClick={onApproval} className={appButton('onDark', 'md')}><CalendarClock className="size-4" />{action.label}</button>
          )}
          {canEdit && status.copy && (phase === 'ready' || (building && canvas)) && (
            <button
              type="button"
              onClick={onRebuild}
              disabled={building}
              title={`Rebuild the design with the same copy. No new AI writing. Uses ${keptSlides} credit${keptSlides === 1 ? '' : 's'}.`}
              className={appButton('onDark', 'md')}
            >
              Rebuild design · keep copy
            </button>
          )}
          {canvas && canEdit && (
            <button
              type="button"
              onClick={onNewVersion}
              disabled={building}
              className="ml-1 text-[13px] font-semibold text-bk-cream/75 underline underline-offset-4 transition-colors hover:text-bk-cream disabled:opacity-40"
            >
              New version
            </button>
          )}
        </div>
        {phase === 'ready' && canvas && onRate && canEdit && (
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
            <PostRating value={rating} onRate={onRate} noun={w.noun} tone="dark" />
            <p className="text-[12.5px] text-bk-cream/65">{rating ? (rating.rating === 'like' ? `You liked this ${w.noun}. Batkle makes more like it.` : `You disliked this ${w.noun}. Batkle steers away from it.`) : `Like or dislike this ${w.noun}: Batkle learns what to make next.`}</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center bg-[#0C0B10] px-3 py-5 sm:px-5">
        {canvas || building ? (
          <SlideCarousel canvas={canvas} count={Math.min(expected, 6)} onOpen={onPreview} dimmed={building && !!canvas} />
        ) : (
          <p className="max-w-[220px] rounded-xl border border-dashed border-white/15 px-5 py-7 text-center text-[12.5px] leading-relaxed text-white/45">
            {phase === 'failed' ? `No ${w.noun} yet. Retry to build it.` : `Your ${w.noun} preview appears here once it is built.`}
          </p>
        )}
      </div>
    </section>
  )
}
