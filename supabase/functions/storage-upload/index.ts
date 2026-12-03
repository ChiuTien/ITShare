
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@5';

const bucketName = 'ITShare_bucket';
const firebaseProjectId = 'partagefichier-70b3b';

const supabaseUrl = Deno.env.get('SUPABASE_URL')
  ?.replace(/\/+$/, '')
  .replace(/\/rest\/v1$/, '');

const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const firebaseKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

function respond(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

function getStorageAdmin() {
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error('Supabase Storage server configuration is missing.');
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function getFirebaseUid(request: Request): Promise<string | null> {
  const authorization = request.headers.get('Authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(match[1], firebaseKeys, {
      issuer: `https://securetoken.google.com/${firebaseProjectId}`,
      audience: firebaseProjectId,
    });

    return typeof payload.sub === 'string' && payload.sub
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}

/**
 * Vérifier que l'utilisateur est membre du groupe.
 * Cette vérification ne dépend pas de PeutEnvoyer.
 */
async function estMembreDuGroupe(
  firebaseToken: string,
  groupId: string,
  uid: string,
): Promise<boolean> {

  const cheminMembre = [
    'https://firestore.googleapis.com/v1/projects',
    firebaseProjectId,
    'databases/(default)/documents/groups123',
    encodeURIComponent(groupId),
    'membres',
    encodeURIComponent(uid),
  ].join('/');

  const response = await fetch(cheminMembre, {
    headers: {
      Authorization: `Bearer ${firebaseToken}`,
    },
  });

  if (response.status === 403 || response.status === 404) {
    return false;
  }

  if (!response.ok) {
    throw new Error(`Firestore returned HTTP ${response.status}.`);
  }

  return true;
}

/**
 * Vérifier la permission d'envoi.
 * Utilisée uniquement pour l'upload.
 */
async function peutEnvoyerDansGroupe(
  firebaseToken: string,
  groupId: string,
  uid: string,
): Promise<boolean> {

  const cheminMembre = [
    'https://firestore.googleapis.com/v1/projects',
    firebaseProjectId,
    'databases/(default)/documents/groups123',
    encodeURIComponent(groupId),
    'membres',
    encodeURIComponent(uid),
  ].join('/');

  const response = await fetch(cheminMembre, {
    headers: {
      Authorization: `Bearer ${firebaseToken}`,
    },
  });

  if (response.status === 403 || response.status === 404) {
    return false;
  }

  if (!response.ok) {
    throw new Error(`Firestore returned HTTP ${response.status}.`);
  }

  const membre = await response.json() as {
    fields?: {
      PeutEnvoyer?: {
        booleanValue?: boolean;
      };
    };
  };

  return membre.fields?.PeutEnvoyer?.booleanValue === true;
}

/**
 * Vérifier que le fichier demandé existe
 * bien dans les métadonnées Firestore du groupe.
 */
async function verifierFichierFirestore(
  firebaseToken: string,
  groupId: string,
  fichierId: string,
  cheminStockage: string,
): Promise<boolean> {

  const cheminFichier = [
    'https://firestore.googleapis.com/v1/projects',
    firebaseProjectId,
    'databases/(default)/documents/groups123',
    encodeURIComponent(groupId),
    'fichiers',
    encodeURIComponent(fichierId),
  ].join('/');

  const response = await fetch(cheminFichier, {
    headers: {
      Authorization: `Bearer ${firebaseToken}`,
    },
  });

  if (response.status === 403 || response.status === 404) {
    return false;
  }

  if (!response.ok) {
    throw new Error(`Firestore returned HTTP ${response.status}.`);
  }

  const document = await response.json() as {
    fields?: {
      cheminStockage?: {
        stringValue?: string;
      };
    };
  };

  return document.fields?.cheminStockage?.stringValue === cheminStockage;
}

Deno.serve(async (request: Request) => {

  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return respond({ error: 'Method not allowed.' }, 405);
  }

  const firebaseUid = await getFirebaseUid(request);

  const authorization = request.headers.get('Authorization');
  const firebaseToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!firebaseUid || !firebaseToken) {
    return respond({
      error: 'Valid Firebase authentication is required.'
    }, 401);
  }

  let body: {
    action?: unknown;
    groupId?: unknown;
    extension?: unknown;
    cheminStockage?: unknown;
    fichierId?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return respond({ error: 'Invalid JSON body.' }, 400);
  }

  try {

    // ==========================================
    // 1. UPLOAD
    // ==========================================

    if (body.action === 'create-upload') {

      const { groupId, extension } = body;

      if (
        typeof groupId !== 'string'
        || !groupId.trim()
        || groupId.includes('/')
        || groupId === '.'
        || groupId === '..'
        || typeof extension !== 'string'
        || (extension && !/^[a-z0-9]{1,10}$/i.test(extension))
      ) {
        return respond({ error: 'Invalid group ID or file extension.' }, 400);
      }

      if (!await peutEnvoyerDansGroupe(firebaseToken, groupId, firebaseUid)) {
        return respond({
          error: 'You do not have permission to upload to this group.'
        }, 403);
      }

      const cheminStockage =
        `${groupId}/${firebaseUid}/${crypto.randomUUID()}${extension ? `.${extension.toLowerCase()}` : ''}`;

      const { data, error } = await getStorageAdmin()
        .storage
        .from(bucketName)
        .createSignedUploadUrl(cheminStockage);

      if (error) {
        console.error('Could not create a signed upload token:', error.message);
        return respond({ error: 'Could not prepare the file upload.' }, 500);
      }

      return respond({
        cheminStockage,
        token: data.token,
      });
    }

    // ==========================================
    // 2. DOWNLOAD
    // ==========================================

    if (body.action === 'create-download') {

      const { groupId, fichierId, cheminStockage } = body;

      if (
        typeof groupId !== 'string'
        || !groupId.trim()
        || groupId.includes('/')
        || groupId === '.'
        || groupId === '..'
        || typeof fichierId !== 'string'
        || !fichierId.trim()
        || typeof cheminStockage !== 'string'
      ) {
        return respond({ error: 'Invalid download information.' }, 400);
      }

      // Vérifier la structure du chemin
      const segments = cheminStockage.split('/');

      if (
        segments.length !== 3
        || segments[0] !== groupId
        || !segments[1]
        || !segments[2]
      ) {
        return respond({ error: 'Invalid storage path.' }, 400);
      }

      // Vérifier l'appartenance au groupe
      if (!await estMembreDuGroupe(firebaseToken, groupId, firebaseUid)) {
        return respond({
          error: 'You are not a member of this group.'
        }, 403);
      }

      // Vérifier que les métadonnées Firestore correspondent au fichier
      if (!await verifierFichierFirestore(
        firebaseToken,
        groupId,
        fichierId,
        cheminStockage
      )) {
        return respond({
          error: 'File not found or access denied.'
        }, 404);
      }

      // Générer une URL temporaire valable 60 secondes
      const { data, error } = await getStorageAdmin()
        .storage
        .from(bucketName)
        .createSignedUrl(cheminStockage, 60);

      if (error) {
        console.error('Could not create download URL:', error.message);

        return respond({
          error: 'Could not prepare the file download.'
        }, 500);
      }

      return respond({
        url: data.signedUrl
      });
    }

    // ==========================================
    // 3. DELETE ORPHAN
    // ==========================================

    if (body.action === 'delete-orphan') {

      if (typeof body.cheminStockage !== 'string') {
        return respond({ error: 'Invalid storage path.' }, 400);
      }

      const [groupId, pathUid, fileName, ...remainingSegments] =
        body.cheminStockage.split('/');

      if (
        !groupId
        || groupId === '.'
        || groupId === '..'
        || pathUid !== firebaseUid
        || !fileName
        || remainingSegments.length
      ) {
        return respond({ error: 'File deletion is not authorized.' }, 403);
      }

      const { error } = await getStorageAdmin()
        .storage
        .from(bucketName)
        .remove([body.cheminStockage]);

      if (error) {
        console.error('Could not remove the orphaned file:', error.message);

        return respond({
          error: 'Could not remove the uploaded file.'
        }, 500);
      }

      return respond({ ok: true });
    }

    return respond({ error: 'Unsupported storage action.' }, 400);

  } catch (error) {

    console.error('Storage function failed:', error);

    return respond({ error: 'Storage request failed.' }, 500);
  }
});
