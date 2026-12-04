<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { safeRedirect } from '@/utils/redirect'
import AuthCard from '@/components/AuthCard.vue'
import FormField from '@/components/FormField.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ username: '', displayName: '', password: '', passwordRepeat: '' })
const errors = reactive({ username: '', displayName: '', password: '', passwordRepeat: '' })
const error = ref('')
const isLoading = ref(false)

// Te same reguły co w schemacie Zod na backendzie - szybka informacja bez wysyłania żądania
function validate() {
  const username = form.username.trim()
  errors.username = ''
  if (username.length < 3 || username.length > 32) errors.username = 'Od 3 do 32 znaków'
  else if (!/^[a-zA-Z0-9_]+$/.test(username)) errors.username = 'Tylko litery, cyfry i _'

  errors.displayName = form.displayName.trim().length > 50 ? 'Max. 50 znaków' : ''
  errors.password = form.password.length < 8 ? 'Min. 8 znaków' : ''
  errors.passwordRepeat = form.password !== form.passwordRepeat ? 'Hasła nie są takie same' : ''

  return Object.values(errors).every((message) => !message)
}

async function submit() {
  error.value = ''
  if (!validate()) return

  isLoading.value = true
  try {
    await auth.register({
      username: form.username.trim(),
      password: form.password,
      displayName: form.displayName.trim() || undefined,
    })
    router.replace(safeRedirect(route.query.redirect))
  } catch (err) {
    // Błędy pól z API (400) przy polach, reszta (np. 409 zajęty login) nad przyciskiem
    const fields = err.fieldErrors ?? {}
    for (const key of Object.keys(errors)) errors[key] = fields[key] ?? errors[key]
    error.value = err.code === 'VALIDATION_ERROR' ? '' : err.message
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <AuthCard title="Załóż konto" subtitle="Dołącz do serwerów i rozmawiaj ze znajomymi.">
    <form class="form" novalidate @submit.prevent="submit">
      <FormField label="Nazwa użytkownika" for-id="reg-username" :error="errors.username" hint="Litery, cyfry i _ (3–32 znaki)">
        <input id="reg-username" v-model="form.username" class="input" autocomplete="username" autofocus :aria-invalid="!!errors.username" />
      </FormField>
      <FormField label="Wyświetlana nazwa (opcjonalnie)" for-id="reg-display" :error="errors.displayName">
        <input id="reg-display" v-model="form.displayName" class="input" maxlength="50" :aria-invalid="!!errors.displayName" />
      </FormField>
      <FormField label="Hasło" for-id="reg-password" :error="errors.password" hint="Min. 8 znaków">
        <input id="reg-password" v-model="form.password" type="password" class="input" autocomplete="new-password" :aria-invalid="!!errors.password" />
      </FormField>
      <FormField label="Powtórz hasło" for-id="reg-password2" :error="errors.passwordRepeat">
        <input id="reg-password2" v-model="form.passwordRepeat" type="password" class="input" autocomplete="new-password" :aria-invalid="!!errors.passwordRepeat" />
      </FormField>

      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <button type="submit" class="btn btn-primary" :disabled="isLoading">
        {{ isLoading ? 'Tworzenie konta…' : 'Zarejestruj się' }}
      </button>
    </form>

    <template #footer>
      Masz już konto?
      <RouterLink :to="{ name: 'login', query: route.query }">Zaloguj się</RouterLink>
    </template>
  </AuthCard>
</template>
