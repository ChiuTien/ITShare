<template>
  <ion-menu
    v-if="isAuthenticated"
    content-id="main-content"
    menu-id="main-menu"
    side="start"
    type="overlay"
    class="app-menu"
  >
    <!-- Header avec dégradé vert → bleu -->
    <ion-header class="menu-header">
      <ion-toolbar class="menu-toolbar">
        <div class="brand">
          <div class="brand-logo">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
          </div>
          <div class="brand-text">
            <h1 class="brand-name">ITShare</h1>
            <p class="brand-tagline">Partage sécurisé</p>
          </div>
        </div>
      </ion-toolbar>
    </ion-header>

    <ion-content class="menu-content">
      <div class="menu-inner">
        <!-- Section Groupes -->
        <div class="menu-section">
          <p class="section-label">Groupes</p>

          <ion-menu-toggle :auto-hide="true">
            <ion-item button router-link="/home" class="menu-item" lines="none">
              <div class="item-icon icon-green">
                <ion-icon :icon="peopleOutline" />
              </div>
              <ion-label>Mes groupes</ion-label>
            </ion-item>
          </ion-menu-toggle>
        </div>

        <!-- Section Demandes -->
        <div class="menu-section">
          <p class="section-label">Demandes</p>

          <ion-menu-toggle :auto-hide="true">
            <ion-item button router-link="/demandes" class="menu-item" lines="none">
              <div class="item-icon icon-blue">
                <ion-icon :icon="mailOutline" />
              </div>
              <ion-label>Mes demandes</ion-label>
            </ion-item>
          </ion-menu-toggle>

          <ion-menu-toggle :auto-hide="true">
            <ion-item button router-link="/demandes-recues" class="menu-item" lines="none">
              <div class="item-icon icon-cyan">
                <ion-icon :icon="mailUnreadOutline" />
              </div>
              <ion-label>Demandes reçues</ion-label>
            </ion-item>
          </ion-menu-toggle>
        </div>

        <div class="menu-section">
          <p class="section-label">Notifications</p>

          <ion-item
            button
            class="menu-item"
            lines="none"
            @click="activerNotifications"
          >
            <div class="item-icon icon-cyan">
              <ion-icon :icon="notificationsOutline" />
            </div>
            <ion-label>Activer les notifications</ion-label>
          </ion-item>
        </div>

        <!-- Footer / signature -->
        <div class="menu-footer">
          <div class="footer-badge">ITShare</div>
          <p>© {{ new Date().getFullYear() }} · Partage sécurisé</p>
        </div>
      </div>
    </ion-content>
  </ion-menu>
</template>

<script setup lang="ts">
// ===== PARTIE MÉTIER INCHANGÉE =====
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { onAuthStateChanged } from 'firebase/auth';
import type { ActionPerformed, PushNotificationSchema } from '@capacitor/push-notifications';
import { useRouter } from 'vue-router';

import {
  IonMenu,
  IonHeader,
  IonToolbar,
  IonContent,
  IonItem,
  IonIcon,
  IonLabel,
  IonMenuToggle,
  alertController
} from '@ionic/vue';

import {
  peopleOutline,
  mailOutline,
  mailUnreadOutline,
  notificationsOutline
} from 'ionicons/icons';

import { auth } from '@/services/firebase';
import {
  activerNotificationsNatives,
  ecouterNotificationsNatives
} from '@/services/pushNotificationService';

const isAuthenticated = ref(false);
const router = useRouter();
let arreterEcouteNotifications: (() => Promise<void>) | undefined;

onAuthStateChanged(auth, (user) => {
  isAuthenticated.value = !!user;
});

onMounted(() => {
  void ecouterNotificationsNatives(afficherNotificationRecue, ouvrirGroupeDepuisNotification)
    .then((arreter) => {
      arreterEcouteNotifications = arreter;
    })
    .catch((error: unknown) => {
      if (
        error instanceof Error
        && error.message === 'Cette fonction est réservée à l’application Android/iOS.'
      ) {
        return;
      }

      console.error('Impossible d’écouter les notifications push :', error);
    });
});

onBeforeUnmount(() => {
  void arreterEcouteNotifications?.();
});

async function ouvrirGroupeDepuisNotification(action: ActionPerformed) {
  const route = action.notification.data?.route;
  if (typeof route === 'string' && route.startsWith('/groupe/')) {
    await router.push(route);
  }
}

