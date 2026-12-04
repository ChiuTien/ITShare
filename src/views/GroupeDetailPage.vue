<template>
  <ion-page class="group-page">
    <ion-header class="group-header">
      <ion-toolbar class="top-bar">
        <ion-buttons slot="start">
          <ion-back-button default-href="/home" class="back-btn" />
        </ion-buttons>
        <ion-title class="title">{{ nomGroupe || 'Mon groupe' }}</ion-title>
      </ion-toolbar>

      <ion-toolbar class="segment-bar">
        <ion-segment v-model="sectionActive" class="custom-segment">
          <ion-segment-button value="membres">
            <ion-label>Membres</ion-label>
          </ion-segment-button>
          <ion-segment-button value="fichiers">
            <ion-label>Fichiers</ion-label>
          </ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="group-content">
      <PageRefresher :on-refresh="chargerDonnees" />

      <div class="bg-blob bg-blob-blue"></div>
      <div class="bg-blob bg-blob-green"></div>

      <div class="content-wrapper">
        <!-- En-tête visuel du groupe -->
        <header class="hero">
          <div class="hero-avatar">
            {{ (nomGroupe || 'G').charAt(0).toUpperCase() }}
          </div>
          <div class="hero-text">
            <h1>{{ nomGroupe || 'Consultation du groupe' }}</h1>
            <p>Consulte les membres et les fichiers partagés dans ce groupe.</p>
          </div>
        </header>

        <!-- Chargement -->
        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <p>Chargement des informations...</p>
        </div>

        <div v-else>
          <!-- ===== SECTION MEMBRES ===== -->
          <section v-if="sectionActive === 'membres'">
            <div class="section-head">
              <h2>Liste des membres</h2>
              <span class="count-pill">{{ membres.length }}</span>
            </div>

            <div v-for="membre in membres" :key="membre.uid" class="member-card">
              <div class="member-top">
                <div class="member-avatar">
                  {{ (membre.nom || 'U').charAt(0).toUpperCase() }}
                </div>
                <div class="member-meta">
                  <h3 class="member-name">{{ membre.nom }}</h3>
                  <p class="member-email">{{ membre.email }}</p>
                </div>
                <span class="role-pill">{{ membre.role || 'Non défini' }}</span>
              </div>

              <div class="member-perms">
                <div class="perm">
                  <span class="perm-label">Peut envoyer</span>
                  <span class="perm-value" :class="membre.PeutEnvoyer ? 'on' : 'off'">
                    <span class="dot"></span>
                    {{ membre.PeutEnvoyer ? 'Oui' : 'Non' }}
                  </span>
                </div>
                <div class="perm">
                  <span class="perm-label">Peut gérer les demandes</span>
                  <span class="perm-value" :class="membre.PeutGererDemande ? 'on' : 'off'">
                    <span class="dot"></span>
                    {{ membre.PeutGererDemande ? 'Oui' : 'Non' }}
                  </span>
                </div>
              </div>
            </div>

            <div v-if="membres.length === 0" class="empty-state">
              <div class="empty-icon">
                <ion-icon :icon="peopleOutline" />
              </div>
              <h3>Aucun membre trouvé</h3>
              <p>Ce groupe n'a pas encore de membres.</p>
            </div>
          </section>

          <!-- ===== SECTION FICHIERS ===== -->
          <section v-if="sectionActive === 'fichiers'">
            <div class="section-head">
              <h2>Fichiers partagés</h2>
              <span class="count-pill">{{ fichiers.length }}</span>
            </div>

            <ion-button
              v-if="peutEnvoyer"
              expand="block"
              class="upload-btn"
              @click="$router.push(`/groupe/${groupId}/upload`)"
            >
              <ion-icon :icon="add" slot="start" />
              Envoyer un fichier
            </ion-button>

            <div v-for="fichier in fichiers" :key="fichier.id" class="file-card">
              <div class="file-top">
                <div class="file-icon">
                  <ion-icon :icon="documentOutline" />
                </div>
                <div class="file-meta">
                  <h3 class="file-name">{{ fichier.nom }}</h3>
                  <p class="file-ext">{{ fichier.extension }}</p>
                </div>
              </div>

              <p v-if="fichier.description" class="file-desc">
                {{ fichier.description }}
              </p>

              <div class="file-info">
                <div class="info-item">
                  <span class="info-label">Taille</span>
                  <span class="info-value">{{ formaterTaille(fichier.taille) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Envoyé par</span>
                  <span class="info-value">
                    {{ fichier.nomEmetteur || fichier.uidEmetteur }}
                  </span>
                </div>
                <div class="info-item">
                  <span class="info-label">Date</span>
                  <span class="info-value">{{ formaterDate(fichier.date_envoie) }}</span>
                </div>
              </div>

              <ion-button
                expand="block"
                class="download-btn"
                :disabled="telechargementsEnCours.includes(fichier.id)"
                @click="telecharger(fichier)"
              >
                <ion-spinner v-if="telechargementsEnCours.includes(fichier.id)" name="crescent" size="small" />
                <span v-else>Télécharger</span>
              </ion-button>
              <div v-if="telechargementsEnCours.includes(fichier.id)" class="download-progress">
                <ion-progress-bar
                  :type="progressionTelechargements[fichier.id] === null ? 'indeterminate' : 'determinate'"
                  :value="(progressionTelechargements[fichier.id] ?? 0) / 100"
                />
                <span>
                  {{
                    progressionTelechargements[fichier.id] === null
                      ? 'Téléchargement en cours…'
                      : `${progressionTelechargements[fichier.id]} %`
                  }}
                </span>
              </div>
            </div>

            <div v-if="fichiers.length === 0" class="empty-state">
              <div class="empty-icon">
                <ion-icon :icon="documentOutline" />
              </div>
              <h3>Aucun fichier partagé</h3>
              <p>Aucun fichier n'a encore été partagé dans ce groupe.</p>
            </div>
          </section>
        </div>

        <div v-if="erreur" class="error-box">
          {{ erreur }}
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
// ===== PARTIE MÉTIER INCHANGÉE =====
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import { add, peopleOutline, documentOutline } from 'ionicons/icons';
import { auth } from '@/services/firebase';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonButton,
  IonIcon,
  IonProgressBar,
  onIonViewWillEnter,
} from '@ionic/vue';

import { collection, doc, getDoc, getDocs } from 'firebase/firestore';

import { db } from '@/services/firebase';
import PageRefresher from '@/components/PageRefresher.vue';
import { getNomsPublicsUtilisateurs } from '@/services/profilService';
import { getFichiersGroupe } from '@/services/partageFichierService';
import { telechargerFichierPartage } from '@/services/partageFichierService';
import type { FichierPartage } from '@/services/partageFichierService';

interface MembreGroupe {
  uid: string;
  nom: string;
  email: string;
  role: string;
  PeutEnvoyer: boolean;
  PeutGererDemande: boolean;
}

const route = useRoute();
const groupId = String(route.params.groupId);

const nomGroupe = ref('');
const sectionActive = ref('membres');
const membres = ref<MembreGroupe[]>([]);
const fichiers = ref<FichierPartage[]>([]);

const chargement = ref(true);
const erreur = ref('');
const peutEnvoyer = ref(false);
const telechargementsEnCours = ref<string[]>([]);
const progressionTelechargements = ref<Record<string, number | null>>({});

async function chargerNomGroupe() {
  const groupeRef = doc(db, 'groups123', groupId);
  const resultat = await getDoc(groupeRef);

  if (resultat.exists()) {
    nomGroupe.value = resultat.data().nom || 'Mon groupe';
  }
}

async function chargerMembres() {
  const membresRef = collection(db, 'groups123', groupId, 'membres');
  const resultat = await getDocs(membresRef);
  const documents = resultat.docs.map((documentMembre) => ({
    uid: documentMembre.id,
    donnees: documentMembre.data(),
  }));
  const nomsPublics = await getNomsPublicsUtilisateurs(
    documents.filter(({ donnees }) => !donnees.nom).map(({ uid }) => uid),
  );

  membres.value = documents.map(({ uid, donnees }) => {
    return {
      uid,
      nom: donnees.nom || nomsPublics[uid] || 'Utilisateur',
      email: donnees.email || '',
      role: donnees.role || '',
      PeutEnvoyer: donnees.PeutEnvoyer === true,
      PeutGererDemande: donnees.PeutGererDemande === true,
    };
  });
}

async function verifierPermissionEnvoi() {
  const uid = auth.currentUser?.uid;

  if (!uid) {
    peutEnvoyer.value = false;
    return;
  }

  const membreRef = doc(db, 'groups123', groupId, 'membres', uid);
  const resultat = await getDoc(membreRef);

  peutEnvoyer.value = resultat.exists() && resultat.data().PeutEnvoyer === true;
}

async function chargerFichiers() {
  try {
    console.log('Chargement des fichiers du groupe :', groupId);
    fichiers.value = await getFichiersGroupe(groupId);
    console.log('Fichiers récupérés :', fichiers.value);
  } catch (e) {
    console.error('Erreur récupération fichiers :', e);
    throw e;
  }
}

async function chargerDonnees() {
  chargement.value = true;
  erreur.value = '';

  try {
    await Promise.all([chargerNomGroupe(), chargerMembres(), chargerFichiers(), verifierPermissionEnvoi()]);
  } catch (e: any) {
    console.error('Erreur de chargement du groupe :', e);
    console.error('Code erreur :', e.code);
    console.error('Message erreur :', e.message);
    erreur.value = `Erreur : ${e.code || ''} - ${e.message || 'Erreur inconnue'}`;
  } finally {
    chargement.value = false;
  }
}

function formaterTaille(taille: number): string {
  if (!taille) return '0 octet';
  if (taille < 1024) {
    return `${taille} octets`;
  }
  if (taille < 1024 * 1024) {
    return `${(taille / 1024).toFixed(2)} Ko`;
  }
  return `${(taille / (1024 * 1024)).toFixed(2)} Mo`;
}

async function telecharger(fichier: FichierPartage) {
  if (telechargementsEnCours.value.includes(fichier.id)) {
    return;
  }

  try {
    telechargementsEnCours.value.push(fichier.id);
    erreur.value = '';
    progressionTelechargements.value[fichier.id] = null;
    await telechargerFichierPartage(groupId, fichier, (pourcentage) => {
      progressionTelechargements.value[fichier.id] = pourcentage;
    });
  } catch (e: any) {
    console.error('Erreur de téléchargement :', e);
    erreur.value = e.message || 'Impossible de télécharger le fichier.';
  } finally {
    telechargementsEnCours.value = telechargementsEnCours.value.filter((id) => id !== fichier.id);
    delete progressionTelechargements.value[fichier.id];
  }
}

function formaterDate(date: any): string {
  if (!date) return 'Date inconnue';

  const valeur = typeof date.toDate === 'function' ? date.toDate() : new Date(date);

  return valeur.toLocaleString('fr-FR');
}

onIonViewWillEnter(chargerDonnees);
</script>

<style scoped>
/* ===== Base ===== */
.group-page {
  --ion-background-color: #f3f8f9;
}

.group-content {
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
  padding: 20px 16px 40px;
  max-width: 640px;
  margin: 0 auto;
}

/* ===== Header ===== */
.top-bar {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --color: #ffffff;
  --min-height: 56px;
}

.title {
  font-weight: 700;
  font-size: 17px;
  letter-spacing: -0.2px;
  color: #ffffff;
}

.back-btn {
  --color: #ffffff;
}

.segment-bar {
  --background: #ffffff;
  --min-height: auto;
  padding: 8px 12px;
  border-bottom: 1px solid #e6eef3;
}

.custom-segment {
  --background: #f2f7fa;
  border-radius: 14px;
  padding: 4px;
}

.custom-segment ion-segment-button {
  --background-checked: #ffffff;
  --color: #5b6b7a;
  --color-checked: #10b981;
  --indicator-color: transparent;
  --border-radius: 10px;
  min-height: 38px;
  font-weight: 600;
  font-size: 13px;
  text-transform: none;
  letter-spacing: 0;
  margin: 0;
  box-shadow: none;
}
.custom-segment ion-segment-button.segment-button-checked {
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.15);
}

