<script setup>
import UserPanel from './UserPanel.vue'

// Lewy panel widoku: nagłówek (slot #header), treść (slot domyślny), na dole zalogowany użytkownik
</script>

<template>
  <aside class="sidebar">
    <header class="panel-header">
      <slot name="header" />
    </header>
    <div class="sidebar-content">
      <slot />
    </div>
    <UserPanel />
  </aside>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  width: 250px;
  flex-shrink: 0;
  background: var(--bg-sidebar);
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
}
</style>
