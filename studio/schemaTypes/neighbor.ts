import {defineArrayMember, defineField, defineType} from 'sanity'

export const neighbor = defineType({
  name: 'neighbor',
  title: 'Neighbor',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Page link',
      description: 'Click Generate. Changing this later breaks shared links.',
      type: 'slug',
      options: {source: 'name'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'photo',
      title: 'Photo',
      description: 'Drag the circle over their face so it stays in frame',
      type: 'image',
      options: {hotspot: true},
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'role', title: 'Role', type: 'string'}),
    defineField({name: 'bio', title: 'Bio', type: 'text', rows: 8}),
    defineField({
      name: 'interview',
      title: 'Interview link',
      description: 'A YouTube link. Leave empty to show "coming soon".',
      type: 'url',
    }),
    defineField({
      name: 'contributions',
      title: 'Links to their work',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'link',
          type: 'object',
          fields: [
            defineField({
              name: 'label',
              title: 'Label',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'type',
              title: 'Type',
              description: 'For example, External site',
              type: 'string',
            }),
            defineField({
              name: 'url',
              title: 'Link',
              type: 'url',
              validation: (rule) => rule.required(),
            }),
          ],
        }),
      ],
    }),
  ],
  preview: {
    select: {title: 'name', subtitle: 'role', media: 'photo'},
  },
})