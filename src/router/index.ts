/* eslint-disable import-x/order */
/* eslint-disable @typescript-eslint/consistent-type-imports */

import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../services/firebase';
import GroupeDetailPage from '@/views/GroupeDetailPage.vue';
import LoginPage from '../views/LoginPage.vue';
import HomePage from '../views/HomePage.vue';
import DemandesPage from '../views/DemandesPage.vue';
import DemandesRecuesPage from '@/views/DemandesRecuesPage.vue';
import DiagnosticFirestorePage from '@/views/DiagnosticFirestore.vue';
import UploadFichierPage from '@/views/UploadFichierPage.vue';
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
    component: HomePage,
  },
  {
    path: '/demandes',
    name: 'Demandes',
    component: DemandesPage,
    meta: {
      requiresAuth: true
    }
  } , 
  {
    path: '/demandes-recues',
    name: 'DemandesRecues',
    component: DemandesRecuesPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/diagnostic-firestore',
    name: 'DiagnosticFirestore',
    component: DiagnosticFirestorePage,
    meta: { requiresAuth: true }
  },
  {
    path: '/groupe/:groupId',
    name: 'GroupeDetail',
    component: GroupeDetailPage,
    meta: { requiresAuth: true }
  },,
  {
    path: '/groupe/:groupId/upload',
    name: 'UploadFichier',
    component: UploadFichierPage,
    meta: { requiresAuth: true }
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