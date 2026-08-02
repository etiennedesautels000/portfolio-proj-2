
// Classe Tache


class Tache {
    constructor(id, titre, description, client, adresse, date, priorite, statut) {
        this.id = id;                   // int
        this.titre = titre;             // string
        this.description = description; // string
        this.client = client;           // string
        this.adresse = adresse;         // string
        this.date = date;               // string
        this.priorite = priorite;       // string
        this.statut = statut;           // string
    }
}


module.exports = Tache;