async function afficherNotificationRecue(notification: PushNotificationSchema) {
  const alert = await alertController.create({
    header: notification.title || 'ITShare',
    message: notification.body || 'Un nouveau fichier a été partagé.',
    buttons: [
      { text: 'Fermer', role: 'cancel' },
      {
        text: 'Voir le groupe',
        handler: () => {
          const route = notification.data?.route;
          if (typeof route === 'string' && route.startsWith('/groupe/')) {
            void router.push(route);
          }
        },
      },
    ],
  });
  await alert.present();
}

async function activerNotifications() {
  try {
    await activerNotificationsNatives();
    const alert = await alertController.create({
      header: 'Notifications activées',
      message: 'Tu recevras une notification lorsqu’un membre partagera un fichier dans un de tes groupes.',
      buttons: ['OK']
    });
    await alert.present();
  } catch (error) {
    console.error('Erreur lors de l’activation des notifications :', error);
    const alert = await alertController.create({
      header: 'Activation impossible',
      message: error instanceof Error
        ? error.message
        : 'Impossible d’activer les notifications.',
      buttons: ['OK']
    });
    await alert.present();
  }
}
</script>

<style scoped>
/* ===== Menu global ===== */
.app-menu {
  --width: 290px;
  --max-width: 85vw;
}

/* ===== Header ===== */
.menu-header {
  box-shadow: none;
}

.menu-toolbar {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --color: #ffffff;
  --min-height: 84px;
  --padding-start: 0;
  --padding-end: 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
  width: 100%;
}

.brand-logo {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: #ffffff;
  flex-shrink: 0;
}

.brand-text {
  min-width: 0;
  flex: 1;
}

.brand-name {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.3px;
  color: #ffffff;
}

.brand-tagline {
  margin: 1px 0 0;
  font-size: 11.5px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.85);
}

/* ===== Contenu ===== */
.menu-content {
  --background: linear-gradient(180deg, #f3faf7 0%, #eef6ff 100%);
}

.menu-inner {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 18px 12px 20px;
}

/* ===== Sections ===== */
.menu-section {
  margin-bottom: 6px;
}

.section-label {
  margin: 12px 12px 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.2px;
  text-transform: uppercase;
  color: #8a9aa8;
}

/* ===== Item ===== */
.menu-item {
  --background: transparent;
  --background-hover: #ffffff;
  --background-activated: #ffffff;
  --color: #1f2d3d;
  --padding-start: 10px;
  --padding-end: 10px;
  --min-height: 52px;
  --inner-padding-end: 10px;
  border-radius: 14px;
  margin-bottom: 4px;
  font-weight: 600;
  font-size: 14.5px;
  transition: background 0.15s ease, transform 0.15s ease;
}

.menu-item::part(native) {
  border-radius: 14px;
}

.menu-item:hover {
  --background: #ffffff;
}

.menu-item.ion-activated {
  --background: #ffffff;
}

/* État actif via router-link-active (Ionic ajoute la classe sur ion-item) */
.menu-item.router-link-active {
  --background: #ffffff;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.12);
}

.menu-item.router-link-active ion-label {
  color: #0e9f6e;
}

.menu-item.router-link-active .item-icon {
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

/* ===== Icône ===== */
.item-icon {
  width: 36px;
  height: 36px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.icon-green {
  background: #e8faf1;
  color: #0e9f6e;
}

.icon-blue {
  background: #eef4ff;
  color: #2563eb;
}

.icon-cyan {
  background: #ecfeff;
  color: #0891b2;
}

.menu-item ion-label {
  margin-left: 12px;
  font-weight: 600;
  font-size: 14.5px;
  color: #1f2d3d;
  transition: color 0.15s ease;
}

/* ===== Footer ===== */
.menu-footer {
  margin-top: auto;
  padding: 24px 12px 8px;
  text-align: center;
}

.footer-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  color: #ffffff;
  font-weight: 800;
  font-size: 11px;
  letter-spacing: 0.3px;
  margin-bottom: 8px;
}

.menu-footer p {
  margin: 0;
  font-size: 11px;
  color: #9aa9b6;
}

/* ===== Mobile ===== */
@media (max-width: 380px) {
  .app-menu {
    --width: 270px;
  }
  .brand-name {
    font-size: 17px;
  }
  .menu-item {
    --min-height: 48px;
    font-size: 14px;
  }
  .item-icon {
    width: 32px;
    height: 32px;
    font-size: 16px;
  }
}
</style>
