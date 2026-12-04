<script setup>
import { nextTick, onMounted, useTemplateRef, watch } from 'vue'
import MessageItem from './MessageItem.vue'

const props = defineProps({
  messages: { type: Array, required: true },
  currentUserId: { type: String, required: true },
  // Admin/owner w kanale może usuwać cudze wiadomości (w rozmowach prywatnych - nie)
  canModerate: { type: Boolean, default: false },
  hasMore: { type: Boolean, default: false },
  isLoadingOlder: { type: Boolean, default: false },
})
const emit = defineEmits(['load-older', 'edit', 'delete'])

const list = useTemplateRef('list')

const GROUP_WINDOW_MS = 5 * 60 * 1000
// Kolejne wiadomości tego samego autora w ciągu 5 minut - bez powtarzania nagłówka
function isCompact(index) {
  const prev = props.messages[index - 1]
  const message = props.messages[index]
  return Boolean(prev)
    && prev.authorId === message.authorId
    && new Date(message.createdAt) - new Date(prev.createdAt) < GROUP_WINDOW_MS
}

const isMine = (message) => message.authorId === props.currentUserId

function scrollToBottom() {
  if (list.value) list.value.scrollTop = list.value.scrollHeight
}

onMounted(scrollToBottom)

// Nowa wiadomość na końcu -> przewijamy na dół.
// Starsze dopisane na początku -> zachowujemy miejsce, które czyta użytkownik.
// flush: 'pre' - callback przed aktualizacją DOM, więc znamy starą wysokość listy.
watch(
  () => [props.messages[0]?.id, props.messages.at(-1)?.id],
  async ([first, last], [oldFirst, oldLast]) => {
    const el = list.value
    if (!el) return
    const oldHeight = el.scrollHeight
    const oldTop = el.scrollTop
    await nextTick()
    if (last !== oldLast) scrollToBottom()
    else if (first !== oldFirst) el.scrollTop = el.scrollHeight - oldHeight + oldTop
  },
  { flush: 'pre' },
)
</script>

<template>
  <div ref="list" class="message-list">
    <div class="top">
      <button v-if="hasMore" type="button" class="btn btn-sm" :disabled="isLoadingOlder" @click="emit('load-older')">
        {{ isLoadingOlder ? 'Ładowanie…' : 'Załaduj starsze wiadomości' }}
      </button>
      <p v-else-if="messages.length" class="muted start">To początek rozmowy.</p>
    </div>

    <MessageItem
      v-for="(message, index) in messages"
      :key="message.id"
      :message="message"
      :compact="isCompact(index)"
      :can-edit="isMine(message)"
      :can-delete="isMine(message) || canModerate"
      @edit="(id, content) => emit('edit', id, content)"
      @delete="(id) => emit('delete', id)"
    />
  </div>
</template>

<style scoped>
.message-list {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 1rem;
}

.top {
  display: flex;
  justify-content: center;
  padding: 1rem;
}

.start {
  margin: 0;
  font-size: 0.85rem;
}
</style>
