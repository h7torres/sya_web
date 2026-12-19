import {createHash} from 'node:crypto'
import {createReadStream, existsSync, readdirSync} from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {getCliClient} from 'sanity/cli'
import captions from '../../src/data/gallery/captions.js'
import groups from '../../src/data/gallery/groups.js'
import sets from '../../src/data/gallery/sets.js'

const UPLOAD = process.env.UPLOAD === 'yes'
const ASSETS = path.resolve(process.cwd(), '../src/assets')
const IS_IMAGE = /\.(jpe?g|png|webp)$/i

const list = (dir) =>
  existsSync(dir) ? readdirSync(dir, {withFileTypes: true}) : []
const imagesIn = (dir) =>
  list(dir)
    .filter((f) => f.isFile() && IS_IMAGE.test(f.name))
    .map((f) => f.name)
    .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}))
const foldersIn = (dir) =>
  list(dir).filter((f) => f.isDirectory()).map((f) => f.name)

// Accented letters can be stored two ways on a Mac, so compare them safely
const lookup = (data, name) => {
  const key = Object.keys(data).find((k) => k.normalize() === name.normalize())
  return key ? data[key] : undefined
}
const asObject = (value, field) =>
  typeof value === 'string' ? {[field]: value} : value || {}
const titleCase = (text) => {
  const spaced = text.replace(/[-_]/g, ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}
const findYear = (text) => {
  const match = (text || '').match(/\b(19|20)\d{2}\b/)
  return match ? Number(match[0]) : undefined
}
const findDecade = (...texts) => {
  for (const text of texts) {
    const match = (text || '').match(/(19|20)\d{2}/)
    if (match) return Math.floor(Number(match[0]) / 10) * 10
  }
}
const makeId = (type, key) =>
  `${type}-${createHash('sha1').update(key.normalize()).digest('hex').slice(0, 20)}`

const items = []

// Single photos
const gallery = path.join(ASSETS, 'gallery')
for (const name of imagesIn(gallery)) {
  const key = name.replace(IS_IMAGE, '')
  const entry = asObject(lookup(captions, key), 'caption')
  const title = entry.caption || titleCase(key)
  items.push({
    id: makeId('photo', key),
    files: [path.join(gallery, name)],
    fields: {
      title,
      sourceKey: key,
      tags: entry.tags || [],
      year: entry.decade ? undefined : findYear(title),
      decade: entry.decade || findDecade(title, key),
    },
  })
}

// Photos in group folders
const SKIP = ["McDonald's-Memorial-Shoveling", 'A-Park-Full-of-People-1985']
for (const folder of foldersIn(gallery)) {
  if (SKIP.includes(folder)) continue
  const meta = asObject(lookup(groups, folder), 'title')
  const groupTitle = meta.title || titleCase(folder)
  for (const name of imagesIn(path.join(gallery, folder))) {
    const key = `${folder}/${name.replace(IS_IMAGE, '')}`
    const entry = asObject(lookup(captions, key), 'caption')
    items.push({
      id: makeId('photo', key),
      files: [path.join(gallery, folder, name)],
      fields: {
        title: entry.caption || groupTitle,
        group: folder,
        sourceKey: key,
        tags: entry.tags || meta.tags || [],
        decade:
          entry.decade || meta.decade || findDecade(entry.caption, groupTitle, folder),
      },
    })
  }
}

// Multi-page documents
const setsDir = path.join(ASSETS, 'gallery-sets')
for (const folder of foldersIn(setsDir)) {
  const files = imagesIn(path.join(setsDir, folder))
  if (files.length === 0) continue
  const meta = lookup(sets, folder) || {}
  const title = meta.title || titleCase(folder)
  items.push({
    id: makeId('set', folder),
    files: files.map((name) => path.join(setsDir, folder, name)),
    isSet: true,
    fields: {
      title,
      sourceKey: `set-${folder}`,
      credit: meta.credit,
      tags: meta.tags || [],
      year: meta.decade ? undefined : findYear(title) || findYear(meta.credit),
      decade: meta.decade || findDecade(title, meta.credit, folder),
    },
  })
}

// Use the full-size original when there is one in archive-master
const MASTER = path.resolve(process.cwd(), '../archive-master')
const IS_ORIGINAL = /\.(jpe?g|png|webp|tiff?)$/i
const baseName = (name) => name.replace(IS_ORIGINAL, '').normalize().toLowerCase()
const originals = new Map()
const missing = []
for (const file of items.flatMap((item) => item.files)) {
  const [top, ...folders] = path.relative(ASSETS, file).split(path.sep)
  const name = folders.pop()
  const type =
    top === 'gallery-sets' ? 'documents' : folders.length ? 'groups' : 'standalone'
  const dir = path.join(MASTER, type, ...folders)
  const match = list(dir).find(
    (f) => f.isFile() && IS_ORIGINAL.test(f.name) && baseName(f.name) === baseName(name)
  )
  if (match) originals.set(file, path.join(dir, match.name))
  else missing.push(path.join(type, ...folders, name))
}
console.log(`Originals found: ${originals.size}. Using compressed copies: ${missing.length}`)
if (missing.length) console.log(`No original for:\n  ${missing.join('\n  ')}\n`)

const fileCount = items.reduce((sum, item) => sum + item.files.length, 0)
console.log(`Found ${items.length} items (${fileCount} image files)\n`)

if (!UPLOAD) {
  for (const {fields, files} of items) {
    const when = fields.year || (fields.decade ? `${fields.decade}s` : 'no date')
    const tags = fields.tags.join(', ') || 'NO CATEGORY'
    console.log(`${fields.title} | ${when} | ${tags} | ${files.length} file(s)`)
  }
  console.log('\nPreview only. Nothing was uploaded.')
} else {
  const client = getCliClient({apiVersion: '2026-12-01'})
  const done = new Set(await client.fetch('*[_type == "libraryItem"]._id'))
  const upload = async (file) => {
        const original = originals.get(file)
    const source = original
      ? await sharp(original).rotate().jpeg({quality: 95}).toBuffer()
      : createReadStream(file)
    const asset = await client.assets.upload('image', source, {
      filename: path.basename(file),
    })
    return {_type: 'image', asset: {_type: 'reference', _ref: asset._id}}
  }

  let added = 0
  let skipped = 0
  const failed = []
  for (const [i, item] of items.entries()) {
    const label = `[${i + 1}/${items.length}] ${item.fields.title}`
    if (done.has(item.id)) {
      skipped++
      continue
    }
    try {
      const images = []
      for (const file of item.files) images.push(await upload(file))
      await client.createIfNotExists({
        _id: item.id,
        _type: 'libraryItem',
        ...item.fields,
        image: images[0],
        ...(item.isSet && {
          pages: images.map((image, n) => ({...image, _key: `page-${n + 1}`})),
        }),
      })
      added++
      console.log(`${label} - done`)
    } catch (error) {
      failed.push(item.fields.sourceKey)
      console.log(`${label} - FAILED: ${error.message}`)
    }
  }
  console.log(`\nAdded ${added}, skipped ${skipped}, failed ${failed.length}`)
  if (failed.length) console.log('Run the same command again to retry the failed ones.')
}