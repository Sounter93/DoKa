<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { listMembers, removeMember, updateMember } from '@/api/servers'
import { openConversation } from '@/api/conversations'
import { useAuthStore } from '@/stores/auth'
import { displayName, ROLE_LABELS } from '@/utils/format'
import UserAvatar from './UserAvatar.vue'

const props = defineProps({
  serverId: { type: String, required: true },
  myRole: { type: String, required: true },
})

const auth = useAuthStore()
const router = useRouter()

const members = ref([])
const total = ref(0)
const isLoading = ref(false)
const error = ref('')
const search = ref('')
const busyUserId = ref(null)

let requestNo = 0
async function load() {
  const current = ++requestNo
  isLoading.value = true
  error.value = ''
  try {
    const { data, meta } = await listMembers(props.serverId, { q: search.value.trim(), sort: 'role', limit: 100 })
    if (current !== requestNo) return // odpowiedź na starsze zapytanie
    members.value = data
    total.value = meta.total
  } catch (err) {
    if (current === requestNo) error.value = err.message
  } finally {
    if (current === requestNo) isLoading.value = false
  }
}

watch(() => props.serverId, () => {
  search.value = ''
  load()
}, { immediate: true })

// Wyszukiwanie z opóźnieniem 300 ms (debounce) - jedno żądanie po skończeniu pisania
let debounceTimer = null
watch(search, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(load, 300)
})
onUnmounted(() => clearTimeout(debounceTimer))

// Grupy jak w TeamSpeaku: najpierw właściciel, potem admini, potem członkowie
const groups = computed(() => ['owner', 'admin', 'member']
  .map((role) => ({ role, members: members.value.filter((m) => m.role === role) }))
  .filter((group) => group.members.length > 0))

const isMe = (member) => member.userId === auth.user.id
const isOwner = computed(() => props.myRole === 'owner')
// Te same reguły co w API: admin wyrzuca członków, owner także adminów; właściciela nie da się wyrzucić
const canKick = (member) =>
  !isMe(member) && member.role !== 'owner' && (isOwner.value || (props.myRole === 'admin' && member.role === 'member'))

async function withBusy(member, action) {
  busyUserId.value = member.userId
  error.value = ''
  try {
    await action()
  } catch (err) {
    error.value = err.message
  } finally {
    busyUserId.value = null
  }
}

function toggleAdmin(member) {
  const role = member.role === 'admin' ? 'member' : 'admin'
  withBusy(member, async () => {
    const updated = await updateMember(props.serverId, member.userId, { role })
    members.value = members.value.map((m) => (m.userId === member.userId ? updated : m))
  })
}

function kick(member) {
  if (!window.confirm(`Wyrzucić ${displayName(member.user)} z serwera?`)) return
  withBusy(member, async () => {
    await removeMember(props.serverId, member.userId)
    members.value = members.value.filter((m) => m.userId !== member.userId)
    total.value -= 1
  })
}

function message(member) {
  withBusy(member, async () => {
    const conversation = await openConversation(member.userId)
    router.push({ name: 'dm', params: { conversationId: conversation.id } })
  })
}
</script>

<template>
  <aside class="members" aria-label="Członkowie serwera">
    <header class="panel-header">
      <h2>Członkowie <span class="muted">({{ total }})</span></h2>
    </header>

    <div class="content">
      <input v-model="search" type="search" class="input search" placeholder="Szukaj członka…" aria-label="Szukaj członka" />

      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <p v-if="isLoading && members.length === 0" class="state">Ładowanie…</p>
      <p v-else-if="!isLoading && members.length === 0 && !error" class="state">Brak wyników</p>

      <section v-for="group in groups" :key="group.role">
        <h3 class="group-title">{{ ROLE_LABELS[group.role] }} — {{ group.members.length }}</h3>
        <ul>
          <li v-for="member in group.members" :key="member.id" class="member">
            <UserAvatar :user="member.user" :size="30" show-status />
            <span class="name" :title="`@${member.user.username}`">
              {{ displayName(member.user) }}<span v-if="isMe(member)" class="muted"> (Ty)</span>
            </span>
            <span v-if="!isMe(member)" class="actions">
              <button type="button" class="btn btn-icon" title="Wyślij wiadomość prywatną" :disabled="busyUserId === member.userId" @click="message(member)">✉</button>
              <button
                v-if="isOwner && member.role !== 'owner'"
                type="button"
                class="btn btn-icon"
                :title="member.role === 'admin' ? 'Odbierz rolę admina' : 'Nadaj rolę admina'"
                :disabled="busyUserId === member.userId"
                @click="toggleAdmin(member)"
              >{{ member.role === 'admin' ? '▼' : '▲' }}</button>
              <button v-if="canKick(member)" type="button" class="btn btn-icon" title="Wyrzuć z serwera" :disabled="busyUserId === member.userId" @click="kick(member)">✕</button>
            </span>
          </li>
        </ul>
      </section>
    </div>
  </aside>
</template>

<style scoped>
.members {
  display: flex;
  flex-direction: column;
  width: 240px;
  flex-shrink: 0;
  background: var(--bg-sidebar);
}

.content {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
}

.search {
  margin-bottom: 0.5rem;
  padding: 0.4em 0.6em;
  font-size: 0.9rem;
}

.group-title {
  margin: 0.75rem 0.25rem 0.25rem;
  color: var(--text-muted);
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.member {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.3rem 0.35rem;
  border-radius: var(--radius);
}

.member:hover {
  background: var(--bg-hover);
}

.name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actions {
  display: flex;
  opacity: 0;
}

.member:hover .actions,
.actions:focus-within {
  opacity: 1;
}

.alert {
  font-size: 0.85rem;
}

/* Na wąskim ekranie panel członków chowamy (pełna responsywność w etapie 7) */
@media (max-width: 900px) {
  .members {
    display: none;
  }
}
</style>
