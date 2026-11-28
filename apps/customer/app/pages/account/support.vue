<template>
  <div class="enter">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › <NuxtLink to="/account">Account</NuxtLink> › Support</p>
    <h1 class="page-title">Support</h1>

    <form class="list-card glass" style="max-width: 560px; margin-bottom: var(--s-5)" @submit.prevent="openTicket">
      <h2>Open a ticket</h2>
      <div class="field">
        <label for="subject">Subject</label>
        <input id="subject" v-model="subject" type="text" required placeholder="Order issue">
      </div>
      <div class="field">
        <label for="msg">Message</label>
        <textarea id="msg" v-model="message" rows="4" required placeholder="Tell us what happened…" />
      </div>
      <p v-if="status" class="notice" role="status">{{ status }}</p>
      <button class="button primary" type="submit" :disabled="busy">{{ busy ? 'Sending…' : 'Send ticket' }}</button>
    </form>

    <section class="list-card glass">
      <h2>Your tickets</h2>
      <ul v-if="tickets.length" class="list">
        <li v-for="t in tickets" :key="t.id" class="list-row">
          <span class="list-main">
            <span class="list-item-title">{{ t.subject }}</span>
            <span class="list-item-sub">{{ t.messages?.length ? t.messages[t.messages.length - 1].body.slice(0, 80) : 'No messages' }}</span>
          </span>
          <StatusPill :status="t.status" />
        </li>
      </ul>
      <p v-else class="empty-inline">No tickets yet.</p>
    </section>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const subject = ref('')
const message = ref('')
const status = ref('')
const busy = ref(false)
const tickets = ref<any[]>([])

async function load() {
  const res = await $fetch<{ items: any[] }>('/api/support/tickets').catch(() => null)
  tickets.value = res?.items ?? []
}

async function openTicket() {
  status.value = ''
  busy.value = true
  try {
    await $fetch('/api/support/tickets', {
      method: 'POST',
      body: { subject: subject.value, message: message.value }
    })
    subject.value = ''
    message.value = ''
    status.value = 'Ticket opened — we will reply here.'
    await load()
  } catch (err: any) {
    status.value = err?.data?.message ?? 'Could not open ticket.'
  } finally {
    busy.value = false
  }
}

onMounted(load)
useSeoMeta({ title: 'Support — Store Front' })
</script>