/* ===== Hero ===== */
.hero {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 8px 0 22px;
  padding: 18px;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 6px 18px rgba(16, 185, 129, 0.08);
}

.hero-avatar {
  width: 54px;
  height: 54px;
  border-radius: 16px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 22px;
  color: #fff;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 6px 16px rgba(16, 185, 129, 0.3);
}

.hero-text {
  min-width: 0;
  flex: 1;
}

.hero-text h1 {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 800;
  color: #1f2d3d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hero-text p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.4;
  color: #5b6b7a;
}

/* ===== Section head ===== */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 8px 4px 14px;
}

.section-head h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 800;
  color: #1f2d3d;
  letter-spacing: -0.2px;
}

.count-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  background: #e8faf1;
  color: #0e9f6e;
  font-size: 12px;
  font-weight: 700;
}

/* ===== Member card ===== */
.member-card {
  background: #ffffff;
  border-radius: 18px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow:
    0 4px 14px rgba(16, 185, 129, 0.07),
    0 2px 6px rgba(59, 130, 246, 0.05);
  border: 1px solid rgba(226, 236, 242, 0.7);
}

.member-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.member-avatar {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 16px;
  color: #fff;
  background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.28);
}

.member-meta {
  flex: 1;
  min-width: 0;
}

.member-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #1f2d3d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.member-email {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: #6b7c8c;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.role-pill {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  background: #eef4ff;
  color: #2563eb;
  text-transform: capitalize;
}

