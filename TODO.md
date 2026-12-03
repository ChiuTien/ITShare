# Structure de collection pour la page d'accueil : 
## groups123 : groups123 (collection)
│
├── groupA (document)
│     ├── nom: "Informatique"
│     ├── description: "groupes pour les informatiques"
│     ├── uidCreateur: "uidAlice"
│     └── date_creation: 1 decembre 2026 ....

## users123 : users123 (collection)
│
├── uidAlice (document)
│     ├── nom: "Alice"
│     ├── email: "alice@gmail.com"

## Sous-collection : members 
groups
│
├── groupA
│     ├── nom: "Informatique"
│     │
│     └── members (sous-collection)
│           │
│           ├── uidAlice (document)
│           │     ├── role: "EMMETTEUR"
│           │     ├── PeutEnvoyer: true
│           │     └── date_entree: 8 novembre ...

                    PeutGererDemande


groups123
   │
   └── groupA
       │
       ├── nom
       ├── description
       ├── uidCreateur
       │
       ├── membres (sous-collection)
       │   ├── uid1
       │   ├── uid2
       │   └── uid3
       │
       └── fichiers (sous-collection)
           │
           ├── fichier1
           │   ├── nom
           │   ├── description
           │   ├── extension
           │   ├── taille
           │   ├── typeMime
           │   ├── cheminStockage
           │   ├── uidEmetteur
           │   └── date_envoie
           │
           └── fichier2
               ├── ...
               
## demande_adhesion : 
demande_adhesion (collection)
│
├── DemandeA (document)
│     ├── userId: "uidAlice"
│     ├── groupId: "groupA"
│     ├── status: "EN_ATTENTE"
│     ├── date_envoie: 10 novembre ...
        date_acceptation : 


## Objectif : lors de l'authentification enregistrer automatiquement la collection users 
- creation de fonction dans LoginPage.vue : createUserProfile et modification de la fonction submitAuth 