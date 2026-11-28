<template>
  <section class="admin-staff">
    <h2>Staff Management</h2>
    <p>Custom roles, permissions, and staff accounts (Admin 2).</p>

    <div class="staff-grid">
      <div class="card">
        <h3>Staff Accounts</h3>
        <ul>
          <li v-for="s in staff" :key="s.id">
            {{ s.name || s.email }} — {{ s.roles?.join(', ') }} ({{ s.status }})
          </li>
        </ul>
      </div>

      <div class="card">
        <h3>Custom Roles</h3>
        <ul>
          <li v-for="r in roles" :key="r.id">
            {{ r.name }} — {{ r.permissions?.join(', ') }}
          </li>
        </ul>
      </div>

      <div class="card">
        <h3>Invite Staff</h3>
        <form @submit.prevent="inviteStaff">
          <input v-model="form.email" type="email" placeholder="Email" required />
          <input v-model="form.name" type="text" placeholder="Full name" required />
          <select v-model="form.role" required>
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="support">Support</option>
          </select>
          <button type="submit">Send Invite</button>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup>
const { data: staff, refresh: refreshStaff } = await useAsyncData('staff', () => $fetch('/api/admin/staff'))
const { data: roles } = await useAsyncData('roles', () => $fetch('/api/admin/roles'))

const form = ref({ email: '', name: '', role: '' })

const inviteStaff = async () => {
  await $fetch('/api/admin/staff', { method: 'POST', body: form.value })
  await refreshStaff()
}
</script>
