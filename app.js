
// app.js — Script node.js pour charger le serveur
// models.js — Classe Tache
// styles.css — Styles CSS pour le html
// base.html — Moule de base pour toutes les pages html
// index.html — Moule pour la page principale
// form.html — Moule pour la page du formulaire
// travaux.html — Moule pour la liste des tâches
// cleanpro.db — Base de données


const http = require('http');   // module pour créer un serveur
const fs = require('fs');       // module pour lire des fichiers
const path = require('path');   // module pour obtenir le chemin vers le fichier
const Database = require('better-sqlite3'); // module pour créer une base de données
const PORT = process.env.PORT || 3000;
const Tache = require('./models.js'); // module pour utiliser la classe Tache
const PATH_STYLESCSS = '/static/styles.css';
const PATH_BASEHTML = 'templates/base.html';
const PATH_INDEXHTML = 'templates/index.html';
const PATH_FORMHTML = 'templates/form.html';
const PATH_TRAVAUXHTML = 'templates/travaux.html';


// ── Initialisation de la base de données ─────────────────────
const db_file = 'cleanpro.db';
const db = new Database(db_file);
db.exec(`
    CREATE TABLE IF NOT EXISTS taches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titre TEXT NOT NULL,
        description TEXT,
        client TEXT NOT NULL,
        adresse TEXT NOT NULL,
        date DATE NOT NULL,
        priorite TEXT NOT NULL,
        statut TEXT NOT NULL,
        date_insertion TEXT DEFAULT (datetime('now','localtime'))
    )`,
);

