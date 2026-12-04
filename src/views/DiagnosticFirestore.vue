<template>
  <ion-page class="diag-page">
    <ion-header class="diag-header">
      <ion-toolbar class="top-bar">
        <ion-buttons slot="start">
          <ion-back-button default-href="/home" class="back-btn" />
        </ion-buttons>
        <ion-title class="title">Diagnostic Firestore</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="diag-content">
      <PageRefresher :on-refresh="chargerDonnees" />

      <div class="bg-blob bg-blob-blue"></div>
      <div class="bg-blob bg-blob-green"></div>

      <div class="content-wrapper">
        <!-- Hero -->
        <header class="hero">
          <div class="hero-icon">
            <ion-icon :icon="bugOutline" />
          </div>
          <h1>Diagnostic Firestore</h1>
          <p>Vérifie la structure des données lues depuis Firestore.</p>
        </header>

        <!-- Bouton actualiser -->
        <ion-button expand="block" class="refresh-btn" :disabled="chargement" @click="chargerDonnees">
          <ion-spinner v-if="chargement" name="crescent" size="small" />
          <template v-else>
            <ion-icon :icon="refreshOutline" slot="start" />
            Actualiser les données
          </template>
        </ion-button>

        <!-- Loading -->
        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <p>Chargement des données...</p>
        </div>

        <!-- Erreur -->
        <div v-if="erreur && !chargement" class="error-box">
          <ion-icon :icon="alertCircleOutline" class="error-icon" />
          <span>{{ erreur }}</span>
        </div>

        <!-- Résultat -->
        <div v-if="diagnostic && !chargement" class="result-block">
          <div class="section-head">
            <h2>Résultat du diagnostic</h2>
          </div>

          <pre class="diag-pre">{{ diagnostic }}</pre>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
// ===== PARTIE MÉTIER INCHANGÉE =====
import { ref } from 'vue';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonButton,
  IonSpinner,
  IonIcon,
  onIonViewWillEnter,
} from '@ionic/vue';

import { bugOutline, refreshOutline, alertCircleOutline } from 'ionicons/icons';

import { collection, doc, getDoc, getDocs } from 'firebase/firestore';

import { auth, db } from '@/services/firebase';
import PageRefresher from '@/components/PageRefresher.vue';

const chargement = ref(false);
const erreur = ref('');
const diagnostic = ref('');

async function chargerDonnees() {
  chargement.value = true;
  erreur.value = '';
  diagnostic.value = '';

  try {
    const uid = auth.currentUser?.uid;

    if (!uid) {
      throw new Error('Aucun utilisateur connecté.');
    }

    const resultat: any = {
      utilisateurConnecte: {
        uid: uid,
        email: auth.currentUser?.email,
      },
      documentUtilisateur: null,
      groupes: [],
    };

    // 1. Lire le document de l'utilisateur
    const userRef = doc(db, 'users123', uid);
    const userSnap = await getDoc(userRef);

    resultat.documentUtilisateur = {
      chemin: userRef.path,
      existe: userSnap.exists(),
      donnees: userSnap.exists() ? userSnap.data() : null,
    };

    // 2. Récupérer tous les groupes
    const groupesRef = collection(db, 'groups123');
    const groupesSnap = await getDocs(groupesRef);

    resultat.nombreGroupes = groupesSnap.size;

    // 3. Parcourir chaque groupe et ses membres
    for (const groupeDoc of groupesSnap.docs) {
      const membresRef = collection(db, 'groups123', groupeDoc.id, 'membres');

      const membresSnap = await getDocs(membresRef);

      const membres: any[] = [];

      membresSnap.forEach((membreDoc) => {
        membres.push({
          idDocument: membreDoc.id,
          chemin: membreDoc.ref.path,
          donnees: membreDoc.data(),
          correspondAuUtilisateurConnecte: membreDoc.id === uid,
        });
      });

      resultat.groupes.push({
        idDocument: groupeDoc.id,
        chemin: groupeDoc.ref.path,
        donnees: groupeDoc.data(),
        nombreMembres: membresSnap.size,
        membres: membres,
      });
    }

    diagnostic.value = JSON.stringify(resultat, null, 2);

    console.log('DIAGNOSTIC FIRESTORE :', resultat);
  } catch (e: any) {
    erreur.value = e.message || 'Erreur lors de la lecture Firestore.';
    console.error('Erreur diagnostic :', e);
  } finally {
    chargement.value = false;
  }
}

