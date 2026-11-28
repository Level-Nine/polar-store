<template>
  <div class="enter">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › Style guide</p>
    <h1 class="page-title">Style guide & component kit</h1>
    <p style="color: var(--c-text-2)">
      Living reference for the design system (UI 1.13) — every portal reuses these tokens and components.
    </p>

    <section aria-labelledby="tokens-heading" style="margin-bottom: var(--s-6)">
      <h2 id="tokens-heading">Tokens</h2>
      <div class="stat-grid">
        <div v-for="c in colors" :key="c.name" class="stat-card glass">
          <p class="stat-label">{{ c.name }}</p>
          <span :style="{ display: 'block', height: '32px', borderRadius: '8px', background: c.var }" />
          <p class="stat-hint"><code>{{ c.var }}</code></p>
        </div>
      </div>
    </section>

    <section aria-labelledby="components-heading" style="margin-bottom: var(--s-6)">
      <h2 id="components-heading">Components</h2>

      <div class="stat-grid" style="margin-bottom: var(--s-4)">
        <StatCard label="Revenue" value="$12,480" hint="+12% vs last week" tone="success" />
        <StatCard label="Low stock" value="7" hint="SKUs below threshold" tone="warning" />
        <StatCard label="Refunds" value="$310" hint="3 requests" tone="danger" />
        <StatCard label="New customers" value="64" hint="this week" />
      </div>

      <div class="card-grid" style="margin-bottom: var(--s-4)">
        <ActionCard title="Quick action" subtitle="Action card component" icon="⚡" to="/shop" />
        <ActionCard title="Another action" subtitle="With chevron" icon="🎯" to="/orders" />
      </div>

      <div class="toolbar">
        <StatusPill status="active" />
        <StatusPill status="pending" />
        <StatusPill status="processing" />
        <StatusPill status="cancelled" />
        <StatusPill status="refunded" />
        <button class="button primary" type="button" @click="toast?.show('Saved successfully', 'success')">Show toast</button>
        <button class="button" type="button" @click="toast?.show('Something to review', 'warning')">Warning toast</button>
      </div>

      <div class="card-grid">
        <ListCard title="List card" :items="rows" />
        <div class="card" style="padding: var(--s-4)">
          <h3>Empty state</h3>
          <EmptyState title="Nothing here" message="This is the shared empty treatment." icon="✨" />
        </div>
        <div class="card" style="padding: var(--s-4)">
          <h3>Skeletons</h3>
          <SkeletonBlock shape="thumb" />
          <SkeletonBlock shape="text" />
          <SkeletonBlock shape="text" />
        </div>
      </div>
    </section>

    <section aria-labelledby="forms-heading" style="margin-bottom: var(--s-6)">
      <h2 id="forms-heading">Forms</h2>
      <form class="list-card glass" style="max-width: 460px" @submit.prevent>
        <div class="field">
          <label for="kit-email">Email</label>
          <input id="kit-email" v-model="email" type="email" :aria-invalid="showErr && !valid">
          <p v-if="showErr && !valid" class="field-error">Enter a valid email address.</p>
        </div>
        <div class="field">
          <label for="kit-qty">Quantity stepper</label>
          <input id="kit-qty" v-model.number="qty" type="number" min="1">
        </div>
        <button class="button primary" type="button" @click="showErr = true">Validate</button>
      </form>
    </section>

    <section aria-labelledby="type-heading">
      <h2 id="type-heading">Typography</h2>
      <p style="font-family: var(--display); font-size: var(--fs-3xl)">Display — Georgia</p>
      <p style="font-family: var(--serif); font-size: var(--fs-2xl)">Serif headings</p>
      <p style="font-family: var(--sans)">Body — system sans for UI & data.</p>
      <p style="color: var(--c-text-2)">Muted text uses <code>--c-text-2</code>.</p>
    </section>

    <ToastNotice ref="toast" />
  </div>
</template>

<script setup lang="ts">
const toast = ref<InstanceType<typeof ToastNotice> | null>(null)
const email = ref('bad-email')
const qty = ref(1)
const showErr = ref(false)
const valid = computed(() => isValidEmail(email.value))

const colors = [
  { name: 'Accent', var: '--c-accent' },
  { name: 'Accent 2', var: '--c-accent-2' },
  { name: 'Success', var: '--c-success' },
  { name: 'Warning', var: '--c-warning' },
  { name: 'Danger', var: '--c-danger' },
  { name: 'Surface', var: '--c-surface-solid' }
]

const rows = [
  { key: 'r1', title: 'First row', subtitle: 'Supporting text', trailing: '$24.00' },
  { key: 'r2', title: 'Second row', subtitle: 'More context', trailing: '$8.50' }
]

useSeoMeta({ title: 'Style guide — Store Front' })
</script>
