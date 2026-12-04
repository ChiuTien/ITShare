import { doc, getDoc, setDoc } from 'firebase/firestore';

import { db } from './firebase';

export async function publierNomUtilisateur(
  uid: string,
  nom: string
): Promise<void> {
  const nomNormalise = nom.trim();

  if (!nomNormalise) {
    throw new Error('Le nom public ne peut pas être vide.');
  }

  await setDoc(doc(db, 'users_public', uid), { nom: nomNormalise });
}

export async function getNomsPublicsUtilisateurs(
  uids: string[]
): Promise<Record<string, string>> {
  const noms = await Promise.all(
    [...new Set(uids)].map(async (uid) => {
      const profil = await getDoc(doc(db, 'users_public', uid));
      const nom = profil.exists() ? profil.data().nom : undefined;

      return [uid, typeof nom === 'string' ? nom : ''] as const;
    })
  );

  return Object.fromEntries(noms);
}
