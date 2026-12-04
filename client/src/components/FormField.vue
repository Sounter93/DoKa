<script setup>
// Etykieta + pole (slot) + komunikat błędu (z walidacji w formularzu albo z API)
defineProps({
  label: { type: String, required: true },
  forId: { type: String, required: true },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
})
</script>

<template>
  <div class="field">
    <label :for="forId">{{ label }}</label>
    <slot />
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
    <p v-else-if="hint" class="field-hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

label {
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--text-muted);
}

.field-error,
.field-hint {
  margin: 0;
  font-size: 0.85rem;
}

.field-error {
  color: var(--danger-hover);
}

.field-hint {
  color: var(--text-faint);
}
</style>
