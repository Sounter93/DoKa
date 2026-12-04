<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useServersStore } from '@/stores/servers'
import ChatPanel from '@/components/ChatPanel.vue'

// Kanał bierzemy z serwera wczytanego przez ServerView (GET /servers/:id zwraca kanały)
const route = useRoute()
const store = useServersStore()

const channel = computed(() => store.current?.channels.find((c) => c.id === route.params.channelId) ?? null)
const target = computed(() => ({ kind: 'channel', id: channel.value?.id }))
</script>

<template>
  <div v-if="!channel" class="state">Kanał nie istnieje albo został usunięty.</div>

  <ChatPanel
    v-else-if="channel.type === 'text'"
    :target="target"
    :title="channel.name"
    icon="#"
    :can-moderate="store.canManage"
  />

  <section v-else class="voice">
    <header class="panel-header">
      <span aria-hidden="true">🔊</span>
      <h1>{{ channel.name }}</h1>
    </header>
    <div class="state">
      <p>Kanał głosowy</p>
      <p class="muted">Rozmowy głosowe (WebRTC) pojawią się w etapie 7.</p>
    </div>
  </section>
</template>

<style scoped>
.voice {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.state {
  margin: auto;
}
</style>
