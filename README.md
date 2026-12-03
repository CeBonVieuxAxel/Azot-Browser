# Azot Browser v1.2.0

Azot est un navigateur web minimaliste créé par **Axel LEFEBVRE**. Il utilise des onglets Chromium isolés, une navigation privée en mémoire et une interface sobre pensée pour limiter la consommation de ressources.

## Fonctionnalités

- Onglets Chromium isolés, navigation privée en mémoire, historique local et prise en charge des extensions.
- Blocage natif des requêtes publicitaires et de suivi indésirables.
- Graphe RAM, veille des onglets et mode Hibernation extrême.
- Espaces de travail, vue scindée et palette de commandes `Ctrl+K`.
- Studio de thèmes avec presets JSON personnalisables.
- Azot Vault : coffre-fort local chiffré avec déverrouillage Windows Hello.

## Démarrer depuis les sources

Prérequis : **Node.js 22 LTS (22.12 ou ultérieur)**.

```powershell
npm install
npm start
```

Pour une installation reproductible avec le fichier de verrouillage :

```powershell
npm ci
npm start
```

## Compiler pour Windows

La commande suivante génère les deux exécutables dans `dist/` :

```powershell
npm run dist
```

Fichiers produits :

- `dist/Azot-1.2.0-Portable.exe`
- `dist/Azot-1.2.0-Setup.exe`

Pour régénérer les icônes Windows depuis l’illustration source :

```powershell
npm run icons
```

La source `assets/azot-orbital.png` est convertie en `build/icon.ico`.

## Identité et signature

- Exécutable : `Azot.exe`
- Éditeur : `Axel LEFEBVRE`
- Identifiant Windows : `com.axellefebvre.azot`
- Signature electron-builder : variables `CSC_LINK` et `CSC_KEY_PASSWORD`

## Licence

Azot est distribué sous licence **MIT**. Les notices associées aux composants sont disponibles dans `src/renderer/`.
