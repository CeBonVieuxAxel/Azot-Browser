# AGENTS.md — Règles et Contexte pour Codex CLI (Projet Azot Browser)

Tu travailles sur **Azot**, un navigateur web minimaliste, ultra-fluide, transparent (glassmorphism sobre), sans bloatware, doté d'un moteur de thèmes personnalisables, d'un bloqueur de publicités/trackers natif, d'un support d'extensions Chromium et d'un détecteur de sites malveillants.

## Règles Impératives de Développement
1. **Documentation & Suivi continu (`CHANGELOG_CODEX.md`)** :
   - À **CHAQUE** session ou modification significative, tu DOIS mettre à jour le fichier `CHANGELOG_CODEX.md` à la racine du projet.
   - Indique la date/heure, les fichiers créés/modifiés, un résumé clair des fonctionnalités ajoutées ou corrigées, et les prochaines étapes recommandées.
2. **Philosophie UI/UX ("Zero Bloat & Liquid Fluidity")** :
   - Aucune surcharge visuelle, aucun menu inutile, aucune télémétrie.
   - Interface translucide moderne (`backdrop-filter: blur(...)`, bordures 1px subtiles `rgba(255,255,255,0.08)`), typographie soignée, micro-interactions physiques fluides (60/120 FPS via GPU `transform` et `opacity`).
   - Les animations d'ouverture, de fermeture et de réorganisation des onglets doivent être soignées (ressort/spring ou cubic-bezier fluide, sans saccade).
3. **Architecture & Sécurité** :
   - Séparation stricte `main` / `preload` (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`).
   - Utilisation de `WebContentsView` (API moderne d'Electron) pour le rendu des pages web afin de garantir des performances natives et une superposition UI propre.
   - Le moteur de thèmes doit injecter dynamiquement des CSS Custom Properties (`--azot-bg`, `--azot-surface`, `--azot-accent`, `--azot-blur`, etc.) et sauvegarder les presets en JSON local.
4. **Qualité du Code** :
   - Code modulaire, typé (TypeScript ou JSDoc strict selon la config), commenté en français ou anglais clair, prêt à être exécuté via `npm install && npm start`.
   - Vérifie toujours qu'aucune dépendance lourde ou inutile n'est ajoutée.
