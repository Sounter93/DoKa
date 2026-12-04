<script setup>
import { computed, ref } from 'vue'
import { displayName, formatDateTime, formatMessageTime, formatSize } from '@/utils/format'
import UserAvatar from './UserAvatar.vue'

const props = defineProps({
  message: { type: Object, required: true },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  // Kolejna wiadomość tego samego autora - bez awatara i nagłówka
  compact: { type: Boolean, default: false },
})
const emit = defineEmits(['edit', 'delete'])

// Edycja na lokalnej kopii treści (props są tylko do odczytu)
const isEditing = ref(false)
const draft = ref('')

function startEdit() {
  draft.value = props.message.content
  isEditing.value = true
}

function saveEdit() {
  const content = draft.value.trim()
  if (!content) return
  if (content !== props.message.content) emit('edit', props.message.id, content)
  isEditing.value = false
}

function confirmDelete() {
  if (window.confirm('Usunąć tę wiadomość?')) emit('delete', props.message.id)
}

const images = computed(() => props.message.attachments.filter((a) => a.mimeType.startsWith('image/')))
const files = computed(() => props.message.attachments.filter((a) => !a.mimeType.startsWith('image/')))
</script>

<template>
  <article class="message" :class="{ compact }">
    <div class="gutter">
      <UserAvatar v-if="!compact" :user="message.author" :size="38" />
      <time v-else class="hover-time" :datetime="message.createdAt">{{ formatMessageTime(message.createdAt) }}</time>
    </div>

    <div class="body">
      <header v-if="!compact" class="meta">
        <strong class="author" :title="`@${message.author.username}`">{{ displayName(message.author) }}</strong>
        <time :datetime="message.createdAt" :title="formatDateTime(message.createdAt)">{{ formatMessageTime(message.createdAt) }}</time>
      </header>

      <form v-if="isEditing" class="edit" @submit.prevent="saveEdit">
        <textarea
          v-model="draft"
          class="textarea"
          rows="2"
          maxlength="2000"
          aria-label="Edycja wiadomości"
          autofocus
          @keydown.enter.exact.prevent="saveEdit"
          @keydown.esc="isEditing = false"
        ></textarea>
        <p class="edit-hint muted">Enter - zapisz · Esc - anuluj</p>
      </form>
      <!-- Treść zawsze przez {{ }} (tekst escapowany), nigdy v-html - ochrona przed XSS -->
      <p v-else-if="message.content" class="content">
        {{ message.content }}<span v-if="message.editedAt" class="edited" :title="formatDateTime(message.editedAt)"> (edytowano)</span>
      </p>

      <div v-if="images.length" class="images">
        <a v-for="image in images" :key="image.id" :href="image.url" target="_blank" rel="noopener">
          <img :src="image.url" :alt="image.name" loading="lazy" />
        </a>
      </div>
      <ul v-if="files.length" class="files">
        <li v-for="file in files" :key="file.id">
          <a :href="file.url" :download="file.name" target="_blank" rel="noopener">📄 {{ file.name }}</a>
          <span class="muted"> · {{ formatSize(file.size) }}</span>
        </li>
      </ul>
    </div>

    <div v-if="(canEdit || canDelete) && !isEditing" class="toolbar">
      <button v-if="canEdit" type="button" class="btn btn-icon" title="Edytuj" @click="startEdit">✎</button>
      <button v-if="canDelete" type="button" class="btn btn-icon" title="Usuń" @click="confirmDelete">🗑</button>
    </div>
  </article>
</template>

<style scoped>
.message {
  position: relative;
  display: flex;
  gap: 0.75rem;
  padding: 0.35rem 1rem;
  margin-top: 0.6rem;
}

.message.compact {
  margin-top: 0;
  padding-top: 0.1rem;
  padding-bottom: 0.1rem;
}

.message:hover {
  background: rgb(255 255 255 / 0.03);
}

.gutter {
  width: 38px;
  flex-shrink: 0;
}

.hover-time {
  display: none;
  color: var(--text-faint);
  font-size: 0.7rem;
  line-height: 1.6rem;
}

.message:hover .hover-time {
  display: block;
}

.body {
  flex: 1;
  min-width: 0;
}

.meta {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
}

.meta time {
  color: var(--text-faint);
  font-size: 0.75rem;
}

.content {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.edited {
  color: var(--text-faint);
  font-size: 0.75rem;
}

.edit-hint {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
}

.images {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.35rem;
}

.images img {
  display: block;
  max-width: min(360px, 100%);
  max-height: 280px;
  border-radius: var(--radius);
  object-fit: contain;
  background: var(--bg-app);
}

.files {
  margin: 0.35rem 0 0;
  padding: 0;
  list-style: none;
}

.toolbar {
  position: absolute;
  top: -0.6rem;
  right: 1rem;
  display: none;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-elevated);
}

.message:hover .toolbar,
.toolbar:focus-within {
  display: flex;
}
</style>
