<script setup>
import { computed, ref, useTemplateRef } from 'vue'
import { formatSize } from '@/utils/format'

// Treść i wybrane pliki trzyma rodzic (v-model:content, v-model:files) - po wysłaniu sam je czyści
const content = defineModel('content', { type: String, required: true })
const files = defineModel('files', { type: Array, required: true })

defineProps({
  placeholder: { type: String, default: 'Napisz wiadomość…' },
  isSending: { type: Boolean, default: false },
})
const emit = defineEmits(['submit'])

// Te same limity co w API (POST /api/attachments)
const MAX_SIZE = 5 * 1024 * 1024
const MAX_FILES = 10
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf', 'text/plain']
const ACCEPT = ALLOWED_TYPES.join(',')

const fileInput = useTemplateRef('fileInput')
const fileError = ref('')

const canSend = computed(() => content.value.trim().length > 0 || files.value.length > 0)

function onFilesSelected(event) {
  fileError.value = ''
  const selected = [...event.target.files]
  const rejected = selected.filter((f) => f.size > MAX_SIZE || !ALLOWED_TYPES.includes(f.type))
  if (rejected.length) {
    fileError.value = `Pominięto: ${rejected.map((f) => f.name).join(', ')} (max. 5 MB; png, jpg, gif, webp, pdf, txt)`
  }
  const accepted = selected.filter((f) => !rejected.includes(f))
  files.value = [...files.value, ...accepted].slice(0, MAX_FILES)
  event.target.value = '' // ten sam plik można wybrać ponownie
}

function removeFile(index) {
  files.value = files.value.filter((_, i) => i !== index)
}

function submit() {
  if (canSend.value) emit('submit')
}
</script>

<template>
  <form class="composer" @submit.prevent="submit">
    <ul v-if="files.length" class="chips">
      <li v-for="(file, index) in files" :key="`${file.name}-${file.size}-${file.lastModified}`" class="chip">
        {{ file.name }} <span class="muted">({{ formatSize(file.size) }})</span>
        <button type="button" class="btn btn-icon" :aria-label="`Usuń ${file.name}`" @click="removeFile(index)">✕</button>
      </li>
    </ul>
    <p v-if="fileError" class="file-error" role="alert">{{ fileError }}</p>

    <div class="row">
      <button type="button" class="btn btn-icon attach" title="Dodaj plik" :disabled="isSending" @click="fileInput.click()">📎</button>
      <input ref="fileInput" type="file" class="sr-only" multiple :accept="ACCEPT" tabindex="-1" @change="onFilesSelected" />
      <textarea
        v-model="content"
        class="textarea"
        rows="1"
        maxlength="2000"
        :placeholder="placeholder"
        :aria-label="placeholder"
        @keydown.enter.exact.prevent="submit"
      ></textarea>
      <button type="submit" class="btn btn-primary" :disabled="!canSend || isSending">
        {{ isSending ? '…' : 'Wyślij' }}
      </button>
    </div>
    <p class="hint muted">Enter - wyślij · Shift+Enter - nowa linia</p>
  </form>
</template>

<style scoped>
.composer {
  padding: 0 1rem 0.5rem;
}

.row {
  display: flex;
  align-items: flex-end;
  gap: 0.5rem;
  padding: 0.4rem;
  border-radius: var(--radius-lg);
  background: var(--bg-elevated);
}

.row .textarea {
  min-height: 2.4em;
  max-height: 10em;
  border: 0;
  background: transparent;
  resize: none;
  field-sizing: content; /* pole rośnie z treścią (nowe przeglądarki) */
}

.row .textarea:focus {
  outline: none;
}

.attach {
  font-size: 1.15rem;
  align-self: center;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0 0 0.4rem;
  padding: 0;
  list-style: none;
}

.chip {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.15rem 0.2rem 0.15rem 0.6rem;
  border-radius: 999px;
  background: var(--bg-active);
  font-size: 0.85rem;
}

.file-error {
  margin: 0 0 0.4rem;
  color: var(--danger-hover);
  font-size: 0.85rem;
}

.hint {
  margin: 0.25rem 0 0 0.25rem;
  font-size: 0.72rem;
}
</style>
