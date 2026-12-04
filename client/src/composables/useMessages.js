import { onUnmounted, ref, toValue, watch } from 'vue'
import {
  createMessage, deleteMessage, listMessages, updateMessage, uploadAttachment,
} from '@/api/messages'

const PAGE_SIZE = 50

/**
 * Wiadomości kanału albo rozmowy prywatnej: lista (najnowsze na końcu), starsze strony
 * kursorem `before`, wyszukiwanie z debounce, wysyłanie z załącznikami, edycja i usuwanie.
 *
 * @param target getter/ref zwracający { kind: 'channel' | 'conversation', id } albo null
 * @param search ref z tekstem wyszukiwania
 */
export function useMessages(target, search) {
  const messages = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const hasMore = ref(false)
  const nextCursor = ref(null)
  const isLoadingOlder = ref(false)

  const query = () => toValue(search)?.trim() || undefined

  // Numer żądania - odpowiedź na starsze zapytanie (inny kanał, inne wyszukiwanie) jest pomijana
  let requestNo = 0

  // keep = true: odświeżenie bez czyszczenia listy (bez migania)
  async function load({ keep = false } = {}) {
    const current = ++requestNo
    const t = toValue(target)
    if (!keep) {
      messages.value = []
      hasMore.value = false
    }
    error.value = ''
    if (!t) return

    isLoading.value = true
    try {
      const { data, meta } = await listMessages(t, { limit: PAGE_SIZE, q: query() })
      if (current !== requestNo) return
      messages.value = data
      hasMore.value = meta.hasMore
      nextCursor.value = meta.nextCursor
    } catch (err) {
      if (current === requestNo) error.value = err.message
    } finally {
      if (current === requestNo) isLoading.value = false
    }
  }

  async function loadOlder() {
    const t = toValue(target)
    if (!t || !hasMore.value || isLoadingOlder.value) return
    const current = requestNo
    isLoadingOlder.value = true
    try {
      const { data, meta } = await listMessages(t, { limit: PAGE_SIZE, before: nextCursor.value, q: query() })
      if (current !== requestNo) return
      messages.value = [...data, ...messages.value]
      hasMore.value = meta.hasMore
      nextCursor.value = meta.nextCursor
    } catch (err) {
      error.value = err.message
    } finally {
      isLoadingOlder.value = false
    }
  }

  // Najpierw upload plików (równolegle), potem wiadomość z ich id
  async function send({ content, files = [] }) {
    const t = toValue(target)
    const attachments = await Promise.all(files.map((file) => uploadAttachment(file)))
    const message = await createMessage(t, {
      content: content.trim(),
      attachmentIds: attachments.map((a) => a.id),
    })
    // Przy aktywnym wyszukiwaniu nowa wiadomość może nie pasować do wyników
    if (!query()) messages.value = [...messages.value, message]
    return message
  }

  async function edit(id, content) {
    const updated = await updateMessage(id, { content })
    messages.value = messages.value.map((m) => (m.id === id ? { ...m, ...updated } : m))
  }

  async function remove(id) {
    await deleteMessage(id)
    messages.value = messages.value.filter((m) => m.id !== id)
  }

  // Zmiana kanału/rozmowy - od razu; zmiana wyszukiwania - po 300 ms przerwy w pisaniu
  watch(() => JSON.stringify(toValue(target)), () => load(), { immediate: true })

  let debounceTimer = null
  watch(() => toValue(search), () => {
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => load(), 300)
  })
  onUnmounted(() => clearTimeout(debounceTimer))

  return {
    messages, isLoading, error, hasMore, isLoadingOlder,
    refresh: () => load({ keep: true }), loadOlder, send, edit, remove,
  }
}
