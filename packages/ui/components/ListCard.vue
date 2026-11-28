<template>
  <div class="list-card glass">
    <header v-if="title || $slots.actions" class="list-head">
      <h2 class="list-title">{{ title }}</h2>
      <div class="list-actions"><slot name="actions" /></div>
    </header>
    <ul class="list">
      <li v-for="item in items" :key="item.key" class="list-row">
        <span class="list-main">
          <span class="list-item-title">{{ item.title }}</span>
          <span v-if="item.subtitle" class="list-item-sub">{{ item.subtitle }}</span>
        </span>
        <span v-if="item.trailing" class="list-trailing">{{ item.trailing }}</span>
        <slot name="row" :item="item" />
      </li>
    </ul>
    <div v-if="items.length === 0" class="empty-inline">
      <slot name="empty">Nothing here yet.</slot>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface ListRow {
  key: string
  title: string
  subtitle?: string
  trailing?: string
}
defineProps<{ title?: string; items: ListRow[] }>()
</script>
