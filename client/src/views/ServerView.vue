<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { useServersStore } from '@/stores/servers'
import AppSidebar from '@/components/AppSidebar.vue'
import ChannelTree from '@/components/ChannelTree.vue'
import MemberList from '@/components/MemberList.vue'
import BaseModal from '@/components/BaseModal.vue'
import ChannelForm from '@/components/ChannelForm.vue'
import InviteDialog from '@/components/InviteDialog.vue'
import ServerSettingsDialog from '@/components/ServerSettingsDialog.vue'

const store = useServersStore()
const route = useRoute()
const router = useRouter()

const serverId = computed(() => route.params.serverId)
const isReady = computed(() => store.current?.id === serverId.value)

// Wejście na /servers/:id bez kanału - otwieramy pierwszy kanał tekstowy
function openDefaultChannel() {
  if (route.name !== 'server' || !isReady.value) return
  const first = store.textChannels[0] ?? store.voiceChannels[0]
  if (first) router.replace({ name: 'channel', params: { serverId: serverId.value, channelId: first.id } })
}

// Ten sam komponent przy zmianie :serverId - reagujemy na zmianę parametru, a nie tylko w onMounted
watch(serverId, async (id) => {
  await store.loadServer(id)
  openDefaultChannel()
}, { immediate: true })
watch(() => route.name, openDefaultChannel)

// --- Okna dialogowe ---

const showInvite = ref(false)
const showSettings = ref(false)

// Formularz kanału: nowy (channel = null) albo zmiana nazwy
const channelDialog = reactive({ open: false, channel: null, name: '', type: 'text', error: '', isSaving: false })

function openCreateChannel(type) {
  Object.assign(channelDialog, { open: true, channel: null, name: '', type, error: '' })
}

function openEditChannel(channel) {
  Object.assign(channelDialog, { open: true, channel, name: channel.name, type: channel.type, error: '' })
}

async function saveChannel() {
  channelDialog.isSaving = true
  channelDialog.error = ''
  try {
    if (channelDialog.channel) {
      await store.renameChannel(channelDialog.channel.id, channelDialog.name.trim())
    } else {
      const channel = await store.createChannel({ name: channelDialog.name.trim(), type: channelDialog.type })
      router.push({ name: 'channel', params: { serverId: serverId.value, channelId: channel.id } })
    }
    channelDialog.open = false
  } catch (err) {
    channelDialog.error = err.fieldErrors?.name ?? err.message
  } finally {
    channelDialog.isSaving = false
  }
}

const actionError = ref('')

async function deleteChannel(channel) {
  if (!window.confirm(`Usunąć kanał „${channel.name}” razem z wiadomościami?`)) return
  actionError.value = ''
  try {
    await store.deleteChannel(channel.id)
    if (route.params.channelId === channel.id) {
      router.replace({ name: 'server', params: { serverId: serverId.value } })
    }
  } catch (err) {
    actionError.value = err.message
  }
}
</script>

<template>
  <AppSidebar>
    <template #header>
      <h2 :title="store.current?.name">{{ isReady ? store.current.name : 'Serwer' }}</h2>
      <span v-if="isReady" class="header-actions">
        <button v-if="store.canManage" type="button" class="btn btn-icon" title="Zaproś" @click="showInvite = true">👤+</button>
        <button type="button" class="btn btn-icon" title="Ustawienia serwera" @click="showSettings = true">⚙</button>
      </span>
    </template>

    <p v-if="store.isLoadingCurrent && !isReady" class="state">Ładowanie…</p>
    <template v-else-if="isReady">
      <p v-if="actionError" class="alert" role="alert">{{ actionError }}</p>
      <ChannelTree
        :server-id="serverId"
        :text-channels="store.textChannels"
        :voice-channels="store.voiceChannels"
        :can-manage="store.canManage"
        @create="openCreateChannel"
        @edit="openEditChannel"
        @delete="deleteChannel"
      />
    </template>
  </AppSidebar>

  <main class="main">
    <div v-if="store.currentError" class="state">
      <p class="alert" role="alert">{{ store.currentError }}</p>
      <button type="button" class="btn" @click="store.loadServer(serverId)">Spróbuj ponownie</button>
    </div>
    <p v-else-if="!isReady" class="state">Ładowanie serwera…</p>
    <RouterView v-else-if="route.params.channelId" :key="route.params.channelId" />
    <div v-else class="state">
      <p>Ten serwer nie ma jeszcze kanałów.</p>
      <button v-if="store.canManage" type="button" class="btn btn-primary" @click="openCreateChannel('text')">Utwórz kanał</button>
    </div>
  </main>

  <MemberList v-if="isReady" :server-id="serverId" :my-role="store.current.role" />

  <BaseModal
    v-if="channelDialog.open"
    :title="channelDialog.channel ? 'Zmień nazwę kanału' : 'Nowy kanał'"
    @close="channelDialog.open = false"
  >
    <ChannelForm
      v-model:name="channelDialog.name"
      v-model:type="channelDialog.type"
      :is-edit="!!channelDialog.channel"
      :is-saving="channelDialog.isSaving"
      :error="channelDialog.error"
      @submit="saveChannel"
      @cancel="channelDialog.open = false"
    />
  </BaseModal>
  <InviteDialog v-if="showInvite && isReady" @close="showInvite = false" />
  <ServerSettingsDialog v-if="showSettings && isReady" @close="showSettings = false" />
</template>

<style scoped>
.header-actions {
  display: flex;
  margin-left: auto;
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
