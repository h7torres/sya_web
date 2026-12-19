import {defineArrayMember, defineField, defineType} from 'sanity'

export const collection = defineType({
  name: 'collection',
  title: 'Collection',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Page link',
      description: 'Click Generate. Changing this later breaks shared links.',
      type: 'slug',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'description', title: 'Description', type: 'text', rows: 4}),
    defineField({name: 'date', title: 'Date', type: 'date'}),
    defineField({
      name: 'cover',
      title: 'Cover',
      description: 'Optional. The first page is used if this is empty.',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'pages',
      title: 'Pages',
      description: 'Drag to reorder. You can drop in many images at once.',
      type: 'array',
      of: [defineArrayMember({type: 'image'})],
      options: {layout: 'grid'},
      validation: (rule) => rule.required().min(1),
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'date', cover: 'cover', firstPage: 'pages.0'},
    prepare: ({title, subtitle, cover, firstPage}) => ({
      title,
      subtitle,
      media: cover || firstPage,
    }),
  },
})