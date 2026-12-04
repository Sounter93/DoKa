import { defineStore } from 'pinia'
import * as serversApi from '@/api/servers'
import * as channelsApi from '@/api/channels'

const byName = (a, b) => a.name.localeCompare(b.name, 'pl')

// id serwera z ostatniego wywołania loadServer (poza stanem - to nie są dane do wyświetlenia)
let latestServerRequest = null

// Serwery zalogowanego użytkownika + aktualnie otwarty serwer (z kanałami i moją rolą)
export const useServersStore = defineStore('servers', {
  state: () => ({
    servers: [],
    isLoading: false,
    error: null,

    current: null, // { id, name, ownerId, role, channels: [...] }
    isLoadingCurrent: false,
    currentError: null,
  }),

  getters: {
    // Zarządzanie kanałami i zaproszeniami: owner albo admin
    canManage: (state) => ['owner', 'admin'].includes(state.current?.role),
    isOwner: (state) => state.current?.role === 'owner',
    // Kopie tablic (toSorted) - nie zmieniamy kolejności w stanie
    textChannels: (state) => (state.current?.channels ?? []).filter((c) => c.type === 'text').toSorted(byName),
    voiceChannels: (state) => (state.current?.channels ?? []).filter((c) => c.type === 'voice').toSorted(byName),
  },

  actions: {
    async fetchServers() {
      this.isLoading = true
      this.error = null
      try {
        const { data } = await serversApi.listServers({ sort: 'name', limit: 100 })
        this.servers = data
      } catch (err) {
        this.error = err.message
      } finally {
        this.isLoading = false
      }
    },

    async loadServer(id) {
      // Przy szybkim przełączaniu serwerów liczy się tylko ostatnie żądanie
      latestServerRequest = id
      this.isLoadingCurrent = true
      this.currentError = null
      try {
        const server = await serversApi.getServer(id)
        if (latestServerRequest === id) this.current = server
      } catch (err) {
        if (latestServerRequest !== id) return
        this.current = null
        this.currentError = err.message
      } finally {
        if (latestServerRequest === id) this.isLoadingCurrent = false
      }
    },

    addToList(server) {
      this.servers = [...this.servers.filter((s) => s.id !== server.id), server].toSorted(byName)
    },

    removeFromList(id) {
      this.servers = this.servers.filter((s) => s.id !== id)
      if (this.current?.id === id) this.current = null
    },

    async createServer(name) {
      const server = await serversApi.createServer({ name })
      this.addToList(server)
      return server
    },

    // Dołączenie przez kod - zwraca serwer, do którego dołączono
    async joinByCode(code) {
      const { server, role } = await serversApi.joinByInvite(code)
      this.addToList({ ...server, role })
      return server
    },

    async renameServer(name) {
      const server = await serversApi.updateServer(this.current.id, { name })
      this.current = { ...this.current, name: server.name }
      this.addToList(server)
    },

    async deleteServer() {
      const { id } = this.current
      await serversApi.deleteServer(id)
      this.removeFromList(id)
    },

    async leaveServer(userId) {
      const { id } = this.current
      await serversApi.removeMember(id, userId)
      this.removeFromList(id)
    },

    createInvite(options) {
      return serversApi.createInvite(this.current.id, options)
    },

    // --- Kanały aktualnego serwera ---

    async createChannel(data) {
      const channel = await channelsApi.createChannel(this.current.id, data)
      this.current.channels = [...this.current.channels, channel]
      return channel
    },

    async renameChannel(id, name) {
      const channel = await channelsApi.updateChannel(id, { name })
      this.current.channels = this.current.channels.map((c) => (c.id === id ? channel : c))
    },

    async deleteChannel(id) {
      await channelsApi.deleteChannel(id)
      this.current.channels = this.current.channels.filter((c) => c.id !== id)
    },
  },
})
