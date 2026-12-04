<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { displayName, STATUS_LABELS } from '@/utils/format'
import UserAvatar from './UserAvatar.vue'

const auth = useAuthStore()
const isLoggingOut = ref(false)

// Przekierowanie na logowanie robi App.vue (reaguje na isAuthenticated)
async function logout() {
  isLoggingOut.value = true
  try {
    await auth.logout()
  } finally {
    isLoggingOut.value = false
  }
}
</script>

<template>
  <div v-if="auth.user" class="user-panel">
    <RouterLink :to="{ name: 'profile' }" class="who" title="Profil">
      <UserAvatar :user="auth.user" :size="34" show-status />
      <span class="names">
        <strong>{{ displayName(auth.user) }}</strong>
        <small>{{ STATUS_LABELS[auth.user.status] ?? auth.user.username }}</small>
      </span>
    </RouterLink>
    <button type="button" class="btn btn-icon" title="Wyloguj" :disabled="isLoggingOut" @click="logout">⏻</button>
  </div>
</template>

<style scoped>
.user-panel {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.5rem;
  background: var(--bg-rail);
}

.who {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.55rem;
  min-width: 0;
  padding: 0.25rem;
  border-radius: var(--radius);
  color: var(--text);
}

.who:hover {
  background: var(--bg-hover);
  text-decoration: none;
}

.names {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}

.names strong,
.names small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.names small {
  color: var(--text-muted);
}
</style>
