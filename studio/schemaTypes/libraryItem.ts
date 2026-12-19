import {defineField, defineType} from 'sanity'

export const libraryItem = defineType({
  name: 'libraryItem',
  title: 'Library item',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'image',
      title: 'Photo',
      type: 'image',
      options: {hotspot: true},
      validation: (rule) => rule.required(),
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          description: 'Describe the photo for people who cannot see it',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'year',
      title: 'Year',
      description: 'Best guess is fine',
      type: 'number',
    }),
    defineField({name: 'location', title: 'Location', type: 'string'}),
    defineField({name: 'story', title: 'Story', type: 'text', rows: 5}),
    defineField({name: 'credit', title: 'Photo credit', type: 'string'}),
    defineField({
      name: 'tags',
      title: 'Categories',
      type: 'array',
      of: [{type: 'string'}],
      options: {
        list: [        
            'Arts and Culture',
            'Border',
            'Changing San Ysidro',
            'Community Celebrations',
            'Education',
            'People',
            'Urban Development',
        ],
      },
    }),
        defineField({
      name: 'decade',
      title: 'Decade',
      description: 'Only needed if the year is unknown, e.g. 1980',
      type: 'number',
    }),
    defineField({
      name: 'pages',
      title: 'Pages',
      description: 'Only for multi-page documents, in reading order',
      type: 'array',
      of: [{type: 'image'}],
    }),
    defineField({
      name: 'group',
      title: 'Group',
      description: 'Photos with the same group open together',
      type: 'string',
    }),
    defineField({
      name: 'sourceKey',
      title: 'Original file',
      type: 'string',
      readOnly: true,
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'location', media: 'image'},
  },
})