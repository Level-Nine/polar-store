<template>
  <section class="admin-shipping">
    <h2>Shipping & Delivery Management</h2>
    <p>Configure zones, rates, and manage courier assignments (Admin 13).</p>

    <div class="toolbar">
      <button @click="showZone = true">➕ Add Shipping Zone</button>
    </div>

    <div v-if="showZone" class="form-overlay">
      <div class="form-card">
        <h3>Create Shipping Zone</h3>
        <form @submit.prevent="createZone">
          <input v-model="zoneForm.name" placeholder="Zone name" required />
          <input v-model.number="zoneForm.rate" type="number" placeholder="Rate" required />
          <input v-model="zoneForm.countries" placeholder="Countries (comma-separated)" />
          <div class="form-actions">
            <button type="submit">Create</button>
            <button @click="showZone = false" type="button">Cancel</button>
          </div>
        </form>
      </div>
    </div>

    <table class="data-table">
      <thead>
        <tr><th>Name</th><th>Rate</th><th>Countries</th><th>Action</th></tr>
      </thead>
      <tbody>
        <tr v-for="zone in zones" :key="zone.id">
          <td>{{ zone.name }}</td>
          <td>${{ zone.rate }}</td>
          <td>{{ zone.countries?.split(',').join(', ') }}</td>
          <td>
            <button @click="assignCourier(zone)">📦 Assign Courier</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div class="delivery-slots">
      <h3>Delivery Slots</h3>
      <ul>
        <li v-for="slot in slots" :key="slot.id">
          {{ slot.window }} — {{ slot.capacity }} capacity ({{ slot.orders }} booked)
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup>
const showZone = ref(false)
const zoneForm = ref({ name: '', rate: 0, countries: '' })

const { data: zones, refresh: refreshZones } = await useAsyncData('zones', () =>
  $fetch('/api/shipping/zones')
)

const { data: slots } = await useAsyncData('slots', () =>
  $fetch('/api/slots')
)

const createZone = async () => {
  await $fetch('/api/shipping/zones', { method: 'POST', body: zoneForm.value })
  showZone.value = false
  await refreshZones()
}

function assignCourier(zone) {
  const courierId = prompt('Enter courier user ID:')
  if (courierId) {
    alert(`Courier ${courierId} assigned to zone "${zone.name}" (stub)`)
  }
}
</script>
