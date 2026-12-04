<template>
  <ion-page class="auth-page">
    <ion-content :fullscreen="true" class="auth-content">
      <!-- Décoration de fond (blobs vert/bleu) -->
      <div class="bg-blob bg-blob-blue"></div>
      <div class="bg-blob bg-blob-green"></div>

      <div class="auth-wrapper">
        <!-- Logo / marque façon Instagram -->
        <div class="brand">
          <div class="brand-logo">
            <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
          </div>
          <h1 class="brand-name">ITShare</h1>
          <p class="brand-tagline">
            {{ isRegister
              ? 'Inscris-toi pour partager des fichiers en ligne'
              : 'Connecte-toi pour accéder à tes partages' }}
          </p>
        </div>

        <!-- Carte du formulaire -->
        <div class="auth-card">
          <h2 class="card-title">
            {{ isRegister ? 'Créer un compte' : 'Connexion' }}
          </h2>

          <div class="field-group">
            <label class="field-label">Adresse e-mail</label>
            <div class="field-input">
              <ion-icon :icon="mailOutline" class="field-icon" />
              <input
                v-model="email"
                type="email"
                placeholder="exemple@domaine.com"
                autocomplete="email"
                class="native-input"
              />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">Mot de passe</label>
            <div class="field-input">
              <ion-icon :icon="lockClosedOutline" class="field-icon" />
              <input
                v-model="password"
                type="password"
                placeholder="Minimum 6 caractères"
                autocomplete="current-password"
                class="native-input"
              />
            </div>
          </div>

          <ion-text color="danger" v-if="errorMsg">
            <p class="error-text">{{ errorMsg }}</p>
          </ion-text>

          <ion-button
            expand="block"
            class="submit-btn"
            :disabled="loading"
            @click="submitAuth"
          >
            <ion-spinner v-if="loading" name="crescent" />
            <span v-else>{{ isRegister ? "S'inscrire" : 'Se connecter' }}</span>
          </ion-button>

          <div class="divider">
            <span>ou</span>
          </div>

          <ion-button
            expand="block"
            fill="clear"
            class="switch-btn"
            :disabled="loading"
            @click="toggleMode"
          >
            {{ isRegister
              ? 'Déjà un compte ? Se connecter'
              : 'Pas de compte ? Créer un compte' }}
          </ion-button>
        </div>

        <p class="footer-note">© ITShare · Partage sécurisé</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
// ===== PARTIE MÉTIER INCHANGÉE =====
import {
  doc,
  setDoc,
  serverTimestamp
} from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { db } from '@/services/firebase';
import { publierNomUtilisateur } from '@/services/profilService';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonContent,
  IonButton,
  IonText,
  IonSpinner,
  IonIcon,
} from '@ionic/vue';
import {
  mailOutline,
  lockClosedOutline,
} from 'ionicons/icons';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  type User,
} from 'firebase/auth';
import { auth } from '@/services/firebase';

const router = useRouter();

const email = ref('');
const password = ref('');
const isRegister = ref(false);
const loading = ref(false);
const errorMsg = ref('');

function toggleMode() {
  isRegister.value = !isRegister.value;
  errorMsg.value = '';
}
async function createUserProfile(user: User, isNewAccount: boolean) {
  const userRef = doc(db, 'users123', user.uid);
  const nom = user.displayName ?? user.email?.split('@')[0] ?? 'Utilisateur';

  await setDoc(
    userRef,
    {
      nom,
      email: user.email,
      ...(isNewAccount ? { dateCreation: serverTimestamp() } : {})
    },
    { merge: true }
  );

  try {
    await publierNomUtilisateur(user.uid, nom);
  } catch (error) {
    console.error('Erreur de publication du nom utilisateur :', error);
  }
}

function formatError(error: unknown): string {
  const firebaseError = error instanceof FirebaseError ? error : null;

  if (firebaseError?.code === 'permission-denied') {
    return 'Le compte est connecté, mais Firestore refuse la création du profil. Vérifie les règles de users123.';
  }

  const code = firebaseError?.code ?? '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Cette adresse e-mail est déjà utilisée.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    default:
      return `Erreur Firebase (${code || 'inconnue'}): ${firebaseError?.message ?? 'Vérifie ta connexion et les règles Firestore.'}`;
  }
}

