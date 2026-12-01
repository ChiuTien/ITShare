/* eslint-disable import-x/order */
/* eslint-disable @typescript-eslint/consistent-type-imports */
import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../services/firebase'; // adapte le chemin si besoin
import LoginPage from '../views/LoginPage.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/home',
  },
  {
    path: '/login',
    name: 'Login',
    component: LoginPage,
  },
  {
    path: '/home',
    name: 'Home',
    component: () => import('../views/HomePage.vue'), // remplace par ta vraie page principale
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

function getCurrentUser(): Promise<User | null> {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    });
  });
}

router.beforeEach(async (to) => {
  const user = await getCurrentUser();

  if (!user && to.path !== '/login') {
    return '/login';
  }

  if (user && to.path === '/login') {
    return '/home';
  }

  return true;
});

export default router;