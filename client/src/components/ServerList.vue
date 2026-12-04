<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useServersStore } from '@/stores/servers'
import AddServerDialog from './AddServerDialog.vue'

const store = useServersStore()
const router = useRouter()
const showAddDialog = ref(false)

onMounted(() => store.fetchServers())

const initials = (name) =>
  name.split(/\s+/).map((word) => word[0]).join('').slice(0, 3).toUpperCase()

function onServerAdded(server) {
  showAddDialog.value = false
  router.push({ name: 'server', params: { serverId: server.id } })
}
</script>

<template>
  <nav class="rail" aria-label="Serwery">
    <RouterLink :to="{ name: 'home' }" class="rail-item home" title="Start" exact-active-class="active">D</RouterLink>
    <RouterLink :to="{ name: 'dm' }" class="rail-item" title="Wiadomości prywatne" active-class="active">✉</RouterLink>

    <div class="separator"></div>

    <p v-if="store.isLoading && store.servers.length === 0" class="rail-info">…</p>
    <button
      v-else-if="store.error"
      type="button"
      class="rail-item error"
      :title="`Błąd: ${store.error}. Kliknij, aby spróbować ponownie.`"
      @click="store.fetchServers()"
    >!</button>

    <RouterLink
      v-for="server in store.servers"
      :key="server.id"
      :to="{ name: 'server', params: { serverId: server.id } }"
      class="rail-item"
      active-class="active"
      :title="server.name"
    >
      {{ initials(server.name) }}
    </RouterLink>

    <button type="button" class="rail-item add" title="Utwórz serwer lub dołącz" @click="showAddDialog = true">+</button>

    <AddServerDialog v-if="showAddDialog" @close="showAddDialog = false" @added="onServerAdded" />
  </nav>
</template>

<style scoped>
.rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  width: 72px;
  flex-shrink: 0;
  padding: 0.75rem 0;
  overflow-y: auto;
  background: var(--bg-rail);
}

.rail-item {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border: 0;
  border-radius: 50%;
  background: var(--bg-elevated);
  color: var(--text);
  font: inherit;
  font-weight: 600;
  font-size: 0.85rem;
  text-decoration: none;
  cursor: pointer;
  transition: border-radius 0.15s, background 0.15s;
}

.rail-item:hover,
.rail-item.active {
  border-radius: 30%;
  background: var(--accent);
  text-decoration: none;
  color: #fff;
}

.home {
  font-size: 1.2rem;
}

.add {
  color: var(--success);
  font-size: 1.5rem;
}

.add:hover {
  background: var(--success);
}

.error {
  background: var(--danger);
}

.separator {
  width: 32px;
  height: 2px;
  flex-shrink: 0;
  background: var(--border);
}

.rail-info {
  margin: 0;
  color: var(--text-muted);
}
</style>