// Si la bdd est vide, la remplir avec 5 enregistrements
const rowCount = db.prepare('SELECT COUNT(*) AS count FROM taches').get().count;
if (rowCount === 0) {
    const listeObj = [
        new Tache(undefined, 'Lavage hublots résidentiels', 'Nettoyage complet intérieur/extérieur', 'Jean Dupont', '123 Rue de la Mer', '2026-06-25', 'normale', 'en_attente'),
        new Tache(undefined, 'Nettoyage tapis cabine', 'Shampoing des tapis du grand salon', 'Corporation XYZ', '456 Boul. des Navires', '2026-06-26', 'haute', 'en_cours'),
        new Tache(undefined, 'Lavage pression pont', 'Enlever la moisissure à babord du pont principal', 'Capitaine Crochet', '789 Quai des Mouettes', '2026-06-28', 'normale', 'en_attente'),
        new Tache(undefined, 'Grand ménage après sinistre', "Nettoyage suite à une fuite d'eau douce", 'Mme. Tremblay', '101 Rue de l\'Ancre', '2026-06-24', 'haute', 'completee'),
        new Tache(undefined, 'Entretien régulier cale', 'Époussetage, balai et moppe au fond de la cale', 'Gestion Cargo', '202 Avenue du Phare', '2026-06-30', 'basse', 'en_attente')
    ];
    const stmt = db.prepare(`
        INSERT INTO taches (titre, description, client, adresse, date, priorite, statut)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    listeObj.forEach(t => {
        stmt.run(t.titre, t.description, t.client, t.adresse, t.date, t.priorite, t.statut);
    });
}

// Fin de l'initialisation
console.log('Base de données initialisée : ', db_file);


// ── Récupérer une tache spécifique selon le id ───────────────────────
// param: idSelect (int) = le numéro de id de la tâche à récupérer
// return: (liste d'objets) = liste des enregistrements de la base de données
function selectData(idSelect) {
    if (idSelect === undefined) {
        console.log("error: undefined id for selectData")
        return null;
    } else {
        return db.prepare('SELECT * FROM taches WHERE id = ?').get(idSelect);
    }
}


// ── Récupérer toutes les taches enregistrées ───────────────────────
// param: filter (string) = le filtre à appliquer pour récupérer les données
// return: (liste d'objets) = liste filtrée des enregistrements de la base de données
function selectAllData(filter) {
    if (filter === 'tous') {
        return db.prepare('SELECT * FROM taches ORDER BY id DESC').all();
    } else {
        return db.prepare('SELECT * FROM taches WHERE statut = ? ORDER BY id DESC').all(filter);
    }
}


// ── Insérer une tache dans la bdd ───────────────────────────────────────
// param: obj (objet de la classe Tache) = l'enregistrement à insérer
// return: (objet) = résultat de l'opération de better-sqlite3
function insertData(obj) {
    const stmt = db.prepare(
        'INSERT INTO taches (titre, description, client, adresse, date, priorite, statut) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    return stmt.run(obj.titre, obj.description, obj.client, obj.adresse, obj.date, obj.priorite, obj.statut);
}


// ── Modifier une tache ───────────────────────────────────────
// param: obj (objet de la classe Tache) = l'enregistrement à modifier
// return: (objet) = résultat de l'opération de better-sqlite3
function updateData(obj) {
    const stmt = db.prepare(
        `UPDATE taches 
        SET titre = ?, 
            description = ?, 
            client = ?, 
            adresse = ?, 
            date = ?, 
            priorite = ?, 
            statut = ? 
        WHERE id = ?`
    );
    return stmt.run(obj.titre, obj.description, obj.client, obj.adresse, obj.date, obj.priorite, obj.statut, obj.id);
}


// ── Supprimer une tache ───────────────────────────────────────
// param: idDelete (int) = le numéro de id de la tâche à supprimer
// return: (objet) = résultat de l'opération de better-sqlite3
function deleteData(idDelete) {
    const stmt = db.prepare(
        'DELETE FROM taches WHERE id = ?'
    );
    return stmt.run(idDelete);
}


// ── Validation ───────────────────────────────────────────────
// param: obj (objet de la classe Tache) = l'enregistrement à valider
// return: (liste de string) = liste des messages d'erreur
function validerDonnees(obj) {
    const erreurs = [];

    if (!obj.titre || obj.titre === '')
        erreurs.push('Le titre est obligatoire.');
    else if (obj.titre.length < 2)
        erreurs.push('Le titre doit contenir au moins 2 caractères.');

    if (!obj.client || obj.client === '')
        erreurs.push('Le client est obligatoire.');
    else if (obj.client.length < 2)
        erreurs.push('Le client doit contenir au moins 2 caractères.');

    if (!obj.adresse || obj.adresse === '')
        erreurs.push('L\'adresse est obligatoire.');
    else if (obj.adresse.length < 5)
        erreurs.push('L\'adresse doit contenir au moins 5 caractères.');

    if (!obj.date || obj.date === '')
        erreurs.push('La date est obligatoire.');

    return erreurs;
}


// fonction utilitaire, pour récupérer le nom de la classe en fonction de la priorité (voir pageListe)
// param: pvalue (string) = la valeur de priorité parmi 3 possibilités
// return: (string) = le nom de la classe CSS à appliquer sur le tag html
function get_pclass(pvalue) {
    switch (pvalue) {
        case 'haute': return 'p_haute';
        case 'normale': return 'p_normale';
        case 'basse': return 'p_basse';
    }
}

// fonction utilitaire, pour récupérer le nom de la classe en fonction du statut (voir pageListe)
// param: svalue (string) = la valeur de statut parmi 3 possibilités
// return: (string) = le nom de la classe CSS à appliquer sur le tag html
function get_sclass(svalue) {
    switch (svalue) {
        case 'en_attente': return 's_enattente';
        case 'en_cours': return 's_encours';
        case 'completee': return 's_completee';
    }
}

// ── Génération de la page pour lister les enregistrements ────────────────
// param: filter (string) = la valeur de statut avec laquelle on souhaite filtrer les données
// return: (string) = page html complète de la liste des enregistrements
function pageListe(filter) {
    const baseTemplate = fs.readFileSync(path.join(__dirname, PATH_BASEHTML), 'utf8');
    const listeContent = fs.readFileSync(path.join(__dirname, PATH_TRAVAUXHTML), 'utf8');
    let htmlContent = baseTemplate.replace('{{CONTENT}}', listeContent);
    const currentYear = new Date().getFullYear().toString();
    let tableauHTML = '';

    const table = selectAllData(filter);

    if (table.length === 0) {
        tableauHTML = '<tr> <td colspan="8"> Aucun enregistrement. </td> </tr>';
    } else {
        tableauHTML = table.map(r => `
            <tr>
                <td>${r.titre}</td>
                <td>${r.description}</td>
                <td>${r.client}</td>
                <td>${r.adresse}</td>
                <td>${r.date}</td>
                <td class="${get_pclass(r.priorite)}">${r.priorite}</td>
                <td class="${get_sclass(r.statut)}">${r.statut}</td>
                <td>
                    <form method="GET" action="/formModif">
                        <input type="hidden" name="id" value="${r.id}">
                        <button class="green" type="submit"> ... </button></form>
                    <form method="POST" action="/supprimer">
                        <input type="hidden" name="id" value="${r.id}">
                        <button class="red" type="submit"> X </button></form>
                </td>
            </tr>
        `).join('');
        tableauHTML += `<tr> <td colspan="8" style="font-style: italic;"> --- ${table.length} enregistrement(s). </td> </tr>`;
    }
    htmlContent = htmlContent
            .replace('{{YEAR}}', currentYear)
            .replace('{{LIGNES}}', tableauHTML)
            .replace('{{FILTERS}}', `
                <p><strong>Filtres par statut: </strong> &nbsp
                <select onchange="window.location.search = '?filter=' + this.value">
                    <option value="tous" ${filter === 'tous' ? 'selected' : ''}>Tous</option>
                    <option value="en_attente" ${filter === 'en_attente' ? 'selected' : ''}>En attente</option>
                    <option value="en_cours" ${filter === 'en_cours' ? 'selected' : ''}>En cours</option>
                    <option value="completee" ${filter === 'completee' ? 'selected' : ''}>Complétée</option>
                </select>
                </p>`);
    return htmlContent;
}


// ── Génération de la page formulaire ────────────────
// param: erreurs (liste de string) = liste des messages d'erreur
// param: obj (objet de la classe Tache) = enregistrement qui est en modification
// return: (string) = page html complète du formulaire de saisie d'un enregistrement
function pageFormulaire(erreurs = [], obj = {}) {
    const baseTemplate = fs.readFileSync(path.join(__dirname, PATH_BASEHTML), 'utf8');
    const indexContent = fs.readFileSync(path.join(__dirname, PATH_FORMHTML), 'utf8');
    let htmlContent = baseTemplate.replace('{{CONTENT}}', indexContent);
    const currentYear = new Date().getFullYear().toString();
    
    let erreursHTML = '';
    if (erreurs.length > 0) {
        erreursHTML = `<div class="err"><ul>${erreurs.map(e => `<li>${e}</li>`).join('')}</ul></div>`;
    }

    if (Object.keys(obj).length === 0) { // valeurs par défaut pour les radios options
        obj.priorite = 'normale';
        obj.statut = 'en_attente';
    }
    let formMode;
    if (obj.id === undefined) {
        formMode = '/ajouter';
    } else {
        formMode = '/modifier?id=' + obj.id;
    }
    htmlContent = htmlContent
        .replace('{{YEAR}}', currentYear)
        .replace('{{ERRORS}}', erreursHTML)
        .replace('{{TITRE}}', obj.titre || '')
        .replace('{{DESCRIPTION}}', obj.description || '')
        .replace('{{CLIENT}}', obj.client || '')
        .replace('{{ADRESSE}}', obj.adresse || '')
        .replace('{{DATE}}', obj.date || '')
        .replace('{{P1_CHECKED}}', obj.priorite === 'basse' ? 'checked' : '')
        .replace('{{P2_CHECKED}}', obj.priorite === 'normale' ? 'checked' : '')
        .replace('{{P3_CHECKED}}', obj.priorite === 'haute' ? 'checked' : '')
        .replace('{{S1_CHECKED}}', obj.statut === 'en_attente' ? 'checked' : '')
        .replace('{{S2_CHECKED}}', obj.statut === 'en_cours' ? 'checked' : '')
        .replace('{{S3_CHECKED}}', obj.statut === 'completee' ? 'checked' : '')
        .replace('{{FORMMODE}}', formMode);

    return htmlContent;
}


// ── Génération de la page principale ────────────────
// param: succes (string) = message lorsqu'un enregistrement a été inséré dans la bdd
// return: (string) = page html complète de la page d'accueil
function pagePrincipale(succes = '') {
    const baseTemplate = fs.readFileSync(path.join(__dirname, PATH_BASEHTML), 'utf8');
    const indexContent = fs.readFileSync(path.join(__dirname, PATH_INDEXHTML), 'utf8');
    let htmlContent = baseTemplate.replace('{{CONTENT}}', indexContent);
    const currentYear = new Date().getFullYear().toString();
    
    let successHTML = succes ? `<div class="ok">${succes}</div>` : '';
    htmlContent = htmlContent
        .replace('{{YEAR}}', currentYear)
        .replace('{{SUCCESS}}', successHTML);

    return htmlContent;
}


// ── Serveur ──────────────────────────────────────────────────
// server (objet de la classe http) = serveur de l'application web
const server = http.createServer((req, res) => {

    // route pour charger le CSS
    if (req.url === '/styles.css' && req.method === 'GET') {
        const cssPath = path.join(__dirname, PATH_STYLESCSS);
        const cssContent = fs.readFileSync(cssPath, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
        res.end(cssContent);
        return;
    }

    // attraper les infos de type GET envoyées dans le URL
    const urlObj = new URL(req.url, `http://localhost:${PORT}`);

    // route page principale d'accueil
    if (urlObj.pathname === '/' && req.method === 'GET') {
        const msg = urlObj.searchParams.get('msg') || '';

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(pagePrincipale(msg));
        return;
    }

    // route pour ajouter un enregistrement (formulaire vide)
    if (urlObj.pathname === '/form' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(pageFormulaire());
        return;
    }

    // route d'ajout d'un enregistrement
    // - vérifier le formulaire rempli
    // - insérer les données dans la db
    // - rediriger vers la route principale
    if (urlObj.pathname === '/ajouter' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            const params = new URLSearchParams(body);
            
            const tacheObj = new Tache(
                undefined, // id
                (params.get('titre') || '').trim(), // titre
                (params.get('description') || '').trim(), // description
                (params.get('client') || '').trim(), // client
                (params.get('adresse') || '').trim(), // adresse
                (params.get('date') || '').trim(), // date
                params.get('priorite') || 'normale', // priorite
                params.get('statut') || 'en_attente' // statut
            );

            const erreurs = validerDonnees(tacheObj);
            if (erreurs.length > 0) {
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end(pageFormulaire(erreurs, tacheObj));
            } else {
                insertData(tacheObj);
                res.writeHead(302, { 'Location': `/?msg=${encodeURIComponent(`Tâche: "${tacheObj.titre}" enregistrée avec succès !`)}` });
                res.end();
            }
        });
        return;
    }

    // route pour lister les tâches enregistrées dans la base de données, avec ou sans filtre
    if (urlObj.pathname === '/liste' && req.method === 'GET') {
        let filtering = urlObj.searchParams.get('filter');

        if (filtering === null) filtering = 'tous';

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(pageListe(filtering));
        return;
    }

    // route pour modifier une tâche dans le formulaire
    if (urlObj.pathname === '/formModif' && req.method === 'GET') {
        const idModifier = urlObj.searchParams.get('id') || '';
        const record = selectData(idModifier);
        const tacheObj = new Tache(record.id, record.titre, record.description, record.client, record.adresse, record.date, record.priorite, record.statut);

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(pageFormulaire('', tacheObj));
        return;
    }


    // route de modification d'un enregistrement
    // - vérifier le formulaire modifié
    // - modifier les données dans la bdd
    // - rediriger vers la route principale
    if (urlObj.pathname === '/modifier' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            const params = new URLSearchParams(body);

            const id = urlObj.searchParams.get('id');
            const titre = (params.get('titre') || '').trim();
            const description = (params.get('description') || '').trim();
            const client = (params.get('client') || '').trim();
            const adresse = (params.get('adresse') || '').trim();
            const date = (params.get('date') || '').trim();
            const priorite = params.get('priorite') || 'normale';
            const statut = params.get('statut') || 'en_attente';
            const tacheObj = new Tache(id, titre, description, client, adresse, date, priorite, statut);

            const erreurs = validerDonnees(tacheObj);
            if (erreurs.length > 0) {
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end(pageFormulaire(erreurs, tacheObj));
            } else {
                updateData(tacheObj);
                res.writeHead(302, { 'Location': `/?msg=${encodeURIComponent(`Tâche: "${tacheObj.titre}" enregistrée avec succès !`)}` });
                res.end();
            }
        });
        return;
    }


    // route pour supprimer un enregistrement
    if (urlObj.pathname === '/supprimer' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            const params = new URLSearchParams(body);

            const idSupprimer = params.get('id');
            deleteData(idSupprimer);
            res.writeHead(302, { 'Location': '/liste' });
            res.end();
        });
        return;
    }


    // cul-de-sac, si aucune des routes précédentes ne convient
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Page non trouvée');
});

server.listen(PORT, () => {
    console.log(`Serveur sur http://localhost:${PORT}`);
});