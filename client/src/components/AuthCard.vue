<script setup>
// Wspólna ramka ekranów logowania i rejestracji
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})
</script>

<template>
  <main class="auth-page">
    <section class="auth-card card">
      <p class="logo">DoKa</p>
      <h1>{{ title }}</h1>
      <p v-if="subtitle" class="muted">{{ subtitle }}</p>
      <slot />
      <footer v-if="$slots.footer" class="auth-footer">
        <slot name="footer" />
      </footer>
    </section>
  </main>
</template>

<style scoped>
.auth-page {
  display: grid;
  place-items: center;
  min-height: 100%;
  padding: 1.5rem;
  background: radial-gradient(circle at 30% 20%, #1f3550 0%, var(--bg-app) 60%);
}

.auth-card {
  width: min(400px, 100%);
  padding: 2rem;
}

.logo {
  margin: 0 0 1rem;
  color: var(--accent-hover);
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: 0.05em;
}

h1 {
  font-size: 1.35rem;
}

.auth-footer {
  margin-top: 1.25rem;
  color: var(--text-muted);
  font-size: 0.9rem;
}
</style>
