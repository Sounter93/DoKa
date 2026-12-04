<script setup>
import { computed, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { formatDate, STATUS_LABELS } from '@/utils/format'
import AppSidebar from '@/components/AppSidebar.vue'
import FormField from '@/components/FormField.vue'
import UserAvatar from '@/components/UserAvatar.vue'

const auth = useAuthStore()

// Lokalna kopia danych profilu - store zmienia się dopiero po odpowiedzi API
const form = reactive({
  displayName: auth.user.displayName ?? '',
  avatarUrl: auth.user.avatarUrl ?? '',
  status: auth.user.status,
})
const errors = reactive({ displayName: '', avatarUrl: '' })
const error = ref('')
const saved = ref(false)
const isSaving = ref(false)

// Podgląd awatara na żywo
const preview = computed(() => ({ ...auth.user, displayName: form.displayName || auth.user.username, avatarUrl: form.avatarUrl || null }))

function validate() {
  const name = form.displayName.trim()
  errors.displayName = name.length < 1 || name.length > 50 ? 'Od 1 do 50 znaków' : ''
  errors.avatarUrl = form.avatarUrl && !/^https?:\/\/\S+$/.test(form.avatarUrl.trim()) ? 'Podaj adres http(s)' : ''
  return !errors.displayName && !errors.avatarUrl
}

async function submit() {
  error.value = ''
  saved.value = false
  if (!validate()) return

  isSaving.value = true
  try {
    await auth.updateProfile({
      displayName: form.displayName.trim(),
      avatarUrl: form.avatarUrl.trim() || null,
      status: form.status,
    })
    saved.value = true
  } catch (err) {
    Object.assign(errors, err.fieldErrors ?? {})
    error.value = err.code === 'VALIDATION_ERROR' ? '' : err.message
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <AppSidebar>
    <template #header>
      <h2>Ustawienia</h2>
    </template>
    <nav class="links">
      <RouterLink :to="{ name: 'profile' }">⚙ Profil</RouterLink>
      <RouterLink :to="{ name: 'dm' }">✉ Wiadomości prywatne</RouterLink>
    </nav>
  </AppSidebar>

  <main class="page">
    <h1>Twój profil</h1>

    <div class="profile card">
      <div class="summary">
        <UserAvatar :user="preview" :size="72" show-status />
        <div>
          <strong class="big">{{ preview.displayName }}</strong>
          <p class="muted">@{{ auth.user.username }} · konto od {{ formatDate(auth.user.createdAt) }}</p>
        </div>
      </div>

      <form class="form" novalidate @submit.prevent="submit">
        <FormField label="Wyświetlana nazwa" for-id="profile-name" :error="errors.displayName">
          <input id="profile-name" v-model="form.displayName" class="input" maxlength="50" :aria-invalid="!!errors.displayName" />
        </FormField>
        <FormField label="Adres awatara (URL)" for-id="profile-avatar" :error="errors.avatarUrl" hint="Puste = inicjały">
          <input id="profile-avatar" v-model="form.avatarUrl" type="url" class="input" placeholder="https://…" :aria-invalid="!!errors.avatarUrl" />
        </FormField>
        <FormField label="Status" for-id="profile-status">
          <select id="profile-status" v-model="form.status" class="select">
            <option v-for="(label, value) in STATUS_LABELS" :key="value" :value="value">{{ label }}</option>
          </select>
        </FormField>

        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <p v-if="saved" class="alert alert-success" role="status">Zapisano zmiany.</p>

        <div class="form-actions">
          <button type="submit" class="btn btn-primary" :disabled="isSaving">{{ isSaving ? 'Zapisywanie…' : 'Zapisz' }}</button>
        </div>
      </form>
    </div>
  </main>
</template>

<style scoped>
.page {
  background: var(--bg-main);
}

.profile {
  max-width: 520px;
}

.summary {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.summary p {
  margin: 0;
}

.big {
  font-size: 1.25rem;
}

.links {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.links a {
  padding: 0.5rem 0.6rem;
  border-radius: var(--radius);
  color: var(--text-muted);
}

.links a:hover,
.links a.router-link-active {
  background: var(--bg-hover);
  color: var(--text);
  text-decoration: none;
}
</style>
