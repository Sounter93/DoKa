<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { getConversation, listConversations } from '@/api/conversations'
import { useAuthStore } from '@/stores/auth'
import { displayName, formatMessageTime } from '@/utils/format'
import AppSidebar from '@/components/AppSidebar.vue'
import ChatPanel from '@/components/ChatPanel.vue'
import NewConversationDialog from '@/components/NewConversationDialog.vue'
import UserAvatar from '@/components/UserAvatar.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

// --- Lista rozmów (sidebar) ---
const conversations = ref([])
const isLoading = ref(false)
const error = ref('')

async function loadConversations() {
  isLoading.value = true
  error.value = ''
  try {
    const { data } = await listConversations({ sort: '-lastMessageAt', limit: 100 })
    conversations.value = data
  } catch (err) {
    error.value = err.message
  } finally {
    isLoading.value = false
  }
}

onMounted(loadConversations)

// Druga osoba w rozmowie
const otherUser = (conversation) => conversation.participants.find((u) => u.id !== auth.user.id) ?? conversation.participants[0]

// --- Otwarta rozmowa (:conversationId) ---
const conversationId = computed(() => route.params.conversationId)
const conversation = ref(null)
const conversationError = ref('')

// Ten sam komponent dla różnych :conversationId - reagujemy na zmianę parametru
watch(conversationId, async (id) => {
  conversationError.value = ''
  conversation.value = conversations.value.find((c) => c.id === id) ?? null
  if (!id || conversation.value) return
  try {
    const found = await getConversation(id)
    if (conversationId.value === id) conversation.value = found
  } catch (err) {
    if (conversationId.value === id) conversationError.value = err.message
  }
}, { immediate: true })

const target = computed(() => ({ kind: 'conversation', id: conversationId.value }))

// --- Nowa rozmowa ---
const showNewDialog = ref(false)

function onOpened(opened) {
  showNewDialog.value = false
  if (!conversations.value.some((c) => c.id === opened.id)) conversations.value = [opened, ...conversations.value]
  router.push({ name: 'dm', params: { conversationId: opened.id } })
}
</script>

<template>
  <AppSidebar>
    <template #header>
      <h2>Wiadomości prywatne</h2>
      <button type="button" class="btn btn-icon new" title="Nowa rozmowa" @click="showNewDialog = true">+</button>
    </template>

    <p v-if="isLoading && conversations.length === 0" class="state">Ładowanie…</p>
    <p v-else-if="error" class="alert" role="alert">
      {{ error }} <button type="button" class="btn btn-sm" @click="loadConversations">Ponów</button>
    </p>
    <p v-else-if="conversations.length === 0" class="state">Brak rozmów. Kliknij +, aby napisać do kogoś.</p>

    <ul class="conversations">
      <li v-for="item in conversations" :key="item.id">
        <RouterLink :to="{ name: 'dm', params: { conversationId: item.id } }" class="conversation" active-class="active">
          <UserAvatar :user="otherUser(item)" :size="32" show-status />
          <span class="text">
            <strong>{{ displayName(otherUser(item)) }}</strong>
            <small class="muted">{{ item.lastMessageAt ? formatMessageTime(item.lastMessageAt) : 'brak wiadomości' }}</small>
          </span>
        </RouterLink>
      </li>
    </ul>
  </AppSidebar>

  <main class="main">
    <div v-if="!conversationId" class="state">
      <p>Wybierz rozmowę z listy albo zacznij nową.</p>
      <button type="button" class="btn btn-primary" @click="showNewDialog = true">Nowa rozmowa</button>
    </div>
    <p v-else-if="conversationError" class="state alert" role="alert">{{ conversationError }}</p>
    <p v-else-if="!conversation" class="state">Ładowanie rozmowy…</p>
    <ChatPanel
      v-else
      :target="target"
      :title="displayName(otherUser(conversation))"
      icon="@"
      @sent="loadConversations"
    />
  </main>

  <NewConversationDialog v-if="showNewDialog" @close="showNewDialog = false" @opened="onOpened" />
</template>

<style scoped>
.new {
  margin-left: auto;
  font-size: 1.2rem;
}

.conversations {
  margin: 0;
  padding: 0;
  list-style: none;
}

.conversation {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.4rem 0.5rem;
  border-radius: var(--radius);
  color: var(--text-muted);
}

.conversation:hover {
  background: var(--bg-hover);
  color: var(--text);
  text-decoration: none;
}

.conversation.active {
  background: var(--bg-active);
  color: var(--text);
}

.text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}

.text strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  background: var(--bg-main);
}

.main > .state {
  margin: auto;
}
</style>
