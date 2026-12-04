<script setup>
import { ref, watch } from 'vue'

// Pola formularza kanału. Wartości trzyma rodzic (v-model:name, v-model:type),
// a komponent sprawdza je i zgłasza `submit`.
const name = defineModel('name', { type: String, required: true })
const type = defineModel('type', { type: String, default: 'text' })

defineProps({
  isEdit: { type: Boolean, default: false },
  isSaving: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
const emit = defineEmits(['submit', 'cancel'])

const nameError = ref('')

// Te same reguły co na backendzie: małe litery, cyfry i -, max. 32 znaki
function onSubmit() {
  const value = name.value.trim()
  if (!value || value.length > 32) nameError.value = 'Od 1 do 32 znaków'
  else if (!/^[a-z0-9-]+$/.test(value)) nameError.value = 'Tylko małe litery, cyfry i -'
  else nameError.value = ''

  if (!nameError.value) emit('submit')
}

// Podpowiedź: spacje zamieniamy na -, wielkie litery na małe
watch(name, (value) => {
  const normalized = value.toLowerCase().replace(/\s+/g, '-')
  if (normalized !== value) name.value = normalized
})
</script>

<template>
  <form class="form" novalidate @submit.prevent="onSubmit">
    <div class="field">
      <label for="channel-name">Nazwa kanału</label>
      <input
        id="channel-name"
        v-model="name"
        class="input"
        maxlength="32"
        placeholder="np. ogolny"
        autofocus
        :aria-invalid="!!nameError"
      />
      <p v-if="nameError" class="field-error">{{ nameError }}</p>
    </div>

    <fieldset v-if="!isEdit" class="field">
      <legend>Typ</legend>
      <label class="radio"><input v-model="type" type="radio" value="text" /> # Tekstowy</label>
      <label class="radio"><input v-model="type" type="radio" value="voice" /> 🔊 Głosowy</label>
    </fieldset>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>

    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="emit('cancel')">Anuluj</button>
      <button type="submit" class="btn btn-primary" :disabled="isSaving">
        {{ isSaving ? 'Zapisywanie…' : isEdit ? 'Zapisz' : 'Utwórz kanał' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  border: 0;
}

label,
legend {
  color: var(--text-muted);
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
}

legend {
  margin-bottom: 0.35rem;
}

.radio {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text);
  font-size: 0.95rem;
  font-weight: 400;
  text-transform: none;
}

.field-error {
  margin: 0;
  color: var(--danger-hover);
  font-size: 0.85rem;
}
</style>
