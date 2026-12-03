import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';

initializeApp();

const db = getFirestore();

export const ajouterMembreApresAcceptation = onDocumentUpdated('demande_adhesion/{demandeId}', async (event) => {
  const avant = event.data?.before.data();
  const apres = event.data?.after.data();

  if (!avant || !apres || avant.status === 'ACCEPTEE' || apres.status !== 'ACCEPTEE') {
    return;
  }

  const userId = apres.userId ?? apres.userID;
  const groupId = apres.groupId ?? apres.groupID;

  if (typeof userId !== 'string' || typeof groupId !== 'string') {
    throw new Error(`Demande ${event.params.demandeId} sans userId ou groupId valide.`);
  }

  const membreRef = db.collection('groups123').doc(groupId).collection('membres').doc(userId);

  await db.runTransaction(async (transaction) => {
    const membreSnap = await transaction.get(membreRef);

    if (membreSnap.exists) {
      logger.info('Le membre existe déjà; aucune création nécessaire.', {
        demandeId: event.params.demandeId,
        groupId,
        userId,
      });
      return;
    }

    transaction.create(membreRef, {
      role: 'RECEPTEUR',
      PeutEnvoyer: false,
      date_entree: FieldValue.serverTimestamp(),
    });
  });

  logger.info('Membre ajouté après acceptation de la demande.', {
    demandeId: event.params.demandeId,
    groupId,
    userId,
  });
});
