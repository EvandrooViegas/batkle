/** The window event that makes the getting-started guide read its steps again. */
export const GUIDE_EVENT = 'bk:guide-changed'
/** The same news for the studio open in other tabs: the editor opens in a tab of its own. */
export const GUIDE_CHANNEL = 'bk-guide'

/** Something a guide step looks at changed (a post approved or scheduled): the guide in this tab and others reads again. */
export function guideChanged() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(GUIDE_EVENT))
  try {
    const channel = new BroadcastChannel(GUIDE_CHANNEL)
    channel.postMessage('changed')
    channel.close()
  } catch {}
}

/**
 * Tells the getting-started guide (lib/guide.ts) that a step it can't read from saved work just happened: 'editor'
 * when a post opens in the editor, 'publish' when one is downloaded. Fire and forget: the guide is a help, never a
 * reason for something else to fail.
 */
export function guideStepSeen(step) {
  if (typeof window === 'undefined') return
  fetch('/api/guide', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'seen', step }), keepalive: true })
    .then(response => { if (response.ok) guideChanged() })
    .catch(() => {})
}
