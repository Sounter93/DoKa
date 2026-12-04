<script setup>
import { ref } from 'vue'
import { useServersStore } from '@/stores/servers'
import BaseModal from './BaseModal.vue'
import FormField from './FormField.vue'

const emit = defineEmits(['close', 'added'])
const store = useServersStore()

const mode = ref('create') // 'create' | 'join'
const name = ref('')
const code = ref('')
const fieldError = ref('')
const error = ref('')
const isSaving = ref(false)

// Z linku http://.../invite/ABCD1234 bierzemy sam kod
function extractCode(value) {
  return value.trim().split('/').filter(Boolean).at(-1) ?? ''
}

function validate() {
  if (mode.value === 'create') {
    const length = name.value.trim().length
    if (length < 2 || length > 50) return 'Nazwa: od 2 do 50 znaków'
  } else if (!/^[A-Za-z0-9_-]{8}$/.test(extractCode(code.value))) {
    return 'Kod ma 8 znaków (litery, cyfry, _ lub -)'
  }
  return ''
}

async function submit() {
  fieldError.value = validate()
  error.value = ''
  if (fieldError.value) return

  isSaving.value = true
  try {
    const server = mode.value === 'create'
      ? await store.createServer(name.value.trim())
      : await store.joinByCode(extractCode(code.value))
    emit('added', server)
  } catch (err) {
    error.value = err.fieldErrors?.name ?? err.message
  } finally {
    isSaving.value = false
  }
}

function switchMode(value) {
  mode.value = value
  fieldError.value = ''
  error.value = ''
}
</script>

<template>
  <BaseModal title="Dodaj serwer" @close="emit('close')">
    <div class="tabs" role="tablist">
      <button type="button" role="tab" :aria-selected="mode === 'create'" :class="{ active: mode === 'create' }" @click="switchMode('create')">
        Utwórz nowy
      </button>
      <button type="button" role="tab" :aria-selected="mode === 'join'" :class="{ active: mode === 'join' }" @click="switchMode('join')">
        Dołącz kodem
      </button>
    </div>

    <form class="form" novalidate @submit.prevent="submit">
      <FormField v-if="mode === 'create'" label="Nazwa serwera" for-id="server-name" :error="fieldError">
        <input id="server-name" v-model="name" class="input" maxlength="50" autofocus :aria-invalid="!!fieldError" />
      </FormField>
      <FormField v-else label="Kod lub link zaproszenia" for-id="invite-code" :error="fieldError" hint="np. WITAJPB1">
        <input id="invite-code" v-model="code" class="input" autofocus :aria-invalid="!!fieldError" />
      </FormField>

      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <div class="form-actions">
        <button type="button" class="btn btn-ghost" @click="emit('close')">Anuluj</button>
        <button type="submit" class="btn btn-primary" :disabled="isSaving">
          {{ isSaving ? 'Zapisywanie…' : mode === 'create' ? 'Utwórz' : 'Dołącz' }}
        </button>
      </div>
    </form>
  </BaseModal>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 1rem;
  padding: 0.25rem;
  border-radius: var(--radius);
  background: var(--bg-app);
}

.tabs button {
  flex: 1;
  padding: 0.45em;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  cursor: pointer;
}

.tabs button.active {
  background: var(--bg-elevated);
  color: var(--text);
}
</style>
