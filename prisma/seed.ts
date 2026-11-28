import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Début du seed GOULCOMMUNITY...");

  // 1. Nettoyage initial
  await prisma.auditLog.deleteMany();
  await prisma.readReceipt.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.post.deleteMany();
  await prisma.userPageRolePermission.deleteMany();
  await prisma.userPageRole.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.club.deleteMany();
  await prisma.institution.deleteMany();
  await prisma.category.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.user.deleteMany();

  console.log("🧹 Base de données nettoyée.");

  // 2. Permissions
  const permissions = await Promise.all([
    prisma.permission.create({ data: { key: "PUBLISH_POST", name: "Publier du contenu" } }),
    prisma.permission.create({ data: { key: "SEND_ANNOUNCEMENT", name: "Diffuser des annonces" } }),
    prisma.permission.create({ data: { key: "MANAGE_INFO", name: "Modifier les informations de page" } }),
    prisma.permission.create({ data: { key: "MANAGE_MEMBERS", name: "Gérer les membres" } }),
    prisma.permission.create({ data: { key: "MANAGE_ACCESS", name: "Gérer les rôles et accès" } }),
    prisma.permission.create({ data: { key: "VIEW_STATS", name: "Consulter les statistiques" } }),
    prisma.permission.create({ data: { key: "MODERATE", name: "Modérer les contenus" } }),
  ]);

  const permMap = new Map(permissions.map((p) => [p.key, p.id]));

  // 3. Rôles
  const superAdminRole = await prisma.role.create({
    data: { key: "SUPER_ADMIN", name: "Administrateur Général", description: "Contrôle global de la plateforme" },
  });

  const institutionOwnerRole = await prisma.role.create({
    data: { key: "INSTITUTION_OWNER", name: "Responsable Officiel d'Établissement", description: "Responsable certifié de l'établissement" },
  });

  const institutionManagerRole = await prisma.role.create({
    data: { key: "INSTITUTION_MANAGER", name: "Gestionnaire d'Établissement", description: "Délégué à la publication et gestion" },
  });

  const clubManagerRole = await prisma.role.create({
    data: { key: "CLUB_MANAGER", name: "Gestionnaire de Club", description: "Gestion exclusive du club" },
  });

  // Assign role permissions
  const ownerPerms = ["PUBLISH_POST", "SEND_ANNOUNCEMENT", "MANAGE_INFO", "MANAGE_MEMBERS", "MANAGE_ACCESS", "VIEW_STATS", "MODERATE"];
  for (const pKey of ownerPerms) {
    await prisma.rolePermission.create({
      data: { roleId: institutionOwnerRole.id, permissionId: permMap.get(pKey as any)! },
    });
  }

  const managerPerms = ["PUBLISH_POST", "SEND_ANNOUNCEMENT", "MANAGE_INFO", "VIEW_STATS"];
  for (const pKey of managerPerms) {
    await prisma.rolePermission.create({
      data: { roleId: institutionManagerRole.id, permissionId: permMap.get(pKey as any)! },
    });
  }

  const clubPerms = ["PUBLISH_POST", "SEND_ANNOUNCEMENT", "MANAGE_INFO", "MANAGE_MEMBERS", "VIEW_STATS"];
  for (const pKey of clubPerms) {
    await prisma.rolePermission.create({
      data: { roleId: clubManagerRole.id, permissionId: permMap.get(pKey as any)! },
    });
  }

  // 4. Catégories
  const catUnivPublique = await prisma.category.create({
    data: { name: "Université Publique", slug: "universite-publique", type: "INSTITUTION", color: "#1E3A5F" },
  });
  const catGrandeEcole = await prisma.category.create({
    data: { name: "Grande École Privée", slug: "grande-ecole-privee", type: "INSTITUTION", color: "#2E5494" },
  });
  const catInstitut = await prisma.category.create({
    data: { name: "Institut Spécialisé", slug: "institut-specialise", type: "INSTITUTION", color: "#3B82F6" },
  });

  const catTech = await prisma.category.create({
    data: { name: "Tech & Innovation", slug: "tech-innovation", type: "CLUB", color: "#3B82F6" },
  });
  const catEntrepreneuriat = await prisma.category.create({
    data: { name: "Entrepreneuriat & Leadership", slug: "entrepreneuriat-leadership", type: "CLUB", color: "#F97316" },
  });
  const catSport = await prisma.category.create({
    data: { name: "Sport & Bien-être", slug: "sport-bien-etre", type: "CLUB", color: "#22C55E" },
  });
  const catCulture = await prisma.category.create({
    data: { name: "Culture & Débat", slug: "culture-debat", type: "CLUB", color: "#A855F7" },
  });

  // 5. Utilisateurs
  const adminHash = await bcrypt.hash("Admin2024!", 10);
  const studentHash = await bcrypt.hash("Student2024!", 10);
  const managerHash = await bcrypt.hash("Manager2024!", 10);

  const adminUser = await prisma.user.create({
    data: {
      email: "admin@goulcommunity.tg",
      username: "admin_general",
      passwordHash: adminHash,
      firstName: "Edem",
      lastName: "Koudossou",
      systemRole: "SUPER_ADMIN",
      city: "Lomé",
      country: "TG",
    },
  });

  const studentAmadou = await prisma.user.create({
    data: {
      email: "amadou@demo.tg",
      username: "amadou_tg",
      passwordHash: studentHash,
      firstName: "Amadou",
      lastName: "Ballo",
      city: "Lomé",
      country: "TG",
      bio: "Étudiant passionné par la tech et l'intelligence artificielle.",
    },
  });

  const studentAicha = await prisma.user.create({
    data: {
      email: "aicha@demo.tg",
      username: "aicha_tg",
      passwordHash: studentHash,
      firstName: "Aïcha",
      lastName: "Lawson",
      city: "Lomé",
      country: "TG",
    },
  });

  const managerKofi = await prisma.user.create({
    data: {
      email: "kofi@demo.tg",
      username: "kofi_mensah",
      passwordHash: managerHash,
      firstName: "Kofi",
      lastName: "Mensah",
      city: "Lomé",
      country: "TG",
    },
  });

  // 6. Établissements (Togo)
  const ul = await prisma.institution.create({
    data: {
      name: "Université de Lomé (UL)",
      slug: "universite-de-lome",
      categoryId: catUnivPublique.id,
      city: "Lomé",
      country: "TG",
      address: "Boulevard Eyadéma, Lomé, Togo",
      phone: "+228 22 25 30 00",
      email: "contact@univ-lome.tg",
      website: "https://univ-lome.tg",
      description: "Première université publique du Togo, pôle d'excellence en formation et recherche en Afrique de l'Ouest.",
      verificationStatus: "VERIFIED",
      subscriberCount: 1420,
      domains: JSON.stringify(["Sciences & Technologies", "Droit & Sciences Politiques", "Médecine", "Lettres & Sciences Humaines"]),
      programs: JSON.stringify(["Licence Génie Logiciel", "Master Intelligence Artificielle", "Doctorat en Sciences", "Licence Droit des Affaires"]),
    },
  });

  const esgis = await prisma.institution.create({
    data: {
      name: "ESGIS Togo",
      slug: "esgis-togo",
      categoryId: catGrandeEcole.id,
      city: "Lomé",
      country: "TG",
      address: "Quartier Adidogomé, Lomé, Togo",
      phone: "+228 22 51 00 00",
      email: "info@esgis.org",
      website: "https://esgis.org",
      description: "École Supérieure de Gestion, d'Informatique et des Sciences. Formation des cadres et ingénieurs de demain.",
      verificationStatus: "VERIFIED",
      subscriberCount: 890,
      domains: JSON.stringify(["Informatique & Réseaux", "Management & Gestion", "Télécommunications"]),
      programs: JSON.stringify(["Master Systèmes d'Information", "Licence Informatique", "MBA Management"]),
    },
  });

  const istTogo = await prisma.institution.create({
    data: {
      name: "IST-Togo (Institut Supérieur de Technologie)",
      slug: "ist-togo",
      categoryId: catInstitut.id,
      city: "Lomé",
      country: "TG",
      address: "Bè-Kpota, Lomé, Togo",
      phone: "+228 22 21 00 00",
      email: "direction@ist-togo.tg",
      description: "Institut spécialisé dans les formations industrielles, technologiques et télécoms de pointe.",
      verificationStatus: "VERIFIED",
      subscriberCount: 450,
      domains: JSON.stringify(["Électronique", "Génie Civil", "Réseaux"]),
      programs: JSON.stringify(["BTS Électrotechnique", "Licence Pro Maintenance"]),
    },
  });

  const uk = await prisma.institution.create({
    data: {
      name: "Université de Kara (UK)",
      slug: "universite-de-kara",
      categoryId: catUnivPublique.id,
      city: "Kara",
      country: "TG",
      address: "Kara, Région de la Kara, Togo",
      description: "Deuxième université publique du Togo, engagée pour le développement des sciences et de l'innovation.",
      verificationStatus: "VERIFIED",
      subscriberCount: 680,
      domains: JSON.stringify(["Sciences Économiques", "Agronomie", "Sciences de la Santé"]),
    },
  });

  const esag = await prisma.institution.create({
    data: {
      name: "ESAG-NDE",
      slug: "esag-nde",
      categoryId: catGrandeEcole.id,
      city: "Lomé",
      country: "TG",
      description: "École Supérieure d'Administration et de Gestion Notre-Dame de l'Église.",
      verificationStatus: "CLAIMED", // In verification for demo
      subscriberCount: 310,
    },
  });

  // 7. Clubs universitaires
  const clubInfoEsgis = await prisma.club.create({
    data: {
      name: "Club Informatique ESGIS (TechClub)",
      slug: "techclub-esgis",
      categoryId: catTech.id,
      institutionId: esgis.id,
      isOfficial: true,
      verificationStatus: "VERIFIED",
      description: "Communauté des étudiants passionnés de programmation, hackathons et sécurité informatique.",
      subscriberCount: 340,
    },
  });

  const clubEntreprendreEsgis = await prisma.club.create({
    data: {
      name: "Club Entrepreneuriat ESGIS",
      slug: "entrepreneuriat-esgis",
      categoryId: catEntrepreneuriat.id,
      institutionId: esgis.id,
      isOfficial: true,
      verificationStatus: "VERIFIED",
      description: "Incubateur d'idées, networking et accompagnement des projets de startups étudiantes.",
      subscriberCount: 220,
    },
  });

  const clubFootEsgis = await prisma.club.create({
    data: {
      name: "Club Football ESGIS",
      slug: "football-esgis",
      categoryId: catSport.id,
      institutionId: esgis.id,
      isOfficial: false,
      verificationStatus: "UNVERIFIED",
      description: "Équipe sportive et organisation des tournois inter-universitaires de football.",
      subscriberCount: 110,
    },
  });

  const clubRobotiqueUL = await prisma.club.create({
    data: {
      name: "Club Robotique & IoT Université de Lomé",
      slug: "robotique-ul",
      categoryId: catTech.id,
      institutionId: ul.id,
      isOfficial: true,
      verificationStatus: "VERIFIED",
      description: "Conception de robots, systèmes embarqués et projets d'automatisation à l'Université de Lomé.",
      subscriberCount: 512,
    },
  });

  const clubDebatUL = await prisma.club.create({
    data: {
      name: "Club d'Éloquence et Débats UL",
      slug: "eloquence-ul",
      categoryId: catCulture.id,
      institutionId: ul.id,
      isOfficial: true,
      verificationStatus: "VERIFIED",
      description: "Art oratoire, concours de plaidoiries et joutes verbales à l'Université de Lomé.",
      subscriberCount: 380,
    },
  });

  // 8. Rôles et affectations de pages
  // Kofi est Gestionnaire d'Établissement sur ESGIS
  await prisma.userPageRole.create({
    data: {
      userId: managerKofi.id,
      roleId: institutionManagerRole.id,
      pageType: "INSTITUTION",
      institutionId: esgis.id,
      isActive: true,
      acceptedAt: new Date(),
    },
  });

  // Kofi est aussi gestionnaire du Club Informatique ESGIS
  await prisma.userPageRole.create({
    data: {
      userId: managerKofi.id,
      roleId: clubManagerRole.id,
      pageType: "CLUB",
      clubId: clubInfoEsgis.id,
      isActive: true,
      acceptedAt: new Date(),
    },
  });

  // 9. Abonnements (Respect de la règle clé !)
  // Amadou s'abonne à ESGIS, mais UNIQUEMENT au Club Informatique et Club Entrepreneuriat (PAS au Club Football !)
  await prisma.subscription.create({
    data: { userId: studentAmadou.id, pageType: "INSTITUTION", institutionId: esgis.id },
  });
  await prisma.subscription.create({
    data: { userId: studentAmadou.id, pageType: "CLUB", clubId: clubInfoEsgis.id },
  });
  await prisma.subscription.create({
    data: { userId: studentAmadou.id, pageType: "CLUB", clubId: clubEntreprendreEsgis.id },
  });

  // Aïcha s'abonne à UL et au Club Robotique UL
  await prisma.subscription.create({
    data: { userId: studentAicha.id, pageType: "INSTITUTION", institutionId: ul.id },
  });
  await prisma.subscription.create({
    data: { userId: studentAicha.id, pageType: "CLUB", clubId: clubRobotiqueUL.id },
  });

  // 10. Publications
  const post1 = await prisma.post.create({
    data: {
      title: "Rentrée académique 2026-2027 : Calendrier officiel et inscriptions",
      content: "La direction de l'ESGIS informe l'ensemble des étudiants que les réinscriptions pour le semestre pair sont ouvertes du 10 au 25 novembre. Veuillez vous munir de votre quitus bancaire.",
      pageType: "INSTITUTION",
      institutionId: esgis.id,
      authorId: managerKofi.id,
      type: "OFFICIAL",
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  const post2 = await prisma.post.create({
    data: {
      title: "Hackathon Togo Code Challenge : 48h pour créer l'Afrique de demain",
      content: "Le Club Informatique ESGIS organise la 4e édition du Togo Code Challenge le weekend prochain. Thèmes : FinTech, Santé connectée et Éducation. Inscription gratuite pour toutes les universités.",
      pageType: "CLUB",
      clubId: clubInfoEsgis.id,
      authorId: managerKofi.id,
      type: "EVENT",
      status: "PUBLISHED",
      publishedAt: new Date(Date.now() - 3600 * 1000 * 4), // 4h ago
    },
  });

  const post3 = await prisma.post.create({
    data: {
      title: "Appel à candidatures : Programme Startup Campus 2026",
      content: "Porteurs de projets innovants, venez pitcher votre idée devant un jury d'investisseurs togolais lors de la soirée annuelle de l'entrepreneuriat.",
      pageType: "CLUB",
      clubId: clubEntreprendreEsgis.id,
      authorId: managerKofi.id,
      type: "ANNOUNCEMENT",
      status: "PUBLISHED",
      publishedAt: new Date(Date.now() - 3600 * 1000 * 24), // 1 day ago
    },
  });

  const post4 = await prisma.post.create({
    data: {
      title: "Match amical contre l'Université de Lomé ce samedi",
      content: "Venez nombreux encourager l'équipe de football de l'ESGIS au stade omnisports de Lomé.",
      pageType: "CLUB",
      clubId: clubFootEsgis.id,
      authorId: managerKofi.id,
      type: "NEWS",
      status: "PUBLISHED",
      publishedAt: new Date(Date.now() - 3600 * 1000 * 36),
    },
  });

  const post5 = await prisma.post.create({
    data: {
      title: "Université de Lomé : Colloque scientifique international sur l'IA",
      content: "L'UL accueille les chercheurs de 15 pays africains pour débattre de l'impact des technologies émergentes sur le développement durable.",
      pageType: "INSTITUTION",
      institutionId: ul.id,
      authorId: adminUser.id,
      type: "EVENT",
      status: "PUBLISHED",
      publishedAt: new Date(Date.now() - 3600 * 1000 * 12),
    },
  });

  // 11. Notifications pour les abonnés
  // Pour post1 (ESGIS) -> Amadou est abonné
  await prisma.notification.create({
    data: { userId: studentAmadou.id, postId: post1.id, type: "ANNOUNCEMENT" },
  });

  // Pour post2 (Club Info) -> Amadou est abonné
  await prisma.notification.create({
    data: { userId: studentAmadou.id, postId: post2.id, type: "EVENT" },
  });

  // Pour post3 (Club Entrepreneuriat) -> Amadou est abonné
  await prisma.notification.create({
    data: { userId: studentAmadou.id, postId: post3.id, type: "NEW_POST" },
  });

  // Pour post5 (UL) -> Aïcha est abonnée
  await prisma.notification.create({
    data: { userId: studentAicha.id, postId: post5.id, type: "EVENT" },
  });

  // 12. Read Receipts
  // Amadou a lu post1, mais PAS post2 ni post3 !
  await prisma.readReceipt.create({
    data: { userId: studentAmadou.id, postId: post1.id },
  });

  // 13. Audit logs
  await prisma.auditLog.create({
    data: {
      actorId: adminUser.id,
      action: "PLATFORM_INITIALIZED",
      targetType: "SYSTEM",
      meta: JSON.stringify({ country: "TG", version: "1.0.0" }),
    },
  });

  console.log("✅ Seed GOULCOMMUNITY terminé avec succès !");
  console.log("--------------------------------------------------");
  console.log("Comptes de test prêts :");
  console.log("• Super Admin : admin@goulcommunity.tg / Admin2024!");
  console.log("• Étudiant    : amadou@demo.tg / Student2024!");
  console.log("• Étudiante   : aicha@demo.tg / Student2024!");
  console.log("• Gestionnaire: kofi@demo.tg / Manager2024!");
  console.log("--------------------------------------------------");
}

main()
  .catch((e) => {
    console.error("❌ Erreur pendant le seed :", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
