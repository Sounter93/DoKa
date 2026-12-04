<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { listUsers } from '@/api/users'
import { openConversation } from '@/api/conversations'
import { useAuthStore } from '@/stores/auth'
import { displayName } from '@/utils/format'
import BaseModal from './BaseModal.vue'
import UserAvatar from './UserAvatar.vue'

const emit = defineEmits(['close', 'opened'])
const auth = useAuthStore()

const search = ref('')
const users = ref([])
const isLoading = ref(false)
const error = ref('')
const openingId = ref(null)

// Siebie nie da się wybrać
const results = computed(() => users.value.filter((u) => u.id !== auth.user.id))

let requestNo = 0
async function load() {
  const current = ++requestNo
  isLoading.value = true
  error.value = ''
  try {
    const { data } = await listUsers({ q: search.value.trim(), limit: 20 })
    if (current === requestNo) users.value = data
  } catch (err) {
    if (current === requestNo) error.value = err.message
  } finally {
    if (current === requestNo) isLoading.value = false
  }
}

load()

let debounceTimer = null
watch(search, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(load, 300)
})
onUnmounted(() => clearTimeout(debounceTimer))

async function choose(user) {
  openingId.value = user.id
  error.value = ''
  try {
    emit('opened', await openConversation(user.id))
  } catch (err) {
    error.value = err.message
  } finally {
    openingId.value = null
  }
}
</script>

<template>
  <BaseModal title="Nowa rozmowa" @close="emit('close')">
    <input v-model="search" type="search" class="input" placeholder="Szukaj użytkownika…" aria-label="Szukaj użytkownika" autofocus />

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <p v-if="isLoading && results.length === 0" class="state">Szukanie…</p>
    <p v-else-if="!isLoading && results.length === 0" class="state">Brak użytkowników</p>

    <ul class="users">
      <li v-for="user in results" :key="user.id">
        <button type="button" class="user" :disabled="openingId !== null" @click="choose(user)">
          <UserAvatar :user="user" :size="32" show-status />
          <span>
            <strong>{{ displayName(user) }}</strong>
            <small class="muted"> @{{ user.username }}</small>
          </span>
        </button>
      </li>
    </ul>
  </BaseModal>
</template>

<style scoped>
.users {
  max-height: 320px;
  margin: 0.75rem 0 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.user {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  padding: 0.45rem;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.user:hover:not(:disabled) {
  background: var(--bg-hover);
}

.alert {
  margin-top: 0.75rem;
}
</style>
