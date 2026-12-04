import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppLayout from '@/layouts/AppLayout.vue'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'
import HomeView from '@/views/HomeView.vue'

// Widoki poza ekranem startowym ładowane leniwie (osobne pliki JS przy buildzie)
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: RegisterView, meta: { guestOnly: true } },
    {
      path: '/',
      component: AppLayout,
      meta: { requiresAuth: true }, // dziedziczą wszystkie trasy-dzieci
      children: [
        { path: '', name: 'home', component: HomeView },
        {
          path: 'servers/:serverId',
          name: 'server',
          component: () => import('@/views/ServerView.vue'),
          children: [
            {
              path: 'channels/:channelId',
              name: 'channel',
              component: () => import('@/views/ChannelView.vue'),
            },
          ],
        },
        { path: 'dm/:conversationId?', name: 'dm', component: () => import('@/views/DmView.vue') },
        { path: 'profile', name: 'profile', component: () => import('@/views/ProfileView.vue') },
        { path: 'invite/:code', name: 'invite', component: () => import('@/views/InviteView.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', name: 'notFound', component: () => import('@/views/NotFoundView.vue') },
  ],
})

// Globalny guard: przed pierwszą nawigacją czekamy na próbę przywrócenia sesji (refresh token)
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.init()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    // Po zalogowaniu wracamy tam, gdzie użytkownik chciał wejść (np. link z zaproszeniem)
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'home' }
  }
})

export default router
