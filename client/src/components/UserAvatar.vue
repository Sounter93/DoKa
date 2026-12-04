<script setup>
import { computed, ref, watch } from 'vue'
import { displayName, STATUS_LABELS } from '@/utils/format'

const props = defineProps({
  user: { type: Object, required: true },
  size: { type: Number, default: 36 },
  showStatus: { type: Boolean, default: false },
})

// Obrazek z zewnętrznego adresu może się nie wczytać - wtedy inicjały
const imageFailed = ref(false)
watch(() => props.user.avatarUrl, () => {
  imageFailed.value = false
})

const initials = computed(() => displayName(props.user).slice(0, 2).toUpperCase())

// Stały kolor tła dla danego użytkownika (z jego id)
const color = computed(() => {
  const hash = [...props.user.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0)
  return `hsl(${hash % 360} 45% 42%)`
})

const boxStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${Math.round(props.size * 0.38)}px`,
}))
</script>

<template>
  <span class="avatar" :style="boxStyle">
    <img
      v-if="user.avatarUrl && !imageFailed"
      :src="user.avatarUrl"
      alt=""
      referrerpolicy="no-referrer"
      @error="imageFailed = true"
    />
    <span v-else class="initials" :style="{ background: color }" aria-hidden="true">{{ initials }}</span>
    <span
      v-if="showStatus && user.status"
      class="status"
      :class="`status-${user.status}`"
      :title="STATUS_LABELS[user.status]"
    ></span>
  </span>
</template>

<style scoped>
.avatar {
  position: relative;
  display: inline-block;
  flex-shrink: 0;
}

img,
.initials {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.initials {
  display: grid;
  place-items: center;
  color: #fff;
  font-weight: 600;
}

.status {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 32%;
  height: 32%;
  min-width: 9px;
  min-height: 9px;
  border-radius: 50%;
  border: 2px solid var(--bg-sidebar);
}

.status-available {
  background: var(--success);
}

.status-away {
  background: var(--warning);
}

.status-busy {
  background: var(--danger);
}
</style>
