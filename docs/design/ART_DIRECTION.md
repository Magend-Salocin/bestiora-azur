# Direction artistique

L'interface hors combat (bandeaux, panneaux, sélection, aide aux touches) suit [INTERFACE.md](INTERFACE.md).

Palette de base (4 teintes, de la plus claire à la plus foncée) :

| Index | Couleur | Usage |
|---|---|---|
| 0 | `#e8f0d8` | Fond, blanc |
| 1 | `#a8c090` | Teinte claire |
| 2 | `#587860` | Teinte foncée |
| 3 | `#203028` | Contours, noir |

Index `-1` (ou `.` dans les sources texte) = transparent. Une option « Palette » dans les options propose 4 palettes alternatives (Azur, Sépia, Gris, Nuit), appliquées en recolorant les 4 index au rendu.

- Tuiles : 8 × 8, assemblées en métatuiles 16 × 16 pour les cartes.
- Personnages du monde : 16 × 16, 4 directions × 2 frames de marche.
- Bestioles : face 48 × 48, dos 48 × 48.
- Portraits de dresseurs en combat : 48 × 48.
- Police : 8 × 8 pixels, accents français inclus.

Style : contours sombres à 1 pixel, ombrage en 2 teintes, silhouettes lisibles. Inspiration générale : jeux portables monochromes des années 90, sans reprendre de sprite existant.
