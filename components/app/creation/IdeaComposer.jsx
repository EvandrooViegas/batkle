'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ArrowRight, ImagePlus, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { fillSlots, starterKey, starterPool } from '@/lib/client/ideaStarters'
import { ACCEPTED_TYPES, discardPostImage, imageFiles, uploadPostImage } from '@/lib/client/postImages'
import { MAX_PHOTOS_PER_POST, PLANS, cheapestPlanForPhotos } from '@/lib/billing/plans'
import { appButton } from '../ui'
import { useBilling } from '../billing/useBilling'
import UpgradeNotice from '../billing/UpgradeNotice'
import { AUTO_SETTINGS, PostSettings, languageOption } from './PostSettings'
import { surfaceWords } from './surface'

const MAX = 600

/**
 * The "Try:" suggestions: the first unused ones until one is clicked, then each clicked one is replaced where it stood.
 * Ideas already written from a suggestion (`usedRequests`, their typed text) count as used, on any device.
 */
function useStarters(brand, usedRequests) {
  const pool = useMemo(() => starterPool(brand), [brand])
  const [clicked, setClicked] = useState([])
  const shown = useRef([])
  const slots = useMemo(() => {
    const used = new Set([...(usedRequests || []).map(starterKey), ...clicked])
    const next = fillSlots(clicked.length ? shown.current : [], pool, used, clicked[clicked.length - 1])
    shown.current = next
    return next
  }, [pool, usedRequests, clicked])
  const use = useCallback(starter => {
    const key = starterKey(starter)
    setClicked(list => [...list.filter(k => k !== key), key])
  }, [])
  return { slots, use, swapped: clicked.length > 0 }
}

/** A concrete example for the placeholder, taken from the brand's own projects or services. */
function exampleFor(brand) {
  const first = list => (Array.isArray(list) ? list.find(Boolean) : null)
  const project = first(brand?.projects)
  const projectName = typeof project === 'string' ? project.split(/\s+[—–-]\s+/)[0] : project?.name
  if (projectName) return `the story behind the ${projectName.trim()} project`
  const service = first(brand?.services)
  if (typeof service === 'string') return `how our ${service.split(/\s+[—–-]\s+/)[0].trim()} works`
  return 'a behind-the-scenes look at a normal working day'
}

let photoKey = 0

/**
 * Photos attached to the next idea, up to `max` (the plan's): uploaded (and read by the server) as soon as they are
 * added. Photos removed, or left behind when the page closes, are deleted unless an idea already uses them.
 */
function usePostPhotos(brandId, max) {
  const [photos, setPhotos] = useState([])
  const current = useRef(photos)
  current.current = photos

  useEffect(() => () => {
    for (const photo of current.current) {
      URL.revokeObjectURL(photo.preview)
      if (photo.asset) discardPostImage(photo.asset.id, brandId)
    }
  }, [brandId])

  const update = (key, patch) => setPhotos(list => list.map(p => (p.key === key ? { ...p, ...patch } : p)))

  /** Adds what fits; returns how many photos the post would have had when some did not fit, else 0. */
  const add = useCallback(fileList => {
    const files = imageFiles(fileList)
    if (!files.length) return 0
    const room = max - current.current.length
    const wanted = files.length > room ? current.current.length + files.length : 0
    if (room <= 0) return wanted
    const added = files.slice(0, room).map(file => ({ key: ++photoKey, name: file.name, file, preview: URL.createObjectURL(file), status: 'uploading', asset: null, error: null }))
    // Updated now, not on the next render, so two quick additions can never pass the limit.
    current.current = [...current.current, ...added]
    setPhotos(list => [...list, ...added])
    for (const photo of added) {
      uploadPostImage(photo.file, brandId)
        .then(asset => {
          // Removed while it was uploading: delete it right away.
          if (!current.current.some(p => p.key === photo.key)) { discardPostImage(asset.id, brandId); return }
          update(photo.key, { status: 'ready', asset, file: null })
        })
        .catch(error => update(photo.key, { status: 'error', error: error.message || 'Upload failed' }))
    }
    return wanted
  }, [brandId, max])

  const remove = useCallback(key => {
    const photo = current.current.find(p => p.key === key)
    if (!photo) return
    URL.revokeObjectURL(photo.preview)
    if (photo.asset) discardPostImage(photo.asset.id, brandId)
    current.current = current.current.filter(p => p.key !== key)
    setPhotos(list => list.filter(p => p.key !== key))
  }, [brandId])

  /** After an idea took the photos: forget them without deleting (the idea owns them now). */
  const release = useCallback(() => {
    current.current.forEach(p => URL.revokeObjectURL(p.preview))
    current.current = []
    setPhotos([])
  }, [])

  return { photos, add, remove, release }
}

