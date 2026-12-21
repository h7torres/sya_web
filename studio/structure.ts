import type {StructureBuilder, StructureResolver} from 'sanity/structure'

const TO_DO = [
  {title: 'Missing alt text', type: 'libraryItem', filter: '!defined(image.alt)'},
  {title: 'No category', type: 'libraryItem', filter: '!defined(tags[0])'},
  {
    title: 'No date',
    type: 'libraryItem',
    filter: '!defined(year) && !defined(decade) && dateAccuracy != "unknown"',
  },
  {title: 'No source', type: 'libraryItem', filter: '!defined(source)'},
  {
    title: 'Permission not confirmed',
    type: 'libraryItem',
    filter: '(!defined(rights) || rights == "Not sure yet")',
  },
  {
    title: 'Documents without full text',
    type: 'libraryItem',
    filter: 'defined(pages[0]) && !defined(transcript)',
  },
  {
    title: 'Neighbors without a photo',
    type: 'neighbor',
    filter: '!defined(photo.asset)',
  },
  {title: 'Neighbors without a bio', type: 'neighbor', filter: '!defined(bio)'},
]

const toDoList = (S: StructureBuilder, {title, type, filter}: (typeof TO_DO)[number]) =>
  S.listItem()
    .title(title)
    .id(title.toLowerCase().replace(/ /g, '-'))
    .child(
      S.documentList()
        .title(title)
        .schemaType(type)
        .apiVersion('2026-12-01')
        .filter(`_type == "${type}" && ${filter}`)
    )

export const structure: StructureResolver = (S) =>
  S.list()
    .title('San Ysidro Archive')
    .items([
      S.documentTypeListItem('libraryItem').title('Library'),
      S.documentTypeListItem('collection').title('Collections'),
      S.documentTypeListItem('neighbor').title('Neighbors'),
      S.divider(),
      S.listItem()
        .title('Needs work')
        .id('needs-work')
        .child(
          S.list()
            .title('Needs work')
            .items(TO_DO.map((item) => toDoList(S, item)))
        ),
    ])