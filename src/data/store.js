import { useSyncExternalStore } from 'react'
import { client } from '../sanity.js'

// Loads one Sanity query for the whole site. It shows the copy saved from
// the visitor's last visit right away, then updates it in the background.
export function createStore(query, build) {
  const key = `sya:${query}`
  const listeners = new Set()
  let saved = null
  let state = { ...build([]), ready: false, failed: false }
  let request = null

  try {
    const text = localStorage.getItem(key)
    if (text) {
      state = { ...build(JSON.parse(text)), ready: true, failed: false }
      saved = text
    }
  } catch {
    // Nothing saved yet, or the browser blocks storage
  }

  function update(next) {
    state = next
    listeners.forEach((listener) => listener())
  }

  function load() {
    if (request) return
    request = client
      .fetch(query)
      .then((docs) => {
        const text = JSON.stringify(docs)
        if (text === saved) return
        update({ ...build(docs), ready: true, failed: false })
        saved = text
        try {
          localStorage.setItem(key, text)
        } catch {
          // Storage is full or blocked, so it just loads again next time
        }
      })
      .catch((error) => {
        console.error(error)
        request = null
        if (!state.ready) update({ ...state, ready: true, failed: true })
      })
  }

  function subscribe(listener) {
    listeners.add(listener)
    load()
    return () => listeners.delete(listener)
  }

  const getState = () => state

  return { load, useStore: () => useSyncExternalStore(subscribe, getState) }
}