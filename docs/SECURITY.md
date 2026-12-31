# Sécurité : ce qui compte et ce qui ne compte pas

## À protéger
Les montants, les contrats, les identifiants, le code d'accès et l'adresse mail du propriétaire.

## Règles sans exception
- Rien de tout cela dans ce dépôt public : ni dans le code, les tests, les captures ou les pull requests. Les essais utilisent des données fictives.
- Le code est vérifié par le gardien, jamais dans la page. Aucun montant n'est enregistré sur l'appareil.
- Aucun script, police ou service extérieur. La politique de sécurité de index.html (Content-Security-Policy) ne s'élargit pas sans accord.
- Tout texte venu du fichier passe par esc() avant d'être affiché.

## Menaces prises au sérieux
Téléphone perdu ou prêté, regard par-dessus l'épaule, inconnu qui trouve l'adresse du site, donnée personnelle publiée par erreur.

## Risques acceptés
- L'adresse du gardien est visible : elle ne donne rien sans appareil reconnu et sans code.
- Le code de l'écran est lisible par tous.
- Un appareil déjà piraté sort du périmètre.