onIonViewWillEnter(() => {
  chargerDonnees();
});
</script>

<style scoped>
/* ===== Base ===== */
.diag-page {
  --ion-background-color: #f3f8f9;
}

.diag-content {
  --background: linear-gradient(180deg, #e6f7f1 0%, #eef6ff 100%);
  position: relative;
  overflow: hidden;
}

.bg-blob {
  position: fixed;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.35;
  z-index: 0;
  pointer-events: none;
}
.bg-blob-blue {
  top: -100px;
  right: -100px;
  width: 280px;
  height: 280px;
  background: radial-gradient(circle, #3b82f6 0%, #60a5fa 100%);
}
.bg-blob-green {
  bottom: -120px;
  left: -120px;
  width: 320px;
  height: 320px;
  background: radial-gradient(circle, #10b981 0%, #34d399 100%);
}

.content-wrapper {
  position: relative;
  z-index: 1;
  padding: 22px 16px 40px;
  max-width: 720px;
  margin: 0 auto;
}

/* ===== Header ===== */
.diag-header {
  box-shadow: none;
}

.top-bar {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --color: #ffffff;
  --min-height: 56px;
}

.title {
  font-weight: 800;
  letter-spacing: -0.2px;
  font-size: 17px;
  color: #ffffff;
}

.back-btn {
  --color: #ffffff;
}

/* ===== Hero ===== */
.hero {
  text-align: center;
  margin-bottom: 22px;
}

.hero-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 14px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 30px;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.35);
}

.hero h1 {
  margin: 0 0 6px;
  font-size: 21px;
  font-weight: 800;
  color: #1f2d3d;
  letter-spacing: -0.3px;
}

.hero p {
  margin: 0;
  font-size: 13.5px;
  color: #5b6b7a;
}

/* ===== Bouton refresh ===== */
.refresh-btn {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --background-hover: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --background-activated: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --border-radius: 14px;
  --box-shadow: 0 8px 22px rgba(59, 130, 246, 0.32);
  --color: #ffffff;
  height: 50px;
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.2px;
  text-transform: none;
  margin: 0 0 18px;
}
.refresh-btn::part(native) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

/* ===== Loading ===== */
.etat {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 24px 0;
  gap: 12px;
  color: #6b7c8c;
  font-size: 13px;
}
.etat ion-spinner {
  color: #10b981;
}

/* ===== Error ===== */
.error-box {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: #fef2f2;
  border-left: 3px solid #ef4444;
  color: #b91c1c;
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 13px;
  margin: 0 0 16px;
  line-height: 1.45;
}

.error-icon {
  font-size: 18px;
  flex-shrink: 0;
  margin-top: 1px;
}

/* ===== Résultat ===== */
.result-block {
  margin-top: 4px;
}

.section-head {
  margin: 0 4px 10px;
}

.section-head h2 {
  font-size: 16px;
  font-weight: 800;
  color: #1f2d3d;
  margin: 0;
  letter-spacing: -0.2px;
}

.diag-pre {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  background: #0f172a;
  color: #d1fae5;
  padding: 16px;
  border-radius: 14px;
  font-size: 12px;
  line-height: 1.55;
  font-family: 'SF Mono', 'Fira Code', 'Menlo', Consolas, monospace;
  border: 1px solid rgba(16, 185, 129, 0.25);
  box-shadow:
    0 6px 20px rgba(15, 23, 42, 0.25),
    inset 0 0 0 1px rgba(255, 255, 255, 0.02);
  max-height: 70vh;
  overflow: auto;
}

/* ===== Mobile ===== */
@media (max-width: 380px) {
  .content-wrapper {
    padding: 16px 12px 30px;
  }
  .hero-icon {
    width: 56px;
    height: 56px;
    border-radius: 17px;
    font-size: 26px;
  }
  .hero h1 {
    font-size: 19px;
  }
  .diag-pre {
    padding: 12px;
    font-size: 11px;
    border-radius: 12px;
  }
}
</style>
