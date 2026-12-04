<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="not-found">
    <p class="code">404</p>
    <h1>Nie ma takiej strony</h1>
    <RouterLink :to="{ name: 'home' }" class="btn btn-primary">Wróć na start</RouterLink>
  </main>
</template>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 100%;
}

.code {
  margin: 0;
  color: var(--accent-hover);
  font-size: 4rem;
  font-weight: 800;
}
</style>
