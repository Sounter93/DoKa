<script setup>
import { RouterView } from 'vue-router'
import ServerList from '@/components/ServerList.vue'
</script>

<template>
  <!-- Układ zalogowanego użytkownika: pasek serwerów + widok trasy (sidebar, treść, panel boczny) -->
  <div class="app-layout">
    <ServerList />
    <RouterView />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  height: 100%;
  overflow: hidden;
}
</style>
