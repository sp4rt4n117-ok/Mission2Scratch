/**
 * Configuration centrale — Mission 1 (4e/5e Technologie : Mécanique de saut Scratch)
 * Version 4.0 — Accessible (français simple, Étape 0 guidée, labo visuel, guide débutant Scratch).
 * Mode standalone_window (compatible double-clic file:// et GitHub Pages, zéro CDN).
 */
window.M1Config = {
  APP_VERSION: "4.0.0",
  MISSION_ID: "4E_SCRATCH_M1_V4",
  MISSION_TITLE: "Mission 1 — Coder la mécanique de saut d'un personnage dans Scratch",

  // =========================================================================
  // CONFIGURATION GOOGLE SHEETS (À REMPLIR APRÈS DÉPLOIEMENT DE Code.gs)
  // Laisser vide "" pour tester en Mode Test Local sans erreur réseau.
  // =========================================================================
  SHEETS_WEBAPP_URL: "https://script.google.com/macros/s/AKfycbwL3wCGC3rqMs51G5o9wy00UqKK0vGgamgv0Addk8NePHP4lqf0G9_JWwssHcf5XPL5bQ/exec",

  // Liste officielle des classes (4°A à 4°L)
  CLASSES: [
    "4°A", "4°B", "4°C", "4°D", "4°E", "4°F",
    "4°G", "4°H", "4°I", "4°J", "4°K", "4°L"
  ],

  // Barème facilitant sur 20 points : 12 pts activités guidées (3 + 6 + 3) + 8 pts .sb3
  SCORING: {
    PREEX0_MAX: 3.0,          // 5 questions didactiques (0.5 pt chacune) + 0.5 pt test du labo
    PREEX1_MAX: 6.0,          // 6 emplacements de l'algorigramme (1 pt chacun)
    PREEX2_MAX: 3.0,          // 2 chasses au bug (1.5 pt chacune : 0.5 pt bloc + 1 pt correction)
    SB3_MAX: 8.0,             // Analyse structurelle & simulation physique du .sb3
    KEYPRESSED_PENALTY: 0.1,  // Malus léger (-0.1 pt) si "quand touche pressée" au lieu de "répéter indéfiniment"
    FREE_ATTEMPTS_PREEX: 3,   // 3 essais gratuits par étape avant malus léger
    RETRY_PENALTY: 0.25,      // -0.25 pt par essai supplémentaire au-delà de 3
    MAX_RETRY_PENALTY: 1.0    // Pénalité anti-tâtonnement plafonnée à -1 pt par étape
  },

  // Critères visuels du saut (simulation physique à 30 FPS sur scène Scratch 360px)
  JUMP_VISUAL: {
    MIN_HEIGHT_PX: 25,
    MAX_HEIGHT_PX: 280,
    MIN_AIR_TIME_SEC: 0.25,
    MAX_AIR_TIME_SEC: 2.80
  },

  // ÉTAPE 0 : Questions didactiques très simples pour comprendre comment inventer un saut (5 x 0.5 + 0.5 labo = 3 pts)
  PREEX0_QUESTIONS: [
    {
      id: "d1",
      title: "1. Monter et descendre : quel axe bouge ?",
      text: "Regarde le dessin des axes dans Scratch. Pour faire MONTER ou DESCENDRE un personnage, quelle lettre doit changer ?",
      visual: "axes",
      options: [
        { id: "a", text: "La lettre x (gauche / droite)" },
        { id: "b", text: "La lettre y (haut / bas)" }
      ],
      expected: "b",
      hint: "Regarde la flèche verticale (haut / bas) sur le dessin : c'est la lettre y."
    },
    {
      id: "d2",
      title: "2. Lancer le saut vers le haut",
      text: "On utilise une boîte mémoire (une variable) appelée « gravité ». Elle ajoute son nombre à y tout le temps. Pour faire MONTER le personnage au début du saut, quel nombre faut-il mettre dans « gravité » ?",
      visual: "impulse",
      options: [
        { id: "a", text: "Un nombre positif (exemple : 15)" },
        { id: "b", text: "Un nombre négatif (exemple : -15)" },
        { id: "c", text: "Le nombre 0" }
      ],
      expected: "a",
      hint: "Teste dans le mini-labo ci-dessus ! Pour monter, y doit augmenter (+), donc il faut un nombre positif."
    },
    {
      id: "d3",
      title: "3. Ralentir puis retomber",
      text: "Le personnage est maintenant en l'air. Que faut-il faire à la variable « gravité » à chaque instant pour qu'il ralentisse en haut, puis retombe ?",
      visual: "fall",
      options: [
        { id: "a", text: "Ne rien changer (elle reste à 15)" },
        { id: "b", text: "Enlever un peu à chaque instant (exemple : ajouter -1)" },
        { id: "c", text: "Ajouter +1 à chaque instant" }
      ],
      expected: "b",
      hint: "Si tu mets Gravité = 0 dans le mini-labo, le personnage s'envole pour toujours ! Il faut enlever -1 à chaque instant."
    },
    {
      id: "d4",
      title: "4. S'arrêter sur le sol",
      text: "Le personnage retombe et touche enfin le sol. Que doit devenir la variable « gravité » pour qu'il s'arrête sans traverser le sol ?",
      visual: "land",
      options: [
        { id: "a", text: "Elle doit redevenir 0" },
        { id: "b", text: "Elle doit rester à -15" },
        { id: "c", text: "Elle doit passer à +15" }
      ],
      expected: "a",
      hint: "Quand gravité = 0, on ajoute 0 à y : le personnage ne bouge plus verticalement !"
    },
    {
      id: "d5",
      title: "5. Empêcher le personnage de voler dans le ciel",
      text: "On veut que le personnage saute quand on appuie sur Espace, MAIS PAS quand il est déjà en l'air. Quelles 2 choses doivent être vraies EN MÊME TEMPS ?",
      visual: "antifly",
      options: [
        { id: "a", text: "Touche Espace pressée seulement" },
        { id: "b", text: "Touche Espace pressée ET le personnage touche le Sol" },
        { id: "c", text: "Le personnage touche le bord gauche" }
      ],
      expected: "b",
      hint: "Dans la vraie vie, tu peux sauter seulement si tes pieds touchent le sol !"
    }
  ],

  // ÉTAPE 1 : Algorigramme officiel (6 emplacements = 6 pts)
  PREEX1_SLOTS: [
    {
      id: "slot1",
      label: "Test 1",
      shape: "diamond",
      expected: "Touche [Espace] pressée ?",
      hint: "Quel test vérifie si le joueur appuie sur la touche de saut ?"
    },
    {
      id: "slot2",
      label: "Test 2",
      shape: "diamond",
      expected: "Touche [Sol] ?",
      hint: "Quel test vérifie que les pieds du personnage sont bien posés sur le sol ?"
    },
    {
      id: "slot3",
      label: "Action 1",
      shape: "rect",
      expected: "Mettre [gravité] à 15",
      hint: "Quelle action lance le personnage vers le haut ?"
    },
    {
      id: "slot4",
      label: "Test 3",
      shape: "diamond",
      expected: "NON Touche [Sol] ?",
      hint: "Quel test vérifie que le personnage est EN L'AIR (ne touche PAS le sol) ?"
    },
    {
      id: "slot5",
      label: "Action 2",
      shape: "rect",
      expected: "Ajouter -1 à [gravité]",
      hint: "Quelle action répétée ralentit la montée puis fait retomber le personnage ?"
    },
    {
      id: "slot6",
      label: "Action 3",
      shape: "rect",
      expected: "Mettre [gravité] à 0",
      hint: "Quelle action arrête la chute dès que le personnage retouche le sol ?"
    }
  ],

  PREEX1_TOKENS: [
    { text: "Touche [Espace] pressée ?", kind: "test" },
    { text: "Touche [Sol] ?", kind: "test" },
    { text: "Mettre [gravité] à 15", kind: "action" },
    { text: "NON Touche [Sol] ?", kind: "test" },
    { text: "Ajouter -1 à [gravité]", kind: "action" },
    { text: "Mettre [gravité] à 0", kind: "action" },
    { text: "Ajouter 1 à [gravité]", kind: "action" },
    { text: "Aller à x: 0 y: 180", kind: "action" }
  ],

  // ÉTAPE 2 : Chasse au bug sur vrais blocs Scratch 3.0 (3 pts : 0.5 bloc + 1.0 correction par bug)
  PREEX2_BUGS: {
    bugA: {
      title: "Bug A — Le personnage s'envole dans le ciel !",
      expectedBlockId: "a_cond",
      expectedFixId: "a_fix_2",
      fixes: [
        { id: "a_fix_1", text: "Changer 15 en -15 dans « mettre gravité à 15 »." },
        { id: "a_fix_2", text: "Ajouter « ET <touche le [Sol] ?> » dans le bloc si... alors." },
        { id: "a_fix_3", text: "Enlever le bloc « répéter indéfiniment »." },
        { id: "a_fix_4", text: "Remplacer la touche espace par la flèche droite." }
      ]
    },
    bugB: {
      title: "Bug B — Le personnage traverse le sol et tombe à l'infini !",
      expectedBlockId: "b_after",
      expectedFixId: "b_fix_3",
      fixes: [
        { id: "b_fix_1", text: "Remplacer « ajouter -1 » par « ajouter +1 »." },
        { id: "b_fix_2", text: "Enlever le bloc vert « non »." },
        { id: "b_fix_3", text: "Ajouter « mettre [gravité] à 0 » juste après la boucle « répéter jusqu'à »." },
        { id: "b_fix_4", text: "Ajouter « aller à x: 0 y: 0 » dans la boucle." }
      ]
    }
  }
};
