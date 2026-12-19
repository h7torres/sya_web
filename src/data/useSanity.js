import { urlFor } from '../sanity.js'
import { createStore } from './store.js'
import { galleryStore } from './gallery/loadGallery.js'

// Neighbors

const NEIGHBORS = `*[_type == "neighbor" && defined(slug.current) && defined(photo.asset)]
  | order(lower(name) asc){
    "id": slug.current, name, role, bio, photo, interview, contributions
  }`

const toNeighbor = (doc) => ({
  ...doc,
  photo: urlFor(doc.photo).width(800).height(800).auto('format').url(),
})

const neighborStore = createStore(NEIGHBORS, (docs) => ({ data: docs.map(toNeighbor) }))
export const useNeighbors = neighborStore.useStore

// Collections

const COLLECTIONS = `*[_type == "collection" && defined(slug.current) && count(pages) > 0]
  | order(title asc){
    "slug": slug.current, title, description, date, cover, pages
  }`

const sized = (image, width) =>
  urlFor(image).width(width).fit('max').auto('format').url()

function toCollection(doc) {
  const images = doc.pages
    .filter((page) => page.asset)
    .map((page) => ({
      filename: page._key,
      src: sized(page, 1400),
      thumb: sized(page, 700),
      caption: doc.title,
    }))
  return {
    ...doc,
    images,
    cover: doc.cover?.asset ? sized(doc.cover, 1400) : images[0]?.src,
  }
}

const collectionStore = createStore(COLLECTIONS, (docs) => ({
  data: docs.map(toCollection),
}))
export const useCollections = collectionStore.useStore

// Lets old links like /collections/Bernardo's-Legacy keep working
const simplify = (slug) => slug.toLowerCase().replace(/[^a-z0-9-]/g, '')

export const findCollection = (collections, slug) =>
  collections.find((item) => simplify(item.slug) === simplify(slug)) || null

// Starts loading everything as soon as the site opens
export function preloadContent() {
  galleryStore.load()
  neighborStore.load()
  collectionStore.load()
}