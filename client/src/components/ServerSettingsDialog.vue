<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useServersStore } from '@/stores/servers'
import { ROLE_LABELS } from '@/utils/format'
import BaseModal from './BaseModal.vue'
import FormField from './FormField.vue'

const emit = defineEmits(['close'])
const auth = useAuthStore()
const store = useServersStore()
const router = useRouter()

// Lokalna kopia nazwy - nie zmieniamy stanu store'a, dopóki API nie potwierdzi
const name = ref(store.current.name)
const nameError = ref('')
const error = ref('')
const isSaving = ref(false)

async function run(action) {
  error.value = ''
  isSaving.value = true
  try {
    await action()
  } catch (err) {
    error.value = err.message
  } finally {
    isSaving.value = false
  }
}

function rename() {
  const value = name.value.trim()
  nameError.value = value.length < 2 || value.length > 50 ? 'Od 2 do 50 znaków' : ''
  if (nameError.value) return
  run(async () => {
    await store.renameServer(value)
    emit('close')
  })
}

function leave() {
  if (!window.confirm(`Opuścić serwer „${store.current.name}”?`)) return
  run(async () => {
    await store.leaveServer(auth.user.id)
    router.replace({ name: 'home' })
  })
}

function remove() {
  if (!window.confirm(`Usunąć serwer „${store.current.name}” razem z kanałami i wiadomościami? Tej operacji nie można cofnąć.`)) return
  run(async () => {
    await store.deleteServer()
    router.replace({ name: 'home' })
  })
}
</script>

<template>
  <BaseModal title="Ustawienia serwera" @close="emit('close')">
    <p class="muted">Twoja rola: <strong>{{ ROLE_LABELS[store.current.role] }}</strong></p>

    <form v-if="store.canManage" class="form" novalidate @submit.prevent="rename">
      <FormField label="Nazwa serwera" for-id="server-rename" :error="nameError">
        <input id="server-rename" v-model="name" class="input" maxlength="50" :aria-invalid="!!nameError" />
      </FormField>
      <div class="form-actions">
        <button type="submit" class="btn btn-primary" :disabled="isSaving || name.trim() === store.current.name">Zapisz nazwę</button>
      </div>
    </form>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>

    <section class="danger-zone">
      <h3>Strefa zagrożenia</h3>
      <button v-if="store.isOwner" type="button" class="btn btn-danger" :disabled="isSaving" @click="remove">Usuń serwer</button>
      <button v-else type="button" class="btn btn-danger" :disabled="isSaving" @click="leave">Opuść serwer</button>
    </section>
  </BaseModal>
</template>

<style scoped>
.danger-zone {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}

.danger-zone h3 {
  color: var(--danger-hover);
  font-size: 0.9rem;
}

.alert {
  margin-top: 1rem;
}
</style>
