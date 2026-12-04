<script setup>
import { computed, ref } from 'vue'
import { useServersStore } from '@/stores/servers'
import { formatDateTime } from '@/utils/format'
import BaseModal from './BaseModal.vue'
import FormField from './FormField.vue'

const emit = defineEmits(['close'])
const store = useServersStore()

const expiresInHours = ref(24 * 7)
const maxUses = ref('')
const invite = ref(null)
const error = ref('')
const isSaving = ref(false)
const copied = ref(false)

const EXPIRY_OPTIONS = [
  { value: 1, label: '1 godzina' },
  { value: 24, label: '1 dzień' },
  { value: 24 * 7, label: '7 dni' },
  { value: 24 * 30, label: '30 dni' },
  { value: null, label: 'Bez limitu' },
]

const link = computed(() => invite.value && `${window.location.origin}/invite/${invite.value.code}`)

async function create() {
  error.value = ''
  copied.value = false
  isSaving.value = true
  try {
    invite.value = await store.createInvite({
      expiresInHours: expiresInHours.value,
      maxUses: maxUses.value === '' ? null : Number(maxUses.value),
    })
  } catch (err) {
    error.value = err.message
  } finally {
    isSaving.value = false
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
  } catch {
    error.value = 'Nie udało się skopiować - zaznacz link ręcznie'
  }
}
</script>

<template>
  <BaseModal :title="`Zaproś do: ${store.current.name}`" @close="emit('close')">
    <form class="form" @submit.prevent="create">
      <FormField label="Ważność" for-id="invite-expiry">
        <select id="invite-expiry" v-model="expiresInHours" class="select">
          <option v-for="option in EXPIRY_OPTIONS" :key="option.label" :value="option.value">{{ option.label }}</option>
        </select>
      </FormField>
      <FormField label="Maks. liczba użyć" for-id="invite-uses" hint="Puste = bez limitu">
        <input id="invite-uses" v-model="maxUses" type="number" min="1" max="1000" class="input" />
      </FormField>

      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <div v-if="invite" class="result">
        <p class="code">{{ invite.code }}</p>
        <div class="link-row">
          <input class="input" :value="link" readonly aria-label="Link z zaproszeniem" @focus="$event.target.select()" />
          <button type="button" class="btn" @click="copy">{{ copied ? 'Skopiowano ✓' : 'Kopiuj' }}</button>
        </div>
        <p class="muted small">
          {{ invite.expiresAt ? `Ważne do ${formatDateTime(invite.expiresAt)}` : 'Bez daty ważności' }}
          · {{ invite.maxUses ? `max. ${invite.maxUses} użyć` : 'bez limitu użyć' }}
        </p>
      </div>

      <div class="form-actions">
        <button type="button" class="btn btn-ghost" @click="emit('close')">Zamknij</button>
        <button type="submit" class="btn btn-primary" :disabled="isSaving">
          {{ isSaving ? 'Tworzenie…' : invite ? 'Nowy kod' : 'Utwórz kod' }}
        </button>
      </div>
    </form>
  </BaseModal>
</template>

<style scoped>
.result {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1rem;
  border-radius: var(--radius);
  background: var(--bg-app);
}

.code {
  margin: 0;
  font-family: ui-monospace, monospace;
  font-size: 1.5rem;
  letter-spacing: 0.15em;
  text-align: center;
}

.link-row {
  display: flex;
  gap: 0.5rem;
}

.small {
  margin: 0;
  font-size: 0.85rem;
}
</style>
