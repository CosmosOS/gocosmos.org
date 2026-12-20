import type { Strings } from './types';

/* French. « vous » for the reader, a space before : ; ! ?, product and
   technology names kept in English (Cosmos, NativeAOT, IL2CPU, .NET, C#).
   Where the French calque means nothing to a developer, use the English
   word French developers actually say: « sur du hardware » for bare metal
   (not « matériel nu » or « sur le métal »), « bootloader » for the loader. */
export const fr: Strings = {
  meta: {
    title: 'Cosmos : écrivez un OS en C# moderne',
    description: 'Cosmos est un framework open source pour écrire un système d’exploitation en C#. Écrivez votre noyau en C# 14, compilez-le avec NativeAOT et démarrez-le sur du hardware x64 ou ARM64.',
  },
  nav: {
    skip: 'Aller au contenu',
    features: 'Fonctionnalités',
    projects: 'Projets',
    history: 'Histoire',
    pauseMotion: 'Mettre en pause les animations d’arrière-plan',
    resumeMotion: 'Reprendre les animations d’arrière-plan',
    toLight: 'Passer au thème clair',
    toDark: 'Passer au thème sombre',
    toggleTheme: 'Changer de thème',
    github: 'GitHub',
    getStarted: 'Commencer',
    getStartedLabel: 'Commencer : documentation Cosmos',
    language: 'Langue',
    blog: 'Blog',
    blogInEnglish: ' (en anglais)',
  },
  hero: {
    release: 'Version NativeAOT',
    titleBefore: 'Écrivez un OS en ',
    titleAccent: 'C#\u00a0moderne',
    titleAfter: '.',
    titleLine2: 'Compilé à l’avance.',
    titleLine3: 'Tourne sur tout matériel.',
    sub: 'Cosmos est un framework open source pour écrire un système d’exploitation en C#. Écrivez votre noyau en C# 14, compilez-le avec NativeAOT et démarrez-le sur x64 ou ARM64 : pas de JIT, pas de runtime managé.',
    join: 'Rejoindre la communauté',
    star: 'Star sur GitHub',
    recording: 'Enregistrement de cosmos build compilant le noyau HelloWorld, puis de cosmos run le démarrant dans QEMU avec la sortie UART en direct',
  },
  features: {
    eyebrow: '// ce qu’il y a dedans',
    title: 'Tout ce qu’il faut pour démarrer du C# sur du hardware.',
    sub: 'Gen3 remplace IL2CPU par la chaîne d’outils .NET officielle. Tout ce qui est au-dessus (GC, ordonnanceur, pilotes, réseau, système de fichiers) est du C# que vous pouvez lire, plugger ou remplacer.',
    specs: {
      build: { value: 'dotnet build → ISO amorçable', desc: 'Le pipeline de build Cosmos enchaîne la génération de code NativeAOT, l’assemblage et l’édition de liens, puis produit une ISO amorçable pour le bootloader Limine.' },
      plugs: { value: 'patching IL avec Mono.Cecil', desc: 'Cosmos.Patcher remplace des méthodes du runtime au niveau IL avant que NativeAOT ne les compile.' },
      arch: { value: 'x64 · ARM64, RISC-V prévu', desc: 'Cible choisie par le RuntimeIdentifier : interruptions APIC sur x64, GIC sur ARM64, assembleur GAS sur les deux, MMIO là où il n’y a pas d’E/S par port.' },
      bcl: { value: 'la vraie BCL .NET', desc: 'Chaînes, collections, génériques, threads, Console : compilés par NativeAOT, sans JIT ni runtime managé.' },
      kernel: { value: 'GC · ordonnanceur · exceptions', desc: 'GC marquage-balayage avec analyse précise de la pile, ordonnanceur préemptif à priorités (stride scheduling) avec verrous, gestion des exceptions avec déroulement de la pile.' },
      net: { value: 'System.Net.Sockets', desc: 'Sockets TCP et UDP sur la pile réseau de Cosmos : ARP, IPv4, DHCP et DNS. HTTPS/TLS est sur la feuille de route.' },
      disk: { value: 'System.IO jusqu’au disque', desc: 'Pilotes AHCI/SATA et NVMe, partitionnement MBR/GPT/EBR, FAT12/16/32 sur un VFS de type Unix.' },
      gfx: { value: 'Canvas · entrées', desc: 'API Canvas à double tampon sur le framebuffer UEFI GOP (via Limine), entrées clavier et souris.' },
      plat: { value: 'ACPI · UART', desc: 'Prise en charge d’ACPI via la bibliothèque LAI, plus un port série UART pour journaliser et déboguer le noyau.' },
    },
  },
  projects: {
    eyebrow: '// construit avec cosmos',
    title: 'Projets à découvrir',
    sub: 'Vous ne savez pas par où commencer ? Parcourez ces projets pour apprendre Cosmos par l’exemple et trouver l’inspiration !',
    stars: ' étoiles',
    repos: n => `${n} dépôts`,
    updated: date => `mis à jour le ${date}`,
    tagBefore: 'ajoutez le topic ',
    tagAfter: ' au vôtre pour apparaître ici',
  },
  timeline: {
    eyebrow: '// trois générations',
    title: 'Dix-huit ans de C# sur du hardware.',
    sub: 'Cosmos a eu trois vies. Gen3 est la plus grande refondation depuis la naissance du projet.',
    eras: {
      gen1: {
        date: '2007',
        subject: 'La preuve.',
        body: 'Le Cosmos d’origine. La preuve qu’on pouvait compiler du C# en quelque chose qui démarre sur du hardware. Un petit projet avec une grande idée.',
      },
      gen2: {
        date: 'années 2010 à 2024',
        subject: 'L’ère IL2CPU.',
        body: 'Un compilateur IL vers x86 maison, construit et maintenu par la communauté pendant plus de dix ans. IL2CPU traduisait le bytecode .NET directement en assembleur et a fait tourner des OS amateurs pendant des années.',
      },
      gen3: {
        date: 'Aujourd’hui',
        subject: 'NativeAOT.',
        body: 'Nous avons retiré 15 ans de compilateur maison pour nous appuyer sur NativeAOT. Cosmos patche désormais le pipeline AOT officiel de .NET au niveau IL : fonctionnalités modernes du langage, builds plus rapides, moins de code à maintenir.',
      },
    },
  },
  contributors: {
    eyebrow: '// les personnes',
    title: 'Construit par la communauté.',
    sub: people => `Tous les auteurs de l’histoire de Cosmos : ${people} personnes sur les deux générations, de la preuve de concept de 2007 à Gen3.`,
    commits: (n, formatted) => `${formatted} commit${n === 1 ? '' : 's'}`,
    profile: who => `${who}, profil GitHub`,
  },
  footer: {
    tagline: 'Fait en C# sur du hardware.',
    project: 'Projet',
    community: 'Communauté',
    resources: 'Ressources',
    features: 'Fonctionnalités',
    projects: 'Projets',
    history: 'Histoire',
    blog: 'Blog',
    github: 'GitHub',
    issues: 'Issues',
    board: 'Tableau des priorités',
    docs: 'Documentation',
    article: 'Article Gen3',
    gen2: 'Cosmos Gen2',
  },
};
