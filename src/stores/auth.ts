import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { apiRequest } from '@/lib/api'

interface User {
  id: string
  email: string
  name: string
  route_id: string | null
  created_at: string
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(null)
  const user = ref<User | null>(null)
  const isInitialized = ref(false)

  const isAuthenticated = computed(() => !!token.value && !!user.value)

  function initialize() {
    if (isInitialized.value) return

    const storedToken = localStorage.getItem('auth_token')
    const storedUser = localStorage.getItem('auth_user')

    if (storedToken && storedUser) {
      try {
        token.value = storedToken
        user.value = JSON.parse(storedUser)
      } catch {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
      }
    }
    isInitialized.value = true
  }

  function login(newToken: string, newUser: User) {
    token.value = newToken
    user.value = newUser
    localStorage.setItem('auth_token', newToken)
    localStorage.setItem('auth_user', JSON.stringify(newUser))
  }

  function clearSession() {
    token.value = null
    user.value = null
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
  }

  async function logout() {
    if (token.value) {
      try {
        await apiRequest('/auth/logout', { method: 'POST' })
      } catch (err) {
        console.error('Failed to revoke token on the server', err)
      }
    }
    clearSession()
  }

  function updateRouteID(newRouteID: string | null) {
    if (user.value) {
      user.value.route_id = newRouteID
      localStorage.setItem('auth_user', JSON.stringify(user.value))
    }
  }

  return {
    token,
    user,
    isInitialized,
    isAuthenticated,
    initialize,
    login,
    logout,
    clearSession,
    updateRouteID,
  }
})
