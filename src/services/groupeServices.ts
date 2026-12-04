import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';

import { getMesDemandes } from './demandeAdhesionService';
import { db } from './firebase';

import type { Groupe, RoleMembre } from '@/types/firestore';
import { StatutDemande } from '@/types/firestore';

async function getMembre(groupeID: string, uid: string) {
  const membreRef = doc(db, 'groups123', groupeID, 'membres', uid);
  const membreSnap = await getDoc(membreRef);

  if (membreSnap.exists()) {
    return membreSnap;
  }

  return getDoc(doc(db, 'groups123', groupeID, 'membres', uid));
}

function peutGererDemandes(membreData: Record<string, unknown>): boolean {
  return membreData.PeutGererDemande === true ||
    membreData.PeutGererDemandes === true;
}

/**
 * Créer un groupe et ajouter son créateur comme membre gestionnaire.
 */
export async function creerGroupe(
  uid: string,
  nom: string,
  description: string
): Promise<string> {
  const nomNormalise = nom.trim();
  const descriptionNormalisee = description.trim();

  if (!nomNormalise) {
    throw new Error('Le nom du groupe est obligatoire.');
  }

  if (!descriptionNormalisee) {
    throw new Error('La description du groupe est obligatoire.');
  }

  const groupeRef = doc(collection(db, 'groups123'));
  const membreRef = doc(db, 'groups123', groupeRef.id, 'membres', uid);
  const batch = writeBatch(db);

  batch.set(groupeRef, {
    nom: nomNormalise,
    description: descriptionNormalisee,
    date_creation: serverTimestamp(),
    uidCreateur: uid
  });

  batch.set(membreRef, {
    role: 'EMETTEUR',
    PeutEnvoyer: true,
    PeutGererDemande: true,
    date_entree: serverTimestamp()
  });

  await batch.commit();

  return groupeRef.id;
}

/**
 * Récupérer tous les groupes auxquels
 * l'utilisateur connecté appartient.
 */
export async function getMesGroupes(uid: string): Promise<Groupe[]> {
  console.log("UID reçu :", uid);

  const groupesRef = collection(db, 'groups123');
  const groupesSnap = await getDocs(groupesRef);

  console.log("Nombre de groupes :", groupesSnap.size);

  const mesGroupes: Groupe[] = [];

  for (const groupeDoc of groupesSnap.docs) {
    console.log("Groupe trouvé :", groupeDoc.id);

    const membreRef = doc(
      db,
      'groups123',
      groupeDoc.id,
      'membres',
      uid
    );

    const membreSnap = await getDoc(membreRef);

    console.log(
      "Recherche du membre dans",
      groupeDoc.id,
      "Résultat :",
      membreSnap.exists()
    );

    if (membreSnap.exists()) {
      const groupeData = groupeDoc.data();
      const membreData = membreSnap.data();

      mesGroupes.push({
        id: groupeDoc.id,
        nom: groupeData.nom,
        description: groupeData.description,
        date_creation: groupeData.date_creation,
        role: membreData.role as RoleMembre,
        PeutEnvoyer: membreData.PeutEnvoyer
      });
    }
  }

  console.log("Mes groupes :", mesGroupes);

  return mesGroupes;
}

/**
 * Récupérer les groupes que l'utilisateur
 * n'a pas encore rejoints et pour lesquels
 * il n'a pas de demande en attente ou acceptée.
 */
export async function getGroupesDecouverte(uid: string): Promise<Groupe[]> {
  const groupesRef = collection(db, 'groups123');
  const groupesSnap = await getDocs(groupesRef);

  // Récupérer les demandes de l'utilisateur
  const demandes = await getMesDemandes(uid);

  const demandesActives = demandes
    .filter(d => d.status !== StatutDemande.REFUSEE)
    .map(d => d.groupId);

  const groupesDisponibles: Groupe[] = [];

  for (const groupeDoc of groupesSnap.docs) {
    const membreSnap = await getMembre(groupeDoc.id, uid);

    const dejaMembre = membreSnap.exists();
    const demandeActive = demandesActives.includes(groupeDoc.id);

    if (!dejaMembre && !demandeActive) {
      const groupeData = groupeDoc.data();

      groupesDisponibles.push({
        id: groupeDoc.id,
        nom: groupeData.nom,
        description: groupeData.description,
        date_creation: groupeData.date_creation
      });
    }
  }

  return groupesDisponibles;
}
/**
 * Récupérer les groupes dans lesquels
 * l'utilisateur peut gérer les demandes.
 */
export async function getGroupesGerables(
  uid: string
): Promise<Groupe[]> {

  // 1. Récupérer tous les groupes
  const groupesRef = collection(db, 'groups123');
  const groupesSnap = await getDocs(groupesRef);

  const groupesGerables: Groupe[] = [];

  // 2. Parcourir chaque groupe
  for (const groupeDoc of groupesSnap.docs) {

    // 3. Récupérer le document membre de l'utilisateur
    const membreSnap = await getMembre(groupeDoc.id, uid);

    // 4. Vérifier son autorisation
    if (
      membreSnap.exists() &&
      peutGererDemandes(membreSnap.data())
    ) {
      const groupeData = groupeDoc.data();

      groupesGerables.push({
        id: groupeDoc.id,
        nom: groupeData.nom,
        description: groupeData.description,
        date_creation: groupeData.date_creation,
        role: membreSnap.data().role as RoleMembre,
        PeutEnvoyer: membreSnap.data().PeutEnvoyer
      });
    }
  }

  return groupesGerables;
}