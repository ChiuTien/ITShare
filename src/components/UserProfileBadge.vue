<template>
  <div class="profile-badge" slot="end" v-if="utilisateur">
    <div class="profile-info">
      <span class="profile-name">{{ utilisateur.nom }}</span>
    </div>

    <ion-icon :icon="personCircleOutline" class="profile-icon" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

import { IonIcon } from '@ionic/vue';
import { personCircleOutline } from 'ionicons/icons';

import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

import { auth, db } from '@/services/firebase';

interface Utilisateur {
  nom: string;
  email: string;
}

const utilisateur = ref<Utilisateur | null>(null);

let unsubscribe: (() => void) | null = null;

onMounted(() => {
  unsubscribe = onAuthStateChanged(auth, async (user) => {

    if (!user) {
      utilisateur.value = null;
      return;
    }

    try {
      const userRef = doc(db, 'users123', user.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const data = userSnap.data();

        utilisateur.value = {
          nom: data.nom || user.email || 'Utilisateur',
          email: data.email || user.email || ''
        };
      } else {
        utilisateur.value = {
          nom: user.displayName || user.email || 'Utilisateur',
          email: user.email || ''
        };
      }

    } catch (error) {
      console.error("Erreur récupération profil :", error);

      utilisateur.value = {
        nom: user.email || 'Utilisateur',
        email: user.email || ''
      };
    }
  });
});

onUnmounted(() => {
  if (unsubscribe) {
    unsubscribe();
  }
});
</script>

<style scoped>
.profile-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  margin-left: auto;
}

.profile-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.profile-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--ion-color-dark);
}

.profile-icon {
  font-size: 32px;
  color: var(--ion-color-primary);
}
</style>