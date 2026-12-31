---
name: verify
description: "Vérifie une modification de Patrilens en ouvrant vraiment l'appli dans un navigateur, avec des données fictives, et en essayant de la casser. À utiliser avant de livrer tout changement de ce que l'appli affiche ou fait, pas pour la documentation seule."
user-invocable: true
---

Tout lancer depuis la racine du dépôt. Ne jamais utiliser le vrai gardien, un vrai code ou de vrais montants.

1. Lancer : python3 .claude/skills/verify/essai.py (si Playwright manque : pip install playwright, puis playwright install chromium).
2. Ouvrir les captures indiquées à la fin et les regarder : texte coupé, chevauchement, montant visible alors qu'il devrait être masqué.
3. Essayer de casser ce qui vient de changer : valeur vide ou énorme, double appui, coupure du réseau, retour en arrière, petit écran. Ajouter à essai.py tout cas qui a révélé un bug.
4. Dire ce qui a été lancé et ce que cela a montré. En cas d'échec, donner l'erreur.
