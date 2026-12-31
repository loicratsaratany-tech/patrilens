---
name: verify
description: "Vérifie une modification de Patrilens en ouvrant vraiment l'appli dans un navigateur, avec des données fictives, et en essayant de la casser. À utiliser avant de livrer tout changement de ce que l'appli affiche ou fait, pas pour la documentation seule."
user-invocable: true
---

Tout lancer depuis la racine du dépôt. Ne jamais utiliser le vrai gardien, un vrai code ou de vrais montants.

1. Lancer : python3 .claude/skills/verify/essai.py (si Playwright manque : pip install playwright, puis playwright install chromium).
2. Ouvrir les captures indiquées à la fin et les regarder : texte coupé, chevauchement, montant visible alors qu'il devrait être masqué.
3. Chiffres faux ou trompeurs : la liste CAS de essai.py rejoue chaque cas déjà trouvé (cours manquant ou ancien, cellule vide ou en erreur, vente totale, versement le jour même, changement d'année, onglet modifié). Pour chaque nouveau chiffre affiché, se demander ce qu'il montre si la cellule est vide, ancienne ou en erreur, et ajouter le cas à CAS : textes attendus et textes interdits. Un cas ne se retire jamais pour faire passer l'essai.
4. Essayer de casser ce qui vient de changer : valeur vide ou énorme, double appui, coupure du réseau, retour en arrière, petit écran. Ajouter à essai.py tout cas qui a révélé un bug, et vérifier qu'il échoue sans la correction.
5. Dire ce qui a été lancé et ce que cela a montré. En cas d'échec, donner l'erreur.
