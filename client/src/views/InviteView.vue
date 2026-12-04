<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useServersStore } from '@/stores/servers'

// Link z zaproszeniem: /invite/:code (niezalogowany trafia najpierw na logowanie i tu wraca)
const route = useRoute()
const router = useRouter()
const store = useServersStore()

const code = computed(() => route.params.code)
const isValidCode = computed(() => /^[A-Za-z0-9_-]{8}$/.test(code.value))
const isJoining = ref(false)
const error = ref('')

async function join() {
  isJoining.value = true
  error.value = ''
  try {
    const server = await store.joinByCode(code.value)
    router.replace({ name: 'server', params: { serverId: server.id } })
  } catch (err) {
    // 404 - brak kodu, 410 - wygasł, 409 - już jesteś członkiem
    error.value = err.message
  } finally {
    isJoining.value = false
  }
}
</script>

<template>
  <main class="page">
    <section class="invite card">
      <h1>Zaproszenie do serwera</h1>
      <template v-if="isValidCode">
        <p class="muted">Kod zaproszenia:</p>
        <p class="code">{{ code }}</p>
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <div class="form-actions">
          <RouterLink :to="{ name: 'home' }" class="btn btn-ghost">Anuluj</RouterLink>
          <button type="button" class="btn btn-primary" :disabled="isJoining" @click="join">
            {{ isJoining ? 'Dołączanie…' : 'Dołącz do serwera' }}
          </button>
        </div>
      </template>
      <p v-else class="alert" role="alert">Niepoprawny kod zaproszenia.</p>
    </section>
  </main>
</template>

<style scoped>
.page {
  display: grid;
  place-items: center;
  background: var(--bg-main);
}

.invite {
  width: min(420px, 100%);
  text-align: center;
}

.code {
  font-family: ui-monospace, monospace;
  font-size: 1.6rem;
  letter-spacing: 0.15em;
}

.form-actions {
  justify-content: center;
  margin-top: 1rem;
}
</style>
