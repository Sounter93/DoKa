<script setup>
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useServersStore } from '@/stores/servers'
import { displayName, ROLE_LABELS } from '@/utils/format'
import AppSidebar from '@/components/AppSidebar.vue'
import AddServerDialog from '@/components/AddServerDialog.vue'

const auth = useAuthStore()
const store = useServersStore() // listę pobiera ServerList (onMounted)
const router = useRouter()
const showAddDialog = ref(false)

function onServerAdded(server) {
  showAddDialog.value = false
  router.push({ name: 'server', params: { serverId: server.id } })
}
</script>

<template>
  <AppSidebar>
    <template #header>
      <h2>Start</h2>
    </template>
    <nav class="links">
      <RouterLink :to="{ name: 'dm' }">✉ Wiadomości prywatne</RouterLink>
      <RouterLink :to="{ name: 'profile' }">⚙ Profil</RouterLink>
    </nav>
  </AppSidebar>

  <main class="page">
    <h1>Cześć, {{ displayName(auth.user) }}!</h1>
    <p class="muted">Wybierz serwer z lewego paska, utwórz nowy albo dołącz do istniejącego kodem zaproszenia.</p>

    <button type="button" class="btn btn-primary" @click="showAddDialog = true">+ Utwórz serwer lub dołącz</button>

    <h2 class="section-title">Twoje serwery</h2>
    <p v-if="store.isLoading" class="state">Ładowanie serwerów…</p>
    <p v-else-if="store.error" class="alert" role="alert">
      Nie udało się pobrać serwerów: {{ store.error }}
      <button type="button" class="btn btn-sm" @click="store.fetchServers()">Spróbuj ponownie</button>
    </p>
    <p v-else-if="store.servers.length === 0" class="state">Nie należysz jeszcze do żadnego serwera.</p>
    <ul v-else class="server-grid">
      <li v-for="server in store.servers" :key="server.id">
        <RouterLink :to="{ name: 'server', params: { serverId: server.id } }" class="server-card card">
          <strong>{{ server.name }}</strong>
          <span class="muted">{{ ROLE_LABELS[server.role] }}</span>
        </RouterLink>
      </li>
    </ul>

    <AddServerDialog v-if="showAddDialog" @close="showAddDialog = false" @added="onServerAdded" />
  </main>
</template>

<style scoped>
.page {
  background: var(--bg-main);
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

.section-title {
  margin-top: 2rem;
  font-size: 1.1rem;
}

.server-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.server-card {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  color: var(--text);
}

.server-card:hover {
  border-color: var(--accent);
  text-decoration: none;
}
</style>