function PhotoTile({ photo, onRemove }) {
  const { status, asset, error } = photo
  const description = asset?.description
  const label = status === 'uploading' ? `${photo.name}: reading the photo` : status === 'error' ? `${photo.name}: ${error}` : description ? `${photo.name}. Batkle sees: ${description}` : `${photo.name}. ${asset?.description_error || 'Ready'}`
  return (
    <li className="group relative motion-safe:animate-bk-pop">
      <div
        className={cn('relative size-[60px] overflow-hidden rounded-lg border bg-bk-chip', status === 'error' ? 'border-[#C2412F]' : 'border-bk-line')}
        title={label}
      >
        <img src={asset?.thumbnail_url || photo.preview} alt="" className="size-full object-cover" />
        {status === 'uploading' && (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-bk-ink/60 text-[10px] font-bold text-white">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />Reading…
          </span>
        )}
        {status === 'error' && (
          <span className="absolute inset-0 flex items-center justify-center bg-[#C2412F]/70 text-white"><AlertCircle className="size-5" aria-hidden="true" /></span>
        )}
      </div>
      <span className="sr-only">{label}</span>
      {description && (
        <span role="tooltip" className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 hidden w-64 rounded-lg bg-bk-ink px-3 py-2 text-[12px] leading-snug text-bk-cream shadow-bk-pop group-focus-within:block group-hover:block">
          <span className="font-bold">Batkle sees:</span> {description}
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${photo.name}`}
        className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border border-bk-line bg-bk-surface text-bk-fg shadow-bk-card transition-colors hover:bg-bk-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg"
      >
        <X className="size-3.5" />
      </button>
    </li>
  )
}

/**
 * The user's own idea (or none), the photos it should show (as many as the plan allows) and the post settings
 * (format, slides, images, design, language). "Create post" writes a brief from the idea (or Batkle's own idea when the
 * box is empty), the photos and the brand profile, then makes the post. The other button only adds the idea to the list,
 * to make later: "Save for later" keeps the typed idea, "Suggest an idea" asks Batkle for one. Writing an idea is free.
 */
export function IdeaComposer({ brandContext, brandId, disabled, busy, usedRequests, onCreate, onSave, className = '' }) {
  const [text, setText] = useState('')
  const typed = text.trim().length > 0
  const starters = useStarters(brandContext, usedRequests)
  const [settings, setSettings] = useState(AUTO_SETTINGS)
  // The words follow what the settings make: posts (the default) or stories.
  const w = surfaceWords(settings.kind === 'story' ? 'story' : 'post')
  // The last image choice is remembered on this device; read after mount so the server render always matches.
  useEffect(() => {
    try { const saved = localStorage.getItem('bk_image_choice'); if (saved === 'on' || saved === 'off') setSettings(s => ({ ...s, imageChoice: saved })) } catch {}
  }, [])
  const changeSettings = next => {
    if (next.imageChoice !== settings.imageChoice) {
      try { localStorage.setItem('bk_image_choice', next.imageChoice) } catch {}
    }
    setSettings(next)
  }
  const [dragging, setDragging] = useState(false)
  const input = useRef(null)
  const picker = useRef(null)
  // The plan that pays for the post (the brand owner's, in a brand shared with you) sets how many photos it can show.
  const { data: billing } = useBilling()
  const plan = PLANS[billing?.summary?.plan] || PLANS.free
  const maxPhotos = billing?.summary?.photosPerPost || plan.photosPerPost
  const { photos, add, remove, release } = usePostPhotos(brandId, maxPhotos)
  // Photos that did not fit: a plan that takes them is offered, until the post has room again.
  const [photoLimit, setPhotoLimit] = useState(null)
  useEffect(() => { if (photos.length < maxPhotos) setPhotoLimit(null) }, [photos.length, maxPhotos])

  const ready = photos.filter(p => p.status === 'ready')
  const uploading = photos.some(p => p.status === 'uploading')
  const failed = photos.some(p => p.status === 'error')
  const full = photos.length >= maxPhotos
  const upgradable = maxPhotos < MAX_PHOTOS_PER_POST
  const blocked = disabled || !!busy || uploading || failed

  // Grow with the text, up to a limit.
  useEffect(() => {
    const el = input.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`
  }, [text])

  // A single post shows one photo, so several photos switch the format to Auto (which makes a carousel).
  useEffect(() => {
    if (photos.length > 1 && settings.format === 'single') {
      setSettings(s => ({ ...s, format: 'auto' }))
      toast.info('A single post shows one photo, so the format is now Auto.')
    }
  }, [photos.length, settings.format])

  // Each photo gets a slide of its own: a chosen length shorter than the photos grows to fit them.
  useEffect(() => {
    if (settings.slides !== 'auto' && settings.slides < photos.length) {
      setSettings(s => ({ ...s, slides: photos.length }))
      const unit = w.noun === 'story' ? 'frame' : 'slide'
      toast.info(`Each photo gets its own ${unit}, so this ${w.noun} now has ${photos.length} ${unit}s.`)
    }
  }, [photos.length, settings.slides, w.noun])

  // The settings stay as they are after an idea is made, so several ideas can share them.
  const request = () => ({
    format: settings.format,
    surface: settings.kind === 'story' ? 'story' : 'post',
    slides: settings.slides,
    imageChoice: settings.imageChoice,
    designId: settings.designId,
    language: languageOption(settings.language),
    images: ready.map(p => p.asset.id),
  })
  const create = async () => {
    if (blocked) return
    const idea = await onCreate({ request: text.trim(), ...request() })
    if (idea) { setText(''); release() }
  }
  // The typed idea goes on the list as it is; an empty box asks Batkle for one. Neither makes the post yet.
  const save = async () => {
    if (blocked) return
    const idea = await onSave({ request: text.trim(), ...request() })
    if (idea) { setText(''); release() }
  }
  // The limit as an upgrade notice reads it (a plan that takes the photos); on the largest plan, just the limit.
  const limitReached = wanted => {
    if (!upgradable) { toast.error(`A post can use up to ${maxPhotos} photos.`); return }
    const capped = Math.min(wanted, MAX_PHOTOS_PER_POST)
    setPhotoLimit(Object.assign(new Error(`A post on the ${plan.name} plan takes up to ${maxPhotos} photos.`), {
      code: 'limit_reached',
      billing: { code: 'limit_reached', limit: 'photos', max: maxPhotos, wanted: capped, plan: plan.id, requiredPlan: cheapestPlanForPhotos(capped)?.id || null },
    }))
  }
  const addFiles = files => {
    if (disabled) return
    const wanted = add(files)
    if (wanted) limitReached(wanted)
  }

  return (
    <div className={className}>
      <div
        data-guide="composer"
        className={cn(
          'relative rounded-2xl border bg-bk-surface shadow-bk-card transition-[box-shadow,border-color] focus-within:shadow-bk-pop',
          dragging ? 'border-bk-fg shadow-bk-card' : 'border-bk-field',
          disabled && 'opacity-60',
        )}
        onDragOver={e => { if (!disabled && e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) }}
        onDrop={e => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
      >
        {dragging && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-bk-surface/90 text-[14px] font-bold motion-safe:animate-in motion-safe:fade-in-0">
            Drop photos to add them ({Math.max(0, maxPhotos - photos.length)} left)
          </div>
        )}
        <label htmlFor="idea-input" className="sr-only">{w.Noun} idea</label>
        <textarea
          id="idea-input"
          ref={input}
          rows={2}
          maxLength={MAX}
          value={text}
          disabled={disabled}
          onChange={e => setText(e.target.value)}
          onPaste={e => { const files = imageFiles(e.clipboardData?.files); if (files.length) { e.preventDefault(); addFiles(files) } }}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); create() } }}
          placeholder={`Describe a ${w.noun} idea, or leave it empty and let Batkle suggest one. For example: ${exampleFor(brandContext)}.`}
          className="block min-h-[72px] w-full resize-none bg-transparent px-4 pt-3.5 text-[15px] leading-relaxed text-bk-fg outline-none placeholder:text-bk-muted disabled:cursor-not-allowed"
        />

        {photos.length > 0 && (
          <div className="px-4 pt-2.5">
            <ul className="flex flex-wrap gap-3" aria-label={`Photos for this post, ${photos.length} of ${maxPhotos}`}>
              {photos.map(photo => <PhotoTile key={photo.key} photo={photo} onRemove={() => remove(photo.key)} />)}
            </ul>
            <p className="mt-2 text-[11.5px] text-bk-muted" aria-live="polite">
              {failed ? <span className="font-semibold text-[#C2412F] dark:text-[#F0826F]">Remove the photos that could not be uploaded to continue.</span>
                : uploading ? 'Reading your photos…'
                : `Each photo is used once, on the slide it fits. ${photos.length} of ${maxPhotos}.`}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2.5 px-2 pb-2 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <PostSettings value={settings} onChange={changeSettings} brandContext={brandContext} photoCount={photos.length} disabled={disabled} />
            <input
              ref={picker}
              type="file"
              accept={ACCEPTED_TYPES.join(',')}
              multiple
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={e => { addFiles(e.target.files); e.target.value = '' }}
            />
            <button
              type="button"
              onClick={() => (full ? limitReached(photos.length + 1) : picker.current?.click())}
              disabled={disabled || (full && !upgradable)}
              title={full ? `A post on this plan can use up to ${maxPhotos} photos` : 'JPEG, PNG or WebP. You can also drop or paste photos.'}
              className={appButton('quiet', 'sm', 'px-2.5 font-semibold')}
            >
              <ImagePlus className="size-4" />
              Add photos
              {photos.length > 0 && <span className="tabular-nums text-bk-muted">{photos.length}/{maxPhotos}</span>}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {text.length > MAX - 100 && <span className="mr-1 text-[12px] tabular-nums text-bk-muted">{MAX - text.length} left</span>}
            <button
              type="button"
              onClick={save}
              disabled={blocked}
              title={typed ? `Adds your idea to the list below, to make into a ${w.noun} later. Uses no credits.` : `Adds an idea from your brand profile to the list below, to make into a ${w.noun} later. Uses no credits.`}
              className={appButton('outline', 'md', 'flex-1 sm:flex-none')}
            >
              {busy === 'suggest' && <Loader2 className="size-3.5 animate-spin" />}
              {busy === 'suggest' ? (typed ? 'Saving…' : 'Thinking…') : typed ? 'Save for later' : 'Suggest an idea'}
            </button>
            <button
              type="button"
              onClick={create}
              disabled={blocked}
              title={typed ? `Makes the ${w.noun} from your idea now` : `Batkle picks an idea from your brand profile and makes the ${w.noun} now`}
              className={appButton('primary', 'md', 'flex-1 sm:flex-none')}
            >
              {busy === 'create' ? <><Loader2 className="size-3.5 animate-spin" />Planning your {w.noun}…</> : <>Create {w.noun}<ArrowRight className="size-3.5" /></>}
            </button>
          </div>
        </div>
      </div>

      {photoLimit && <UpgradeNotice error={photoLimit} compact className="mt-2.5" />}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[12.5px] text-bk-muted">Try:</span>
        {starters.slots.map(s => (
          <button
            key={s}
            type="button"
            disabled={disabled}
            onClick={() => { setText(s); starters.use(s); input.current?.focus() }}
            className={cn(
              'h-7 max-w-full truncate rounded-full border border-bk-line bg-bk-surface/60 px-3 text-[12.5px] font-medium transition-colors hover:border-bk-field hover:bg-bk-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bk-fg disabled:opacity-50',
              // Only a suggestion that replaced a clicked one appears with a pop; the first row just shows.
              starters.swapped && 'motion-safe:animate-bk-pop',
            )}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
