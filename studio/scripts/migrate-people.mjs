import {existsSync, readdirSync, readFileSync} from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {getCliClient} from 'sanity/cli'
import collectionMeta from '../../src/data/collections/meta.js'

const UPLOAD = process.env.UPLOAD === 'yes'
const ROOT = path.resolve(process.cwd(), '..')
const IS_IMAGE = /\.(jpe?g|png|webp|tiff?)$/i

const imagesIn = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((name) => IS_IMAGE.test(name)) : []
const findImage = (dir, base) => {
  const match = imagesIn(dir).find((name) => name.replace(IS_IMAGE, '') === base)
  return match && path.join(dir, match)
}

// Neighbors: anyone with a photo is published, everyone else is a draft
const neighborDir = path.join(ROOT, 'src/data/neighbors')
const neighbors = []
for (const file of readdirSync(neighborDir)) {
  if (!file.endsWith('.js') || ['index.js', 'published.js'].includes(file)) continue

  // Swap the photo import for its filename so the file can be read here
  const code = readFileSync(path.join(neighborDir, file), 'utf8').replace(
    /^import photo from ['"].*\/(.+)\.\w+['"];?/m,
    "const photo = '$1'"
  )
  const {default: person} = await import(
    `data:text/javascript;charset=utf-8,${encodeURIComponent(code)}`
  )

  const hasLink = /^https?:/.test(person.interview || '')
  neighbors.push({
    id: person.id,
    photo:
      person.photo &&
      (findImage(path.join(ROOT, 'archive-master/covers'), person.photo) ||
        findImage(path.join(ROOT, 'src/assets/neighbors'), person.photo)),
    fields: {
      name: person.name,
      slug: {_type: 'slug', current: person.id},
      role: person.role || undefined,
      // One bio was typed into the interview field by mistake
      bio: (person.bio || (hasLink ? '' : person.interview) || '').trim() || undefined,
      interview: hasLink ? person.interview : undefined,
      contributions: (person.contributions || []).map((item, i) => ({
        _key: `link-${i + 1}`,
        _type: 'link',
        ...item,
      })),
    },
  })
}

// Bernardo's Legacy: three pages were renamed, so point them to their originals
const RENAMED = {1: '5', 1.1: '2', b2: '1'}
const pagesDir = path.join(ROOT, "src/assets/collections/Bernardo's-Legacy")
const originalsDir = path.join(ROOT, 'archive-master/collections/Bernardos-Legacy.pdf')
const slug = 'bernardos-legacy'
const pages = imagesIn(pagesDir)
  .map((name) => name.replace(IS_IMAGE, ''))
  .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}))
  .map(
    (base) => findImage(originalsDir, RENAMED[base] || base) || findImage(pagesDir, base)
  )

const published = neighbors.filter((person) => person.photo)
const drafts = neighbors.filter((person) => !person.photo)
console.log(`Published neighbors (${published.length}):`)
published.forEach((person) => console.log(`  ${person.fields.name}`))
console.log(`\nDraft neighbors, hidden until they have a photo (${drafts.length}):`)
drafts.forEach((person) => console.log(`  ${person.fields.name}`))
console.log(`\nCollection: ${collectionMeta[slug].title} (${pages.length} pages)`)
console.log(
  `  from originals: ${pages.filter((file) => file.startsWith(originalsDir)).length}`
)

if (!UPLOAD) {
  console.log('\nPreview only. Nothing was uploaded.')
} else {
  const client = getCliClient({apiVersion: '2026-12-01'}).withConfig({
    perspective: 'raw',
    useCdn: false,
  })
  const ids = await client.fetch('*[_type in ["neighbor", "collection"]]._id')
  const done = new Set(ids.map((id) => id.replace(/^drafts\./, '')))
  const upload = async (file) => {
    const buffer = await sharp(file).rotate().jpeg({quality: 95}).toBuffer()
    const asset = await client.assets.upload('image', buffer, {
      filename: `${path.parse(file).name}.jpg`,
    })
    return {_type: 'image', asset: {_type: 'reference', _ref: asset._id}}
  }

  const jobs = neighbors.map((person) => ({
    id: `neighbor-${person.id}`,
    label: person.fields.name,
    build: async () => ({
      _id: `${person.photo ? '' : 'drafts.'}neighbor-${person.id}`,
      _type: 'neighbor',
      ...person.fields,
      ...(person.photo && {photo: await upload(person.photo)}),
    }),
  }))
  jobs.push({
    id: `collection-${slug}`,
    label: collectionMeta[slug].title,
    build: async () => {
      const images = []
      for (const [i, file] of pages.entries()) {
        images.push({...(await upload(file)), _key: `page-${i + 1}`})
        console.log(`  page ${i + 1} of ${pages.length}`)
      }
      return {
        _id: `collection-${slug}`,
        _type: 'collection',
        title: collectionMeta[slug].title,
        slug: {_type: 'slug', current: slug},
        description: collectionMeta[slug].description,
        date: collectionMeta[slug].date,
        pages: images,
      }
    },
  })

  let added = 0
  let skipped = 0
  let failed = 0
  for (const job of jobs) {
    if (done.has(job.id)) {
      skipped++
      continue
    }
    try {
      await client.createIfNotExists(await job.build())
      added++
      console.log(`${job.label} - done`)
    } catch (error) {
      failed++
      console.log(`${job.label} - FAILED: ${error.message}`)
    }
  }
  console.log(`\nAdded ${added}, skipped ${skipped}, failed ${failed}`)
  if (failed) console.log('Run the same command again to retry the failed ones.')
}