/* ===== Member perms ===== */
.member-perms {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  border-top: 1px dashed #e2ecf2;
  padding-top: 12px;
}

.perm {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 130px;
}

.perm-label {
  font-size: 11px;
  font-weight: 600;
  color: #8a9aa8;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.perm-value {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  width: fit-content;
  padding: 4px 10px;
  border-radius: 999px;
}

.perm-value .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.perm-value.on {
  background: #e8faf1;
  color: #0e9f6e;
}
.perm-value.on .dot {
  background: #10b981;
}

.perm-value.off {
  background: #f1f5f9;
  color: #64748b;
}
.perm-value.off .dot {
  background: #94a3b8;
}

/* ===== File card ===== */
.file-card {
  background: #ffffff;
  border-radius: 18px;
  padding: 16px;
  margin-bottom: 14px;
  box-shadow:
    0 4px 14px rgba(16, 185, 129, 0.07),
    0 2px 6px rgba(59, 130, 246, 0.05);
  border: 1px solid rgba(226, 236, 242, 0.7);
}

.file-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.file-icon {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 22px;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.28);
}

.file-meta {
  flex: 1;
  min-width: 0;
}

.file-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #1f2d3d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.file-ext {
  margin: 2px 0 0;
  font-size: 11.5px;
  font-weight: 700;
  color: #3b82f6;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}

