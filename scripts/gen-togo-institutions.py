"""
Génère le CSV d'import des établissements d'enseignement supérieur du Togo.

Source : « LISTE DES ETABLISSEMENTS D'ENSEIGNEMENT SUPERIEUR RECONNUS PAR LE
MINISTERE DE L'ENSEIGNEMENT SUPERIEUR ET DE LA RECHERCHE POUR LE COMPTE DE
L'ANNEE ACADEMIQUE 2025-2026 » (PDF scanné, 3 pages, signé le 30 septembre 2025).

Le PDF n'ayant aucune couche texte, la liste a été relevée à la lecture des pages.
Aucune donnée n'est inventée : nom, sigle et ville proviennent du document ; les
champs absents (site web, téléphone, e-mail, année de fondation) restent vides.

Type déduit du libellé officiel :
  - section « publics » + nom « Université » → UNIVERSITE_PUBLIQUE
  - section « privés » + nom « Université/University/Univers » → UNIVERSITE_PRIVEE
  - nom commençant par « Centre », « Hôtel école » ou « FORMATEC » → CENTRE_FORMATION
  - nom contenant « Institut » → INSTITUT_SUPERIEUR
  - sinon (« Ecole … », « Faculté … ») → GRANDE_ECOLE

Usage : python scripts/gen-togo-institutions.py
"""

import csv
from pathlib import Path

OUT = Path("docs/exemples/etablissements-togo-2025-2026.csv")