async function submitAuth() {
  errorMsg.value = '';

  if (!email.value.trim() || !password.value) {
    errorMsg.value = 'Remplis l’e-mail et le mot de passe.';
    return;
  }

  loading.value = true;

  try {
    let userCredential;

    if (isRegister.value) {
      userCredential = await createUserWithEmailAndPassword(
        auth,
        email.value.trim(),
        password.value
      );
    } else {
      userCredential = await signInWithEmailAndPassword(
        auth,
        email.value.trim(),
        password.value
      );
    }

    await createUserProfile(userCredential.user, isRegister.value);

    await router.replace('/home');

  } catch (err: unknown) {
    console.error(err);
    errorMsg.value = formatError(err);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
/* ===== Layout général ===== */
.auth-page {
  --ion-background-color: #f3f8f9;
}

.auth-content {
  --background: linear-gradient(180deg, #e6f7f1 0%, #eef6ff 100%);
  position: relative;
  overflow: hidden;
}

/* Blobs décoratifs bleu/vert */
.bg-blob {
  position: fixed;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.55;
  z-index: 0;
  pointer-events: none;
}
.bg-blob-blue {
  top: -80px;
  right: -80px;
  width: 260px;
  height: 260px;
  background: radial-gradient(circle, #3b82f6 0%, #60a5fa 100%);
}
.bg-blob-green {
  bottom: -90px;
  left: -90px;
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, #10b981 0%, #34d399 100%);
}

.auth-wrapper {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 32px 20px;
}

/* ===== Marque façon Instagram ===== */
.brand {
  text-align: center;
  margin-bottom: 24px;
}

.brand-logo {
  width: 72px;
  height: 72px;
  margin: 0 auto 14px;
  border-radius: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.35);
}

.brand-name {
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -0.5px;
  margin: 0;
  background: linear-gradient(90deg, #10b981 0%, #3b82f6 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.brand-tagline {
  margin: 8px auto 0;
  max-width: 320px;
  font-size: 14px;
  line-height: 1.4;
  color: #5b6b7a;
}

/* ===== Carte du formulaire ===== */
.auth-card {
  width: 100%;
  max-width: 400px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-radius: 22px;
  padding: 26px 22px 18px;
  box-shadow:
    0 10px 30px rgba(16, 185, 129, 0.10),
    0 4px 12px rgba(59, 130, 246, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.7);
}

.card-title {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: #1f2d3d;
  margin: 0 0 20px;
}

/* ===== Champs personnalisés ===== */
.field-group {
  margin-bottom: 14px;
}

.field-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #4a5b6c;
  margin-bottom: 6px;
  padding-left: 4px;
}

.field-input {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f5f9fb;
  border: 1.5px solid #e2ecf2;
  border-radius: 14px;
  padding: 0 14px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.field-input:focus-within {
  border-color: #10b981;
  background: #ffffff;
  box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.12);
}

.field-icon {
  font-size: 18px;
  color: #3b82f6;
  flex-shrink: 0;
}

.native-input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  font-size: 15px;
  color: #1f2d3d;
  padding: 14px 0;
  min-width: 0;
}

.native-input::placeholder {
  color: #9aa9b6;
}

/* ===== Bouton principal ===== */
.submit-btn {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --background-hover: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --background-activated: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --border-radius: 14px;
  --box-shadow: 0 8px 20px rgba(59, 130, 246, 0.35);
  --color: #ffffff;
  height: 50px;
  margin-top: 8px;
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.2px;
  text-transform: none;
}

/* ===== Séparateur ===== */
.divider {
  display: flex;
  align-items: center;
  text-align: center;
  color: #9aa9b6;
  font-size: 12px;
  margin: 16px 0 6px;
}
.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, #d7e2ea, transparent);
}
.divider span {
  padding: 0 12px;
  font-weight: 600;
  text-transform: lowercase;
}

/* ===== Bouton switch ===== */
.switch-btn {
  --color: #3b82f6;
  --border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  text-transform: none;
  margin-top: 2px;
}

/* ===== Erreur ===== */
.error-text {
  font-size: 13px;
  margin: 4px 0 12px;
  padding: 10px 12px;
  background: #fef2f2;
  border-left: 3px solid #ef4444;
  border-radius: 8px;
  color: #b91c1c;
}

/* ===== Footer ===== */
.footer-note {
  margin-top: 22px;
  font-size: 12px;
  color: #8a9aa8;
  text-align: center;
}

/* ===== Mobile ===== */
@media (max-width: 380px) {
  .auth-wrapper {
    padding: 20px 14px;
  }
  .brand-logo {
    width: 60px;
    height: 60px;
    border-radius: 18px;
  }
  .brand-name {
    font-size: 26px;
  }
  .auth-card {
    padding: 20px 16px 14px;
    border-radius: 18px;
  }
}
</style>