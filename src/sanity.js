import {createClient} from '@sanity/client'
import {createImageUrlBuilder} from '@sanity/image-url'

export const client = createClient({
  projectId: 'b4ulj1s2',
  dataset: 'production',
  apiVersion: '2026-12-01',
  useCdn: true,
})

const builder = createImageUrlBuilder(client)
export const urlFor = (image) => builder.image(image)