# (nom officiel, sigle, type, ville)
ENTRIES = [
    # ── Établissements publics (4) ──────────────────────────────────────────
    ("Université de Lomé (UL)", "UL", "UNIVERSITE_PUBLIQUE", "Lomé"),
    ("Université de Kara (UK)", "UK", "UNIVERSITE_PUBLIQUE", "Kara"),
    ("Centre international de recherche et d'étude de langues - village du Bénin (CIREL-VB)", "CIREL-VB", "CENTRE_FORMATION", ""),
    ("Ecole nationale supérieure (ENS) d'Atakpamé", "ENS", "GRANDE_ECOLE", "Atakpamé"),

    # ── Établissements privés (93) ──────────────────────────────────────────
    ("Centre de Formation Bancaire du Togo (CFBT)", "CFBT", "CENTRE_FORMATION", ""),
    ("Carrefour Informatique et Bureautique - Institut des Nouvelles Technologies Appliquées (CIB-INTA)", "CIB-INTA", "CENTRE_FORMATION", ""),
    ("Centre de Perfectionnement aux Techniques Economiques et Commerciales (CPTEC)", "CPTEC", "CENTRE_FORMATION", ""),
    ("Centre Informatique de Formation et d'Orientation Professionnelle (CIFOP)", "CIFOP", "CENTRE_FORMATION", ""),
    ("Centre Omnithérapeutique Africain (COA)", "COA", "CENTRE_FORMATION", ""),
    ("Ecole de Finance", "", "GRANDE_ECOLE", ""),
    ("Ecole des Cadres", "", "GRANDE_ECOLE", ""),
    ("Ecole des Hautes Etudes de Sciences et Technologies (HEST)", "HEST", "GRANDE_ECOLE", ""),
    ("Ecole Maritime du Togo (EMARITO)", "EMARITO", "GRANDE_ECOLE", ""),
    ("L'Ecole supérieure des arts et sciences du numérique (ESASN)", "ESASN", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure d'Administration et de Gestion Notre Dame de l'Eglise (ESAG-NDE)", "ESAG-NDE", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure d'Audit et de management (ESAM)", "ESAM", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure d'Informatique et de Gestion (ESIG GLOBAL SUCCESS)", "ESIG GLOBAL SUCCESS", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure d'Informatique, de Business et d'Administration (ESIBA)", "ESIBA", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure de Commerce et de l'Economie Numérique (ESCEN)", "ESCEN", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure de Formation Professionnelle (CFP ANCILA)", "CFP ANCILA", "CENTRE_FORMATION", ""),
    ("Ecole Supérieure de Gestion, d'Informatique et des Sciences (ESGIS)", "ESGIS", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure de Management (ESMA)", "ESMA", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure de Technologie, du Cinéma et de l'Audiovisuelle (ESTECA)", "ESTECA", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure des Affaires (ESA-Agoè et ESA-Super Taco)", "ESA-Agoè et ESA-Super Taco", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure des Etudes Cinématographiques (ESEC)", "ESEC", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure des Ponts et Chaussées (ESPC)", "ESPC", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure des Sciences Economiques, de Gestion et de la Statistique Dr DJOKA", "", "GRANDE_ECOLE", ""),
    ("Ecole supérieure des techniques appliquées aux bâtiments (ESTABAT)", "ESTABAT", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure des Techniques et Arts de la Communication (ESTAC)", "ESTAC", "GRANDE_ECOLE", ""),
    ("Ecole Supérieure du Tourisme et d'Hôtellerie Stella Matutina (ESTH-SM)", "ESTH-SM", "GRANDE_ECOLE", ""),
    ("Ecole supérieure de formation professionnelle (ESFP-FIMAC)", "ESFP-FIMAC", "CENTRE_FORMATION", ""),
    ("Faculté de Théologie des Assemblées de Dieu (FATAD)", "FATAD", "GRANDE_ECOLE", ""),
    ("FORMATEC", "", "CENTRE_FORMATION", ""),
    ("Haute Technologie d'Informatique et Bureautique Atlantis (HTIB-ATLANTIS)", "HTIB-ATLANTIS", "CENTRE_FORMATION", ""),
    ("HOTEL ECOLE AVENIDA", "", "CENTRE_FORMATION", ""),
    ("Hôtel Ecole la Savoureuse (HES)", "HES", "CENTRE_FORMATION", ""),
    ("Institut Africain d'Administration et d'Etudes Commerciales (IAEC)", "IAEC", "INSTITUT_SUPERIEUR", ""),
    ("Institut Africain de Développement Sanitaire et Social (IADSS)", "IADSS", "INSTITUT_SUPERIEUR", ""),
    ("Institut Africain des Sciences, des Technologies et des Métiers (IASTM)", "IASTM", "INSTITUT_SUPERIEUR", ""),
    ("Institut Africain Le Leadership", "", "INSTITUT_SUPERIEUR", ""),
    ("Institut de Formation et de Recherche pour le Développement Durable (IFORDD)", "IFORDD", "INSTITUT_SUPERIEUR", ""),
    ("Institut de Formation Technique Supérieure (IFTS)", "IFTS", "INSTITUT_SUPERIEUR", ""),
    ("Institut de Mathématique, des Sciences et Technologies (IMaST)", "IMaST", "INSTITUT_SUPERIEUR", ""),
    ("Institut de Recherche et de Formation en Développement local (IRFODEL-CENTRE)", "IRFODEL-CENTRE", "INSTITUT_SUPERIEUR", ""),
    ("Institut de technologie IPNET IT", "IPNET IT", "INSTITUT_SUPERIEUR", ""),
    ("Institut du Génie Biomédical de Lomé (IGEB)", "IGEB", "INSTITUT_SUPERIEUR", "Lomé"),
    ("Institut Polytechnique DEFITECH", "", "INSTITUT_SUPERIEUR", ""),
    ("Institut Polytechnique des Bâtiments et des Travaux Publics (IPBTP)", "IPBTP", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur « LA MAITRISE »", "", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur « LE TECHNOCRATE »", "", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur Agata Carelli (ISAC)", "ISAC", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur d'Administration, des Sciences Economiques et de Gestion (ISAGES)", "ISAGES", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur de Droit et d'Interprétariat (ISDI)", "ISDI", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur de Management Adonaï (ISM ADONAÏ)", "ISM ADONAÏ", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur de Management et de Développement (ISMAD)", "ISMAD", "INSTITUT_SUPERIEUR", ""),
    ("Haute école de technologies et de management des Lacs (HTML)", "HTML", "GRANDE_ECOLE", ""),
    ("Institut supérieur de technologies et de management (ISTM)", "ISTM", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur des langues et des affaires (ISLA)", "ISLA", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur des sciences économiques et commerciales (ISSEC-KOUVAHEY)", "ISSEC-KOUVAHEY", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur Don Bosco", "", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur privé de management (IPM)", "IPM", "INSTITUT_SUPERIEUR", ""),
    ("Institut Universitaire « LUCAS University College »", "", "UNIVERSITE_PRIVEE", ""),
    # « Institut Universitaire Global Wealth » figure déjà dans l'annuaire sous
    # son nom ROR « Global Wealth University » : volontairement exclu pour ne pas
    # créer de doublon (même établissement, même ville).
    ("Institut UPSILON Collège de Paris Supérieur", "", "INSTITUT_SUPERIEUR", ""),
    ("Institut des technologies avancées (JUMAU ITA)", "JUMAU ITA", "INSTITUT_SUPERIEUR", ""),
    ("Institut supérieur de Bâtiment Ayin'a (ISBA)", "ISBA", "INSTITUT_SUPERIEUR", ""),
    ("Lomé business school (LBS)", "LBS", "GRANDE_ECOLE", "Lomé"),
    ("Social and Inclusive Business Institute of Togo (SIBI-Togo)", "SIBI-Togo", "INSTITUT_SUPERIEUR", ""),
    ("Institut des Hautes Etudes des Relations Internationales et Stratégiques (IHERIS)", "IHERIS", "INSTITUT_SUPERIEUR", ""),
    ("Ecole supérieure des arts de la mode et des arts plastiques (ESAMOD)", "ESAMOD", "GRANDE_ECOLE", ""),
    ("Université Catholique de l'Afrique de l'Ouest - Unité universitaire du Togo (UCAO-UUT)", "UCAO-UUT", "UNIVERSITE_PRIVEE", ""),
    ("American institute of commonwealth - Togo (AIC-Togo)", "AIC-Togo", "INSTITUT_SUPERIEUR", ""),
    ("Heritage international university institute (HIUI)", "HIUI", "UNIVERSITE_PRIVEE", ""),
    ("Institut Universitaire Nobel (IUN)", "IUN", "UNIVERSITE_PRIVEE", ""),
    ("Ecole Supérieure d'Esthétique Appliquée Pharm-A-Peau (ESEA-Q'LS)", "ESEA-Q'LS", "GRANDE_ECOLE", ""),
    ("Ecole supérieure de l'aéronautique et des technologies - Togo (ESAT-Togo)", "ESAT-Togo", "GRANDE_ECOLE", ""),
    ("Ecole des Micro-Entrepreneurs du Centre (EMC-Sokodé)", "EMC-Sokodé", "CENTRE_FORMATION", "Sokodé"),
    ("Ecole supérieure de Communication et de Gestion (ESCG-Tsévié)", "ESCG-Tsévié", "GRANDE_ECOLE", "Tsévié"),
    ("Ecole supérieure des affaires (ESA-Kara)", "ESA-Kara", "GRANDE_ECOLE", "Kara"),
    ("Ecole supérieure des Ponts et Chaussées (ESPC-Kara)", "ESPC-Kara", "GRANDE_ECOLE", "Kara"),
    ("Institut de Formation aux Métiers de la Sécurité Sociale (IFOMESS-Kara)", "IFOMESS-Kara", "INSTITUT_SUPERIEUR", "Kara"),
    ("Institut de Formation aux Normes et Technologies de l'Informatique (IFNTI-Sokodé)", "IFNTI-Sokodé", "INSTITUT_SUPERIEUR", "Sokodé"),
    ("Institut des Sciences Technologies et Arts (ISTA-Kara)", "ISTA-Kara", "INSTITUT_SUPERIEUR", "Kara"),
    ("Institut supérieur de Management Adonaï (ISM ADONAÏ-Kara)", "ISM ADONAÏ-Kara", "INSTITUT_SUPERIEUR", "Kara"),
    ("Institut supérieur de Management Mgr BAKPESSI (Kara)", "", "INSTITUT_SUPERIEUR", "Kara"),
    ("Knowbridge University Institute (Sokodé)", "", "UNIVERSITE_PRIVEE", "Sokodé"),
    ("L'Institut Consortium Saint John Révélation", "", "INSTITUT_SUPERIEUR", ""),
    ("Institute of Strategy and Leadership (ISL)", "ISL", "INSTITUT_SUPERIEUR", ""),
    ("Ecole supérieure d'ingénieurs d'Aneho (ESIA)", "ESIA", "GRANDE_ECOLE", "Aného"),
    ("Hôtel Ecole Concordia", "", "CENTRE_FORMATION", ""),
    ("Ecole supérieure le Miel de Kpové-Zion", "", "GRANDE_ECOLE", ""),
    ("Univers du leadership international de XOESE (Univers XOESE)", "", "UNIVERSITE_PRIVEE", ""),
    ("International School of Technology and Business (ISTB)", "ISTB", "INSTITUT_SUPERIEUR", ""),
    ("Centre de formation supérieure SartenMode (CFS-SartenMode)", "CFS-SartenMode", "CENTRE_FORMATION", ""),
    ("Ecole supérieure de relations internationales et de diplomatie (ESRID)", "ESRID", "GRANDE_ECOLE", ""),
    ("Global university school of science and technology (GUST)", "GUST", "UNIVERSITE_PRIVEE", ""),
]

PUBLIC_COUNT = 4


def main() -> None:
    rows = []
    for index, (name, acronym, kind, city) in enumerate(ENTRIES):
        section = "public" if index < PUBLIC_COUNT else "privé"

        rows.append({
            "name": name,
            "acronym": acronym,
            "country": "TG",
            "countryName": "Togo",
            "city": city,
            "type": kind,
            "website": "",
            "foundedYear": "",
            "description": (
                f"Établissement {section} d'enseignement supérieur reconnu par le ministère "
                "de l'Enseignement supérieur et de la Recherche (liste officielle 2025-2026)."
            ),
            "longDescription": "",
            "address": "",
            "phone": "",
            "email": "",
        })

    OUT.parent.mkdir(parents=True, exist_ok=True)

    with OUT.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0].keys()), delimiter=";", quoting=csv.QUOTE_ALL)
        writer.writeheader()
        writer.writerows(rows)

    print(f"{len(rows)} établissements écrits dans {OUT}")
    print(f"  publics : {PUBLIC_COUNT} · privés : {len(rows) - PUBLIC_COUNT}")

    types = {}
    for row in rows:
        types[row["type"]] = types.get(row["type"], 0) + 1
    print("  types :", ", ".join(f"{k}={v}" for k, v in sorted(types.items())))


if __name__ == "__main__":
    main()
