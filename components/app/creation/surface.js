'use client'

// What the Posts & stories components call what an idea makes: a post (4:5) or a story (9:16).
// `unit` is one page of it: a slide of a post, a frame of a story. A story has no caption.
const WORDS = {
  post: { noun: 'post', Noun: 'Post', plural: 'posts', single: 'Single post', several: 'Carousel', unit: 'slide', Unit: 'Slide', caption: true },
  story: { noun: 'story', Noun: 'Story', plural: 'stories', single: 'One frame', several: 'Several frames', unit: 'frame', Unit: 'Frame', caption: false },
}

// What an idea is: a story when it was made as one (the composer's Make setting), else a post. Older ideas are posts.
export const surfaceOf = idea => (idea?.surface === 'story' ? 'story' : 'post')
export const surfaceWords = surface => WORDS[surface] || WORDS.post
/** The words for one idea: "Story ready" for a story, "Post ready" for a post. */
export const wordsFor = idea => surfaceWords(surfaceOf(idea))
/** What an idea makes, in a few words: "Carousel", "Single post", "Story · One frame", "Story · Several frames". */
export function formatLabel(idea) {
  const w = wordsFor(idea)
  const kind = idea?.format === 'carousel' ? w.several : w.single
  return surfaceOf(idea) === 'story' ? `Story · ${kind}` : kind
}
