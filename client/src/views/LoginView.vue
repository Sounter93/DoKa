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

const form = reactive({ username: '', password: '' })
const errors = reactive({ username: '', password: '' })
const error = ref('')
const isLoading = ref(false)

function validate() {
  errors.username = form.username.trim() ? '' : 'Podaj nazwę użytkownika'
  errors.password = form.password ? '' : 'Podaj hasło'
  return !errors.username && !errors.password
}

async function submit() {
  error.value = ''
  if (!validate()) return

  isLoading.value = true
  try {
    await auth.login({ username: form.username.trim(), password: form.password })
    // replace - strona logowania nie zostaje w historii
    router.replace(safeRedirect(route.query.redirect))
  } catch (err) {
    error.value = err.message
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <AuthCard title="Witaj ponownie" subtitle="Zaloguj się, aby wrócić do rozmów.">
    <form class="form" novalidate @submit.prevent="submit">
      <FormField label="Nazwa użytkownika" for-id="login-username" :error="errors.username">
        <input
          id="login-username"
          v-model="form.username"
          class="input"
          autocomplete="username"
          autofocus
          :aria-invalid="!!errors.username"
        />
      </FormField>
      <FormField label="Hasło" for-id="login-password" :error="errors.password">
        <input
          id="login-password"
          v-model="form.password"
          type="password"
          class="input"
          autocomplete="current-password"
          :aria-invalid="!!errors.password"
        />
      </FormField>

      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <button type="submit" class="btn btn-primary" :disabled="isLoading">
        {{ isLoading ? 'Logowanie…' : 'Zaloguj się' }}
      </button>
    </form>

    <template #footer>
      Nie masz konta?
      <RouterLink :to="{ name: 'register', query: route.query }">Zarejestruj się</RouterLink>
    </template>
  </AuthCard>
</template>