.file-desc {
  margin: 0 0 12px;
  font-size: 13.5px;
  line-height: 1.5;
  color: #5b6b7a;
}

.file-info {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px;
  background: #f7fbfd;
  border-radius: 12px;
  margin-bottom: 14px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 90px;
}

.info-label {
  font-size: 10.5px;
  font-weight: 600;
  color: #8a9aa8;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.info-value {
  font-size: 12.5px;
  font-weight: 600;
  color: #1f2d3d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ===== Buttons ===== */
.upload-btn {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --background-hover: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --background-activated: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --border-radius: 12px;
  --box-shadow: 0 6px 16px rgba(59, 130, 246, 0.28);
  --color: #ffffff;
  height: 46px;
  font-weight: 700;
  font-size: 14px;
  text-transform: none;
  margin: 0 0 16px;
}

.download-btn {
  --background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%);
  --background-hover: linear-gradient(135deg, #2563eb 0%, #0891b2 100%);
  --background-activated: linear-gradient(135deg, #2563eb 0%, #0891b2 100%);
  --border-radius: 12px;
  --box-shadow: 0 6px 16px rgba(59, 130, 246, 0.25);
  --color: #ffffff;
  height: 44px;
  font-weight: 700;
  font-size: 14px;
  text-transform: none;
  margin: 0;
}

/* ===== Empty state ===== */
.empty-state {
  text-align: center;
  padding: 36px 20px;
  color: #6b7c8c;
}

.empty-icon {
  width: 68px;
  height: 68px;
  margin: 0 auto 12px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e6f7f1 0%, #eef6ff 100%);
  color: #3b82f6;
  font-size: 30px;
}

.empty-state h3 {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 700;
  color: #1f2d3d;
}

.empty-state p {
  margin: 0;
  font-size: 13px;
}

/* ===== Loading ===== */
.etat {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 40px 0;
  gap: 12px;
  color: #6b7c8c;
  font-size: 13px;
}
.etat ion-spinner {
  color: #10b981;
}

/* ===== Error ===== */
.error-box {
  background: #fef2f2;
  border-left: 3px solid #ef4444;
  color: #b91c1c;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 13px;
  margin: 12px 0 0;
}

.download-progress {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  color: #6b7c8c;
  font-size: 12px;
}

.download-progress ion-progress-bar {
  flex: 1;
}

/* ===== Mobile ===== */
@media (max-width: 380px) {
  .content-wrapper {
    padding: 14px 12px 30px;
  }
  .hero {
    padding: 14px;
    border-radius: 16px;
  }
  .hero-avatar {
    width: 46px;
    height: 46px;
    font-size: 18px;
    border-radius: 14px;
  }
  .hero-text h1 {
    font-size: 16px;
  }
  .member-card,
  .file-card {
    padding: 14px;
    border-radius: 16px;
  }
  .member-perms {
    flex-direction: column;
  }
  .file-info {
    flex-direction: column;
  }
}
</style>
