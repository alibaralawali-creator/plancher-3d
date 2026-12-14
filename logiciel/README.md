# Planchers BA — dimensionnement et optimisation (étape 1)

Application web installable (PWA) pour dimensionner et optimiser des planchers en béton armé
selon **GB 50010-2010** et **GB 50009-2012**, avec les règles du cours 混凝土结构实训 (BA.pdf, exemple 11.1).

L'étape 1 traite le **plancher nervuré unidirectionnel** (单向板肋梁楼盖) :
- saisie libre ;
- dimensionnement complet ;
- optimisation par le coût ;
- note de calcul en 中文 / FR / EN.

Tout le calcul se fait dans le navigateur : aucune donnée ne quitte l'appareil, aucun CDN n'est utilisé.

## Lancer l'application

Il faut un petit serveur local : les Web Workers et le service worker ne marchent pas en `file://`.

Depuis la racine du projet (`Rapport Beton Arme`) :

```powershell
python -m http.server 8770 --directory logiciel_plancher
```

Ouvrir ensuite <http://localhost:8770> dans Edge ou Chrome.
Dans Claude Code, la configuration `logiciel_plancher` de `.claude/launch.json` fait la même chose.

## Installer sur PC (hors ligne)

1. Ouvrir <http://localhost:8770> dans **Edge** ou **Chrome**.
2. Cliquer sur le bouton **Installer l'appli** en haut à droite.
   - Sinon, dans Edge : menu `…` → *Applications* → *Installer ce site en tant qu'application*.
   - Sinon, dans Chrome : icône d'installation dans la barre d'adresse.
3. L'appli s'ouvre dans sa propre fenêtre et apparaît dans le menu Démarrer.
   Après la première ouverture, le service worker garde tous les fichiers : elle marche **sans connexion**.

Plus tard, une fois le dossier publié sur GitHub Pages, l'installation se fera depuis l'adresse en ligne.
Le service worker et le manifeste utilisent des chemins relatifs, donc l'appli marche aussi dans un sous-dossier.

Après une modification des fichiers, changer `VERSION` dans `sw.js` pour forcer la mise à jour des appareils installés.

## Utilisation : la maquette 3D « agrandie et complétée »

L'interface reprend la maquette 3D du rapport (`rapport/maquette3d`, non modifiée) et la branche sur le moteur de calcul.
La scène 3D occupe tout l'écran ; elle est **générée à partir des données et des résultats** :
grille quelconque (travées égales ou non), sens des PP, nombre de travées de dalle, sections, poteaux.
Style du rapport : fond papier, accent rouge foncé #9E1B1B, 宋体 / Times New Roman, titres 黑体, tableaux 三线表,
aspect 3D « light + tint » (PP rouge foncé, autres éléments gris béton).

| Bouton du dock | Rôle |
|---|---|
| **Démo** | Démonstration automatique en 12 étapes (structure → dalle → PS → PP → poteaux → chemin des charges → ferraillages → coupe → vue éclatée). Les textes racontent le **projet en cours** avec ses valeurs calculées. Lecture / pause, précédent / suivant, flèches du clavier, Échap. |
| **Vues** | Vues prédéfinies avec transitions de caméra : perspective, dessus, dessous, vue basse, une travée, nœud, aciers de la dalle, de la PS, PP en travée, PP sur appui B, coupe de la PP. |
| **Calques** | Afficher / masquer poteaux, PP, PS, dalle, armatures, axes, cotes ; béton transparent (rayons X). |
| **Outils** | Vue éclatée, coupes verticale (sens des PP) et horizontale, chemin des charges animé, rotation automatique, cotes, réinitialiser. |
| **Calcul** | Tiroir « Dimensionner » (à gauche sur PC, feuille du bas sur téléphone) avec cinq onglets. |

