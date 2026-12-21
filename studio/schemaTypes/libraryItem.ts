import {defineArrayMember, defineField, defineType} from 'sanity'

const THIS_YEAR = new Date().getFullYear()

export const libraryItem = defineType({
  name: 'libraryItem',
  title: 'Library item',
  type: 'document',
  groups: [
    {name: 'main', title: 'Main', default: true},
    {name: 'record', title: 'Source and people'},
    {name: 'document', title: 'Pages and text'},
  ],
  fields: [
    // Main
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      group: 'main',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'image',
      title: 'Photo',
      type: 'image',
      group: 'main',
      options: {hotspot: true},
      validation: (rule) => rule.required(),
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          description: 'Describe the photo for people who cannot see it',
          type: 'string',
          validation: (rule) => rule.required().warning('Add alt text when you can'),
        }),
      ],
    }),
    defineField({
      name: 'tags',
      title: 'Categories',
      type: 'array',
      group: 'main',
      of: [defineArrayMember({type: 'string'})],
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
      validation: (rule) => rule.required().warning('Add at least one category'),
    }),
    defineField({
      name: 'year',
      title: 'Year',
      description: 'Four digits, like 1975',
      type: 'number',
      group: 'main',
      validation: (rule) => rule.integer().min(1700).max(THIS_YEAR),
    }),
    defineField({
      name: 'decade',
      title: 'Decade',
      description: 'Only needed if the year is unknown, like 1980',
      type: 'number',
      group: 'main',
      validation: (rule) =>
        rule
          .integer()
          .min(1700)
          .max(THIS_YEAR)
          .custom((value) =>
            value === undefined || value % 10 === 0 ? true : 'Use a decade, like 1980'
          ),
    }),
    defineField({
      name: 'dateAccuracy',
      title: 'How sure is the date?',
      type: 'string',
      group: 'main',
      options: {
        list: [
          {title: 'Exact', value: 'exact'},
          {title: 'Approximate', value: 'approximate'},
          {title: 'Unknown', value: 'unknown'},
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
    }),
    defineField({name: 'location', title: 'Location', type: 'string', group: 'main'}),
    defineField({name: 'story', title: 'Story', type: 'text', rows: 5, group: 'main'}),

    // Source and people
    defineField({
      name: 'credit',
      title: 'Photo credit',
      description: 'Who took the photo or wrote the article. This shows on the site.',
      type: 'string',
      group: 'record',
    }),
    defineField({
      name: 'photographer',
      title: 'Photographer',
      description: 'Only if they have a Neighbor page',
      type: 'reference',
      to: [{type: 'neighbor'}],
      group: 'record',
    }),
    defineField({
      name: 'people',
      title: 'Neighbors pictured',
      description: 'Only people who have a Neighbor page',
      type: 'array',
      of: [defineArrayMember({type: 'reference', to: [{type: 'neighbor'}]})],
      group: 'record',
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: 'source',
      title: 'Source',
      description:
        'Where this came from, like a family collection, library or newspaper. Anyone could look this up, so leave out phone numbers, emails and addresses.',
      type: 'string',
      group: 'record',
    }),
    defineField({
      name: 'rights',
      title: 'Permission to share',
      type: 'string',
      group: 'record',
      options: {
        list: [
          'Permission given',
          'Public domain',
          'Copyrighted, used with credit',
          'Not sure yet',
        ],
      },
    }),

    // Pages and text
    defineField({
      name: 'pages',
      title: 'Pages',
      description: 'Only for multi-page documents, in reading order',
      type: 'array',
      of: [defineArrayMember({type: 'image'})],
      group: 'document',
    }),
    defineField({
      name: 'transcript',
      title: 'Full text',
      description: 'For articles and newsletters. Type or paste the words so they can be searched later.',
      type: 'text',
      rows: 12,
      group: 'document',
    }),
    defineField({
      name: 'group',
      title: 'Group',
      description: 'Photos with the same group open together',
      type: 'string',
      group: 'document',
    }),
    defineField({
      name: 'sourceKey',
      title: 'Original file',
      type: 'string',
      readOnly: true,
      group: 'document',
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'location', media: 'image'},
  },
})