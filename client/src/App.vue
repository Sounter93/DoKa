<script setup>
import { watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useServersStore } from '@/stores/servers'

const auth = useAuthStore()
const servers = useServersStore()
const route = useRoute()
const router = useRouter()

// Wylogowanie albo utrata sesji (refresh token wygasł) - czyścimy dane i wracamy do logowania
watch(
  () => auth.isAuthenticated,
  (isAuthenticated) => {
    if (isAuthenticated) return
    servers.$reset()
    if (route.meta.requiresAuth) {
      router.replace({ name: 'login', query: { redirect: route.fullPath } })
    }
  },
)
</script>

<template>
  <RouterView />
</template>
