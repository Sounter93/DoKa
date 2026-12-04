<script setup>
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useMessages } from '@/composables/useMessages'
import MessageList from './MessageList.vue'
import MessageInput from './MessageInput.vue'

// Wspólny panel czatu dla kanału i rozmowy prywatnej
const props = defineProps({
  target: { type: Object, required: true }, // { kind: 'channel' | 'conversation', id }
  title: { type: String, required: true },
  icon: { type: String, default: '#' },
  canModerate: { type: Boolean, default: false },
})
const emit = defineEmits(['sent'])

const auth = useAuthStore()
const search = ref('')
const {
  messages, isLoading, error, hasMore, isLoadingOlder, refresh, loadOlder, send, edit, remove,
} = useMessages(() => props.target, search)

// Wersja robocza wiadomości (v-model w MessageInput)
const draft = ref('')
const files = ref([])
const isSending = ref(false)
const actionError = ref('')

async function submit() {
  isSending.value = true
  actionError.value = ''
  try {
    await send({ content: draft.value, files: files.value })
    draft.value = ''
    files.value = []
    emit('sent')
  } catch (err) {
    actionError.value = err.fieldErrors?.content ?? err.message
  } finally {
    isSending.value = false
  }
}

async function run(action) {
  actionError.value = ''
  try {
    await action()
  } catch (err) {
    actionError.value = err.message
  }
}
</script>

<template>
  <section class="chat">
    <header class="panel-header">
      <span class="icon" aria-hidden="true">{{ icon }}</span>
      <h1>{{ title }}</h1>
      <input v-model="search" type="search" class="input search" placeholder="Szukaj w wiadomościach…" aria-label="Szukaj w wiadomościach" />
      <!-- Bez WebSocketu (etap 7) nowe wiadomości innych osób pobieramy ręcznie -->
      <button type="button" class="btn btn-icon" title="Odśwież wiadomości" :disabled="isLoading" @click="refresh">⟳</button>
    </header>

    <p v-if="search.trim()" class="search-info muted">Wyniki wyszukiwania: „{{ search.trim() }}”</p>
    <p v-if="error" class="alert banner" role="alert">
      {{ error }} <button type="button" class="btn btn-sm" @click="refresh">Spróbuj ponownie</button>
    </p>

    <p v-if="isLoading && messages.length === 0" class="state grow">Ładowanie wiadomości…</p>
    <p v-else-if="!error && messages.length === 0" class="state grow">
      {{ search.trim() ? 'Brak wiadomości pasujących do wyszukiwania.' : 'Brak wiadomości - napisz pierwszą!' }}
    </p>
    <MessageList
      v-else
      :messages="messages"
      :current-user-id="auth.user.id"
      :can-moderate="canModerate"
      :has-more="hasMore"
      :is-loading-older="isLoadingOlder"
      @load-older="loadOlder"
      @edit="(id, content) => run(() => edit(id, content))"
      @delete="(id) => run(() => remove(id))"
    />

    <p v-if="actionError" class="alert banner" role="alert">{{ actionError }}</p>
    <MessageInput
      v-model:content="draft"
      v-model:files="files"
      :placeholder="`Napisz do: ${title}`"
      :is-sending="isSending"
      @submit="submit"
    />
  </section>
</template>

<style scoped>
.chat {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.icon {
  color: var(--text-faint);
  font-size: 1.2rem;
}

.search {
  width: 220px;
  margin-left: auto;
  padding: 0.35em 0.6em;
  font-size: 0.9rem;
}

.search-info {
  margin: 0;
  padding: 0.4rem 1rem;
  font-size: 0.85rem;
  border-bottom: 1px solid var(--border);
}

.banner {
  margin: 0.5rem 1rem;
}

.state.grow {
  flex: 1;
}
</style>
