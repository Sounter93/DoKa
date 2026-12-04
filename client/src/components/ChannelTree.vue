<script setup>
import { RouterLink } from 'vue-router'

// Drzewo kanałów w stylu TeamSpeaka: dwie grupy (tekstowe, głosowe).
// Komponent tylko wyświetla - zmiany zgłasza zdarzeniami (props down, events up).
defineProps({
  serverId: { type: String, required: true },
  textChannels: { type: Array, required: true },
  voiceChannels: { type: Array, required: true },
  canManage: { type: Boolean, default: false },
})
const emit = defineEmits(['create', 'edit', 'delete'])

const groups = [
  { type: 'text', label: 'Kanały tekstowe', icon: '#' },
  { type: 'voice', label: 'Kanały głosowe', icon: '🔊' },
]
</script>

<template>
  <nav class="tree" aria-label="Kanały">
    <section v-for="group in groups" :key="group.type" class="group">
      <header class="group-header">
        <span>{{ group.label }}</span>
        <button
          v-if="canManage"
          type="button"
          class="btn btn-icon"
          :title="`Nowy kanał (${group.label.toLowerCase()})`"
          @click="emit('create', group.type)"
        >+</button>
      </header>

      <ul>
        <li v-for="channel in group.type === 'text' ? textChannels : voiceChannels" :key="channel.id" class="channel">
          <RouterLink
            :to="{ name: 'channel', params: { serverId, channelId: channel.id } }"
            class="channel-link"
            active-class="active"
          >
            <span class="icon" aria-hidden="true">{{ group.icon }}</span>
            <span class="name">{{ channel.name }}</span>
          </RouterLink>
          <span v-if="canManage" class="actions">
            <button type="button" class="btn btn-icon" title="Zmień nazwę" @click="emit('edit', channel)">✎</button>
            <button type="button" class="btn btn-icon" title="Usuń kanał" @click="emit('delete', channel)">🗑</button>
          </span>
        </li>
      </ul>
      <p v-if="(group.type === 'text' ? textChannels : voiceChannels).length === 0" class="empty">Brak kanałów</p>
    </section>
  </nav>
</template>

<style scoped>
.group + .group {
  margin-top: 1rem;
}

.group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.25rem 0.25rem 0.25rem 0.5rem;
  color: var(--text-muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.channel {
  display: flex;
  align-items: center;
  border-radius: var(--radius);
}

.channel:hover {
  background: var(--bg-hover);
}

.channel-link {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  padding: 0.4rem 0.5rem;
  border-radius: var(--radius);
  color: var(--text-muted);
}

.channel-link:hover {
  color: var(--text);
  text-decoration: none;
}

.channel-link.active {
  background: var(--bg-active);
  color: var(--text);
}

.icon {
  width: 1.2em;
  text-align: center;
  color: var(--text-faint);
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Przyciski edycji widoczne po najechaniu (i przy nawigacji klawiaturą) */
.actions {
  display: flex;
  opacity: 0;
}

.channel:hover .actions,
.actions:focus-within {
  opacity: 1;
}

.empty {
  margin: 0.25rem 0.5rem;
  color: var(--text-faint);
  font-size: 0.85rem;
}
</style>
