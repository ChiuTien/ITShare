import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  addDoc,
  serverTimestamp,
  runTransaction
} from 'firebase/firestore';

import { db } from './firebase';

import type { DemandeAdhesion } from '@/types/firestore';
import {
  StatutDemande,
  RoleMembre
} from '@/types/firestore';


/**
 * Récupérer toutes les demandes envoyées
 * par un utilisateur.
 */
export async function getMesDemandes(
  uid: string
): Promise<DemandeAdhesion[]> {

  const demandesRef = collection(db, 'demande_adhesion');

  const q = query(
    demandesRef,
    where('userId', '==', uid)
  );

  const demandesSnap = await getDocs(q);

  const demandes: DemandeAdhesion[] = [];

  for (const demandeDoc of demandesSnap.docs) {
    const data = demandeDoc.data();

    const groupeRef = doc(db, 'groups123', data.groupId);
    const groupeSnap = await getDoc(groupeRef);

    demandes.push({
      id: demandeDoc.id,
      userId: data.userId,
      groupId: data.groupId,
      status: data.status as StatutDemande,
      date_envoie: data.date_envoie,
      nomGroupe: groupeSnap.exists()
        ? groupeSnap.data().nom
        : 'Groupe introuvable'
    });
  }

  return demandes;
}


/**
 * Envoyer une demande pour rejoindre un groupe.
 */
export async function envoyerDemande(
  uid: string,
  groupID: string
): Promise<void> {

  // 1. Vérifier si l'utilisateur est déjà membre
  const membreRef = doc(
    db,
    'groups123',
    groupID,
    'membres',
    uid
  );

  const membreSnap = await getDoc(membreRef);

  if (membreSnap.exists()) {
    throw new Error('Tu es déjà membre de ce groupe.');
  }

  // 2. Vérifier si une demande est déjà en attente ou acceptée
  const demandesRef = collection(db, 'demande_adhesion');

  const q = query(
    demandesRef,
    where('userId', '==', uid),
    where('groupId', '==', groupID),
    where('status', 'in', [
      StatutDemande.EN_ATTENTE,
      StatutDemande.ACCEPTEE
    ])
  );

  const demandesSnap = await getDocs(q);

  if (!demandesSnap.empty) {
    throw new Error(
      'Tu as déjà une demande en attente ou acceptée pour ce groupe.'
    );
  }

  // 3. Vérifier si le groupe existe
  const groupeRef = doc(db, 'groups123', groupID);
  const groupeSnap = await getDoc(groupeRef);

  if (!groupeSnap.exists()) {
    throw new Error("Ce groupe n'existe pas.");
  }

  const profilSnap = await getDoc(doc(db, 'users123', uid));
  const nomDemandeur = profilSnap.exists()
    ? profilSnap.data().nom
    : 'Utilisateur inconnu';

  // 4. Enregistrer la demande
  await addDoc(demandesRef, {
    userId: uid,
    groupId: groupID,
    status: StatutDemande.EN_ATTENTE,
    date_envoie: serverTimestamp(),
    nomDemandeur
  });
}


/**
 * Récupérer les demandes en attente reçues
 * pour un groupe.
 */
export async function getDemandesRecues(
  groupID: string
): Promise<DemandeAdhesion[]> {

  const demandesRef = collection(db, 'demande_adhesion');

  const q = query(
    demandesRef,
    where('groupId', '==', groupID),
    where('status', '==', StatutDemande.EN_ATTENTE)
  );

  const snapshot = await getDocs(q);

  const demandes = await Promise.all(
    snapshot.docs.map(async (document) => {

      const data = document.data();

      // Récupérer le profil du demandeur
      const userRef = doc(db, 'users123', data.userId);
      const userSnap = await getDoc(userRef);

      // Priorité au nom du profil
      const nomDemandeur = userSnap.exists()
        ? userSnap.data().nom
        : data.nomDemandeur || 'Utilisateur inconnu';

      return {
        id: document.id,
        userId: data.userId,
        groupId: data.groupId,
        status: data.status as StatutDemande,
        date_envoie: data.date_envoie,
        nomDemandeur
      };
    })
  );

  return demandes;
}

/**
 * Vérifier la permission du membre qui traite
 * la demande, puis accepter et ajouter le membre.
 */
export async function accepterDemande(
  demandeID: string,
  uidGestionnaire: string
): Promise<void> {

  const demandeRef = doc(db, 'demande_adhesion', demandeID);

  await runTransaction(db, async (transaction) => {

    // 1. Récupérer la demande
    const demandeSnap = await transaction.get(demandeRef);

    if (!demandeSnap.exists()) {
      throw new Error('Cette demande n’existe plus.');
    }

    const demandeData = demandeSnap.data();

    if (demandeData.status !== StatutDemande.EN_ATTENTE) {
      throw new Error('Cette demande a déjà été traitée.');
    }

    const groupID = demandeData.groupId;
    const uidDemandeur = demandeData.userId;

    // 2. Vérifier les permissions du gestionnaire
    const gestionnaireRef = doc(
      db,
      'groups123',
      groupID,
      'membres',
      uidGestionnaire
    );

    const gestionnaireSnap = await transaction.get(gestionnaireRef);

    if (
      !gestionnaireSnap.exists() ||
      gestionnaireSnap.data().PeutGererDemande !== true
    ) {
      throw new Error('Tu n’as pas la permission de gérer ce groupe.');
    }

    // 3. Vérifier que le demandeur n'est pas déjà membre
    const membreRef = doc(
      db,
      'groups123',
      groupID,
      'membres',
      uidDemandeur
    );

    const membreSnap = await transaction.get(membreRef);

    if (membreSnap.exists()) {
      throw new Error('Cet utilisateur est déjà membre du groupe.');
    }

    // 4. Accepter la demande
    transaction.update(demandeRef, {
      status: StatutDemande.ACCEPTEE,
      date_acceptation: serverTimestamp(),
      traitePar: uidGestionnaire
    });

    // 5. Ajouter le demandeur comme membre
    transaction.set(membreRef, {
      role: 'RECEPTEUR',
      PeutEnvoyer: false,
      PeutGererDemande: false,
      date_entree: serverTimestamp()
    });

  });
}

/**
 * Vérifier la permission du membre qui traite
 * la demande, puis refuser la demande.
 */
export async function refuserDemande(
  demandeID: string,
  uidGestionnaire: string
): Promise<void> {

  const demandeRef = doc(db, 'demande_adhesion', demandeID);

  await runTransaction(db, async (transaction) => {

    // 1. Récupérer la demande
    const demandeSnap = await transaction.get(demandeRef);

    if (!demandeSnap.exists()) {
      throw new Error('Cette demande n’existe plus.');
    }

    const demandeData = demandeSnap.data();

    if (demandeData.status !== StatutDemande.EN_ATTENTE) {
      throw new Error('Cette demande a déjà été traitée.');
    }

    // 2. Vérifier le gestionnaire
    const gestionnaireRef = doc(
      db,
      'groups123',
      demandeData.groupId,
      'membres',
      uidGestionnaire
    );

    const gestionnaireSnap = await transaction.get(gestionnaireRef);

    if (
      !gestionnaireSnap.exists() ||
      gestionnaireSnap.data().PeutGererDemande !== true
    ) {
      throw new Error('Tu n’as pas la permission de gérer ce groupe.');
    }

    // 3. Refuser la demande
    transaction.update(demandeRef, {
      status: StatutDemande.REFUSEE,
      date_refus: serverTimestamp(),
      traitePar: uidGestionnaire
    });

  });
}