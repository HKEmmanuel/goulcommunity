/**
 * Script d'enrichissement ponctuel — cible l'ancienne base SQLite via Prisma.
 *
 * L'application ne se sert plus de Prisma : ce script ne sert qu'à modifier les
 * données héritées avant un nouvel export (scripts/export-legacy.mjs).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.institution.updateMany({
    where: { name: { contains: "Kara" } },
    data: {
      domains: JSON.stringify(["Sciences Économiques & Gestion", "Agronomie & Environnement", "Sciences de la Santé", "Droit & Sciences Politiques"]),
      programs: JSON.stringify(["Licence Agronomie Tropicale", "Master Économie du Développement", "Doctorat Droit Public", "Licence Santé Communautaire"]),
      faculties: "Faculté des Sciences Économiques et de Gestion, Faculté de Droit et des Sciences Politiques, Faculté des Sciences de la Santé, Institut Supérieur des Métiers de l'Agriculture (ISMA)",
      type: "UNIVERSITE_PUBLIQUE",
      foundedYear: 2004,
    },
  });

  await prisma.institution.updateMany({
    where: { name: { contains: "ESAG" } },
    data: {
      domains: JSON.stringify(["Sciences de Gestion", "Banque & Finance", "Comptabilité & Audit", "Marketing & Communication"]),
      programs: JSON.stringify(["BTS Comptabilité et Gestion des Organisations", "Licence Banque & Finance", "Master Audit et Contrôle de Gestion", "Master Marketing Stratégique"]),
      faculties: "Département Comptabilité & Gestion, Pôle Finance de Marché, Centre de Formation Professionnelle",
      type: "GRANDE_ECOLE",
      foundedYear: 1986,
    },
  });

  await prisma.institution.updateMany({
    where: { name: { contains: "Abomey-Calavi" } },
    data: {
      domains: JSON.stringify(["Sciences & Technologies", "Médecine & Pharmacie", "Agronomie & Agroforesterie", "Droit & Sciences Politiques", "Informatique & Télécoms"]),
      programs: JSON.stringify(["Licence Informatique et Télécommunications", "Doctorat d'État en Médecine Humaine", "Diplôme d'Ingénieur Agronome", "Master Droit International", "Licence Biologie"]),
      faculties: "Faculté des Sciences et Techniques (FAST), Faculté des Sciences de la Santé (FSS), Faculté de Droit et de Science Politique (FADESP), Faculté des Sciences Agronomiques (FSA), Institut de Mathématiques et de Sciences Physiques (IMSP)",
      type: "UNIVERSITE_PUBLIQUE",
      foundedYear: 1970,
    },
  });

  await prisma.institution.updateMany({
    where: { name: { contains: "Lomé" } },
    data: {
      faculties: "Faculté des Sciences (FDS), Faculté de Droit (FDD), Faculté des Sciences de la Santé (FSS), École Nationale Supérieure d'Ingénieurs (ENSI), Centre d'Excellence Régional sur les Villes Durables (CERViDA-DOUNEDON)",
      type: "UNIVERSITE_PUBLIQUE",
      foundedYear: 1970,
    },
  });

  await prisma.institution.updateMany({
    where: { name: { contains: "ESGIS" } },
    data: {
      faculties: "Département Génie Logiciel & Réseaux, Département Sciences Économiques et de Gestion",
      type: "GRANDE_ECOLE",
      foundedYear: 1994,
    },
  });

  console.log("Enriched sample institutions successfully!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
