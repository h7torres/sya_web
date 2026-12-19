import { useState, useEffect } from 'react'
import { client, urlFor } from '../../sanity.js'
import groupMeta from './groups.js'

const QUERY = `*[_type == "libraryItem" && defined(image.asset)]{
  _id, title, image, year, decade, location, story, credit, tags,
  group, sourceKey, pages,
  "ratio": image.asset->metadata.dimensions.aspectRatio
}`

const large = (image) => urlFor(image).width(1400).fit('max').auto('format').url()
const small = (image) => urlFor(image).width(700).fit('max').auto('format').url()

function titleCase(text) {
  const spaced = text.replace(/[-_]/g, ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

// Height divided by width, adjusted if the photo was cropped in the Studio
function getAspect({ ratio, image }) {
  if (!ratio) return null
  const { top = 0, bottom = 0, left = 0, right = 0 } = image.crop || {}
  return (1 - top - bottom) / (ratio * (1 - left - right))
}

function toItem(doc) {
  const key = doc.sourceKey || `sanity-${doc._id}`
  const isSet = Boolean(doc.pages?.length)
  const meta = doc.group ? groupMeta[doc.group] : null
  const groupTitle = doc.group
    ? (typeof meta === 'string' ? meta : meta?.title) || titleCase(doc.group)
    : null

  return {
    id: doc._id,
    key,
    src: large(doc.image),
    thumb: small(doc.image),
    aspect: getAspect(doc),
    caption: doc.title || '',
    alt: doc.image.alt,
    credit: doc.credit || null,
    location: doc.location || null,
    story: doc.story || null,
    tags: doc.tags || [],
    decade: doc.year ? Math.floor(doc.year / 10) * 10 : doc.decade || null,
    group: isSet ? key : doc.group || `single-${doc._id}`,
    groupTitle: isSet ? doc.title : groupTitle,
    isCollectionGroup: !isSet && Boolean(doc.group) && meta?.isCollection !== false,
    isSet,
    images: isSet
      ? doc.pages
          .filter((page) => page.asset)
          .map((page, i) => ({
            id: `${doc._id}-${i}`,
            src: large(page),
            thumb: small(page),
            caption: doc.title,
            location: doc.location,
            story: doc.story,
          }))
      : [],
  }
}

function buildGallery(docs) {
  const allItems = docs
    .map(toItem)
    .sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }))
  return {
    allItems,
    flatImages: allItems.filter((item) => !item.isSet),
    setCovers: allItems.filter((item) => item.isSet),
    ready: true,
    failed: false,
  }
}

const EMPTY = {
  allItems: [],
  flatImages: [],
  setCovers: [],
  ready: false,
  failed: false,
}

// Fetched once, then shared by every page
let loaded = null
let request = null

export function useGallery() {
  const [gallery, setGallery] = useState(loaded || EMPTY)

  useEffect(() => {
    if (loaded) return
    let active = true

    if (!request) request = client.fetch(QUERY).then(buildGallery)
    request
      .then((result) => {
        loaded = result
        if (active) setGallery(result)
      })
      .catch((error) => {
        console.error(error)
        request = null
        if (active) setGallery({ ...EMPTY, ready: true, failed: true })
      })

    return () => {
      active = false
    }
  }, [])

  return gallery
}

export function shuffle(array) {
  const result = [...array]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}