Onglets du tiroir :
- **Données** : grille, sections, charges, matériaux, prix et options ELS ; bouton « Données du rapport ». À chaque modification, le calcul est refait et la maquette se reconstruit avec une animation (l'ancien modèle s'efface, le nouveau se construit).
- **Résultats** : coût au m², quantités, pastille conforme / non conforme, tableaux « données du projet », « ferraillage calculé » et « quantités », liste des vérifications. Un élément non conforme **clignote en rouge** dans la maquette ; boutons « Voir en 3D ».
- **Optimiser** : optimisation dans le Web Worker ; meilleure solution, écart avec le projet, bouton **Appliquer** (la maquette se transforme), graphiques et tableau triable des variantes.
- **Plans** : dessins SVG générés à partir des résultats (à l'échelle, cotés, repères de barres) : plan de disposition, plan de ferraillage de la dalle (bande de rive / bande centrale), coupes de la dalle, élévation et coupes de la PS et de la PP, enveloppes M et V de la PP avec épure d'arrêt (moments résistants). Fond clair dans la carte (lisible en thème sombre), bouton **Agrandir** (visionneuse avec zoom) et **Voir en 3D**.
- **Note** : note de calcul complète (中文 / FR / EN) mise en page comme le rapport : page de garde, sommaire (chapitres, sous-sections, listes des figures et des tableaux), chapitres « 第X章 », tableaux et figures numérotés, formules en trois colonnes, récapitulatif final ; bouton **Imprimer / PDF** (en-tête et numéro de page par les boîtes de marge @page ; numéros de page du sommaire non disponibles en CSS d'impression).

Toucher un élément ou une barre ouvre sa **fiche** : section, portée, moments, aciers, vérifications, avec les valeurs calculées.
Les armatures affichées sont celles **calculées** : nombre de barres, diamètres, lits, espacements des nappes et des étriers par zone, suspentes (45° ou 60°), armatures de peau, longueurs des chapeaux (ln/3 ou ln/4).
Elles sont dessinées sur une PP intérieure (travée de rive, appui B, demi-travée suivante), sur la première PS intermédiaire et sur le panneau de dalle d'angle.

La pastille en haut (✓ coût ou ✕ non conforme) ouvre les résultats. La langue (中 / FR / EN) s'applique à toute l'interface, aux fiches, à la démo et à la note.

Paramètres d'URL (comme la maquette) : `?demo`, `?step=n`, `?view=iso|top|under|low|bay|node|slabR|psR|ppR|supB|sect`, `?calc=input|res|opt|note`, `?lang=fr|zh|en`, `?report` (repart des données du rapport), `?clean` (sans interface).

L'interface de l'étape 1 est sauvegardée dans `_ancienne_interface/` (ouvrir `/_ancienne_interface/`).

### Options ELS

- **Vérifier l'ELS** : calcule l'ouverture des fissures (§7.1.2) et la flèche (§7.2) sous la combinaison quasi permanente. Les armatures sont augmentées si nécessaire.
- **Chiffrer l'acier ajouté par l'ELS** : inclut cet acier dans le coût.

Sans ELS, le coût est **identique** à l'étude d'optimisation du rapport (`optim.py`).

## Méthode de calcul (règles de l'enseignant)

- Combinaison 1,3G + 1,3Q (γL selon la durée de vie, GB 50009 §3.2.5).
- **Dalle et poutres secondaires** : redistribution plastique.
  - Coefficients « coulé avec la poutre » : dalle −1/16, 1/14, −1/11, 1/16, −1/14 ; PS −1/24, 1/14, −1/11, 1/16, −1/14 ; V 0,50 / 0,55.
  - Travée de rive l0 = ln (pas de murs en maçonnerie).
  - ξ ≤ 0,35.
  - Réduction de 20 % dans les panneaux intérieurs.
- **Poutre principale** : calcul élastique.
  - Équation des trois moments, travées égales ou non.
  - Q placée sur toutes les combinaisons de travées, d'où l'enveloppe des moments et des efforts tranchants.
  - Moment au nu de l'appui ; ξ ≤ ξb.
- Effort tranchant : 0,25βc fc b h0, Vcs = 0,7 ft b h0 + fyv Asv/s h0, ρsv,min = 0,24 ft/fyv. Suspentes (§9.2.11) et armatures de peau (§9.2.13).
- Chiffrage (béton, acier, coffrage) : méthode d'`optim.py` du rapport.

## Validation

```powershell
node test/validation.test.js
```

Le script compare le moteur JS aux valeurs de `rapport/Rapport_final.pdf` et à `optim.py` : 66 contrôles.
- Dalle, PS et PP : charges, moments, aciers, efforts tranchants, suspentes.
- ELS : fissures et flèches, calculées avec les barres du rapport.
- Coûts de la solution retenue et de la solution usuelle.
- Optimisation : 58 968 variantes, dont 1 562 conformes, avec la même meilleure variante.

Le script sort avec le code 1 en cas d'écart hors tolérance.

Écarts connus et expliqués :
- La PP est résolue par l'équation des trois moments exacte, alors que le rapport utilise les coefficients k du tableau, arrondis à 3 décimales. Les écarts sont de 0,01 à 0,07 % ; ils atteignent 0,5 % sur le petit moment négatif de la travée 2 (k = 0,067 au lieu de 0,0667).
- Les barres choisies automatiquement peuvent différer de celles du rapport. Par exemple, la flèche de la dalle donne C8@140 au lieu de C10@200, et la fissuration de la PP donne 4C32+2C14 au lieu de 4C32+2C25 : le logiciel prend la plus petite section qui suffit.

## Organisation du code (prévue pour les étapes 2 et 3)

```
logiciel_plancher/
├─ index.html, manifest.webmanifest, sw.js   PWA
├─ css/app.css, css/print.css                 écran (clair/sombre, téléphone) et impression
├─ icons/                                     icônes (tools/make-icons.js les régénère)
├─ js/core/gb.js                              tableaux normatifs : matériaux, enrobage, limites
├─ js/core/rc.js                              flexion, effort tranchant, choix des barres, fissures, flèche, poutre continue
├─ js/types/ribbed1.js                        TYPE 1 : design(input) → résultats, quantités, coût
├─ js/notes/ribbed1_note.js                   étapes de la note du type 1 (neutres en langue)
├─ js/optimizer.js, js/worker.js              parcours des variantes (Web Worker)
├─ js/i18n.js, js/note.js, js/charts.js       textes de la note et des formulaires, rendu de la note, graphiques
├─ lib/three.min.js, lib/OrbitControls.js       Three.js local (copie de rapport/maquette3d/lib)
├─ js/scene3d.js                              maquette 3D paramétrique : modèle tiré des résultats, géométrie, armatures, vues, animations
├─ js/drawings.js                             dessins SVG (plans, coupes, élévations, diagrammes) pour l'onglet Plans et la note
├─ js/texts3d.js                              textes 3D (FR / 中文 / EN) : fiches, étapes de la démo, tableaux, légendes
├─ js/app.js                                  interface : dock, tiroir, calcul en direct, optimisation, note, démo
├─ _ancienne_interface/                       sauvegarde de l'interface de l'étape 1
└─ test/validation.test.js                    validation Node
```

Chaque type de plancher est un module `PL.types.<id>` qui expose `DEFAULTS`, `design(input, {note, fast})`, `autoRanges`, `variants` et `countVariants`.
Sa note est fournie par `PL.notes.<id>(résultats)`.

Pour brancher les **dalles bidirectionnelles** (`twoway`) puis le **plancher-dalle** (`flat`, avec poinçonnement) :
1. Ajouter `js/types/twoway.js` et `js/notes/twoway_note.js` avec la même interface.
2. Charger ces fichiers dans `index.html`, `worker.js` et `sw.js`.
3. Activer le bouton radio correspondant.

L'optimiseur, la note, les graphiques et l'impression sont communs à tous les types.
Pour un nouveau type, la maquette 3D a besoin d'un modèle équivalent à `PL.scene3d.model(r)` (géométrie + barres) et de ses étapes dans `js/texts3d.js`.
