import type { CauseId, Language } from '../types';

export interface CauseCopy {
  title: string;
  subtitle: string;
  milestoneLabel: string;
}

export interface TranslationBundle {
  brandName: string;
  nav: {
    operation: string;
    logout: string;
    myDonations: string;
  };
  stepsProgress: {
    step1: string;
    step2: string;
    step3: string;
  };
  auth: {
    tabLogin: string;
    tabRegister: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submitLogin: string;
    submitRegister: string;
    submitting: string;
    errorInvalidLogin: string;
    errorEmailExists: string;
    errorInvalidFormat: string;
    errorGeneric: string;
    helperNote: string;
    orSeparator: string;
    continueWithGoogle: string;
    continueWithFacebook: string;
    popupBlocked: string;
    oauthNotConfigured: string;
    oauthFailed: string;
  };
  welcome: {
    kicker: string;
    title: string;
    subtitle: string;
    ctaSecondary: string;
    posterCaption: string;
    stepsTitle: string;
    steps: {
      title: string;
      desc: string;
    }[];
  };
  upload: {
    title: string;
    subtitle: string;
    dropTitle: string;
    dropHint: string;
    chooseFile: string;
    takePhoto: string;
    sampleBtn: string;
    sampleNote: string;
    loadingTitle: string;
    loadingSubtitle: string;
    duplicateTitle: string;
    duplicateMessage: string;
    duplicateRetry: string;
    wrongType: string;
    fileTooLarge: string;
    apiError: string;
    fallbackTitle: string;
    fallbackMessageUnreadable: string;
    fallbackMessageNoLine: string;
    fallbackAmountLabel: string;
    fallbackContinue: string;
    retryAutoRead: string;
    retryUpload: string;
    detectedTitle: string;
    detectedLineLabel: string;
    detectedAmountLabel: string;
    confirmDetectedBtn: string;
    privacyHint: string;
  };
  thankYou: {
    modalTitle: string;
    modalClose: string;
    mandatoryArabicPhrase: string;
    receiptReadBadge: string;
    sampleModeBadge: string;
    tiers: {
      tier1: string;
      tier2: string;
      tier3: string;
      tier4: string;
    };
  };
  impact: {
    amountLabel: string;
    choiceTitle: string;
    choiceHelper: string;
    remainingLabel: string;
    allocatedLabel: string;
    allHereBtn: string;
    autoSplitBtn: string;
    confirmChoiceBtn: string;
    confirmingBtn: string;
    confirmedBannerTitle: string;
    confirmedBannerText: string;
    busGoalTitle: string;
    busGoalSubtitle: string;
    collectiveTitle: string;
    collectiveSubtitle: string;
    demoBadge: string;
    demoChoiceNote: string;
    milestonesTitle: string;
    unlockedLabel: string;
    lockedLabel: string;
    learnOperationBtn: string;
    scanAnotherBtn: string;
    myTotalLabel: string;
    myDonationsCount: string;
    contributorsTitle: string;
    contributorsSubtitle: string;
    youBadge: string;
    demoContributorBadge: string;
    ticketsLabel: string;
    causes: Record<CauseId, CauseCopy>;
  };
  operation: {
    title: string;
    subtitle: string;
    flowTitle: string;
    flowSteps: {
      title: string;
      desc: string;
    }[];
    sosveTitle: string;
    sosveVerifiedIntro: string;
    sosvePoints: string[];
    placeholderLabel: string;
    placeholderText: string;
    ocrTitle: string;
    ocrDescription: string;
    ocrLimits: string[];
    backToUpload: string;
    backToLogin: string;
  };
  footer: {
    prototypeNotice: string;
    privacyNote: string;
    attribution: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  fr: {
    brandName: 'Farha',
    nav: {
      operation: 'Opération 1 dinar',
      logout: 'Déconnexion',
      myDonations: 'Mes dons',
    },
    stepsProgress: {
      step1: 'Étape 1 / 3 · Connexion',
      step2: 'Étape 2 / 3 · Téléverser votre ticket',
      step3: 'Étape 3 / 3 · Merci & choix d’impact',
    },
    auth: {
      tabLogin: 'Se connecter',
      tabRegister: 'Créer un compte',
      nameLabel: 'Prénom ou pseudo',
      namePlaceholder: 'Ex. Amine',
      emailLabel: 'Adresse e-mail',
      emailPlaceholder: 'vous@exemple.com',
      passwordLabel: 'Mot de passe',
      passwordPlaceholder: '6 caractères minimum',
      submitLogin: 'Se connecter et continuer',
      submitRegister: 'Créer mon compte et continuer',
      submitting: 'Connexion en cours...',
      errorInvalidLogin: 'Adresse e-mail ou mot de passe incorrect.',
      errorEmailExists: 'Un compte existe déjà avec cette adresse e-mail.',
      errorInvalidFormat:
        'Veuillez saisir un prénom (2+ caractères), un e-mail valide et un mot de passe (6+ caractères).',
      errorGeneric: 'Impossible de vous connecter pour le moment. Veuillez réessayer.',
      helperNote: 'Connectez-vous pour accéder à la page de dépôt de votre ticket.',
      orSeparator: 'ou',
      continueWithGoogle: 'Continuer avec Gmail / Google',
      continueWithFacebook: 'Continuer avec Facebook',
      popupBlocked: 'Veuillez autoriser les fenêtres pop-up pour vous connecter.',
      oauthNotConfigured:
        'La connexion externe n’est pas encore configurée sur ce serveur (identifiants OAuth manquants dans les secrets).',
      oauthFailed: 'La connexion externe a été annulée ou a échoué.',
    },
    welcome: {
      kicker: "Farha · SOS Villages d'Enfants Tunisie",
      title: "Merci d'avoir fait la différence",
      subtitle:
        'Connectez-vous en un instant, puis téléversez votre ticket de caisse pour recevoir notre merci et choisir où orienter votre don déjà fait en caisse.',
      ctaSecondary: "Découvrir l'opération 1 dinar",
      posterCaption:
        'Affiche officielle de la campagne « كمل دينار على سوم قضيتك وخلى فرحة صغير تكمل ».',
      stepsTitle: 'Comment ça marche en 3 gestes simples',
      steps: [
        {
          title: '1. Vous avez donné en caisse',
          desc: 'Lors de vos achats, vous avez ajouté 1 DT ou plus avec la mention « Don volontaire SOS ».',
        },
        {
          title: '2. Connectez-vous et téléversez',
          desc: 'Après votre connexion, importez ou photographiez votre ticket (JPG, PNG ou PDF).',
        },
        {
          title: '3. Choisissez votre impact',
          desc: 'Découvrez notre merci personnalisé et indiquez vers quel besoin scolaire orienter votre don.',
        },
      ],
    },
    upload: {
      title: 'Téléversez votre ticket de caisse',
      subtitle:
        'Nous lisons uniquement la ligne de don volontaire (ex. « DON VOLONTAI », « Don volontaire SOS » ou « DON ») et vérifions que le ticket n’a pas déjà été utilisé.',
      dropTitle: 'Glissez votre ticket ici ou touchez pour choisir',
      dropHint: 'Formats acceptés : JPG, PNG, WebP ou PDF (max 10 Mo)',
      chooseFile: 'Choisir un fichier',
      takePhoto: 'Prendre une photo',
      sampleBtn: 'Essayer avec un ticket exemple (3 DT)',
      sampleNote: 'Idéal pour tester la démonstration sans ticket papier sous la main.',
      loadingTitle: 'Lecture de votre ticket...',
      loadingSubtitle: 'Nous repérons votre don volontaire SOS en douceur.',
      duplicateTitle: 'Ticket déjà enregistré',
      duplicateMessage: 'Ce ticket a déjà été utilisé, merci !',
      duplicateRetry: 'Essayer un autre ticket',
      wrongType: 'Format non pris en charge. Merci de choisir une image (JPG, PNG) ou un fichier PDF.',
      fileTooLarge: 'Ce fichier dépasse 10 Mo. Merci de choisir une image plus légère.',
      apiError:
        'La lecture automatique est momentanément saturée. Veuillez réessayer dans quelques secondes.',
      fallbackTitle: 'Lecture automatique impossible pour ce ticket',
      fallbackMessageUnreadable:
        'La photo semble floue ou trop sombre. Merci de reprendre une photo bien nette et éclairée du ticket.',
      fallbackMessageNoLine:
        'Aucune ligne de don (« DON VOLONTAI », « DON VOLONTAIRE », « DON SOS » ou « DON ») n’a été détectée sur ce ticket. Merci de vérifier que votre photo est bien nette et montre le don.',
      fallbackAmountLabel: 'Montant déjà donné en caisse (en DT)',
      fallbackContinue: 'Continuer vers mon merci',
      retryAutoRead: 'Réessayer la lecture automatique',
      retryUpload: 'Importer un autre ticket',
      detectedTitle: 'Ligne détectée sur votre ticket',
      detectedLineLabel: 'Ligne lue automatiquement',
      detectedAmountLabel: 'Montant détecté',
      confirmDetectedBtn: 'Confirmer et voir mon merci',
      privacyHint:
        'Confidentialité : aucune photo de ticket n’est conservée — seul un identifiant chiffré (hash) empêche les doublons.',
    },
    thankYou: {
      modalTitle: 'Merci du fond du cœur !',
      modalClose: 'Choisir où va mon don',
      mandatoryArabicPhrase: 'عيشك هكا خليت فرحة صغير تكمل',
      receiptReadBadge: 'Ticket lu avec succès',
      sampleModeBadge: 'Mode démonstration (ticket exemple)',
      tiers: {
        tier1: 'Un petit geste qui commence quelque chose de grand pour un enfant.',
        tier2: 'Votre geste offre un stylo et un cahier pour écrire de nouveaux rêves.',
        tier3: 'Votre générosité aide à préparer un cartable et toute une journée d’école sereine.',
        tier4: 'Un élan du cœur exceptionnel qui illumine durablement le chemin scolaire d’un enfant.',
      },
    },
    impact: {
      amountLabel: 'Votre don volontaire en caisse',
      choiceTitle: 'Où souhaitez-vous que votre don aille ?',
      choiceHelper:
        'Votre don a déjà été fait en caisse. Ici, vous choisissez simplement où il va.',
      remainingLabel: 'Reste à répartir',
      allocatedLabel: 'Réparti',
      allHereBtn: 'Tout mettre ici',
      autoSplitBtn: 'Répartir équitablement',
      confirmChoiceBtn: 'Confirmer mon choix',
      confirmingBtn: 'Enregistrement...',
      confirmedBannerTitle: 'Choix enregistré, merci !',
      confirmedBannerText:
        'Votre préférence a été ajoutée aux compteurs collectifs de démonstration ci-dessous.',
      busGoalTitle: 'Objectif Bus Scolaire',
      busGoalSubtitle: 'Transport sûr pour les enfants vers l’école',
      collectiveTitle: 'Progression collective',
      collectiveSubtitle:
        'Chaque geste s’additionne pour débloquer ensemble de nouveaux équipements scolaires.',
      demoBadge: 'Données de démonstration / Demo data',
      demoChoiceNote:
        'Note d’honnêteté : votre choix exprime une préférence de démonstration d’impact ; ce site ne prélève ni ne déplace aucun fonds réel.',
      milestonesTitle: 'Paliers collectifs débloqués',
      unlockedLabel: 'Débloqué',
      lockedLabel: 'En cours',
      learnOperationBtn: "Découvrir l'opération 1 dinar",
      scanAnotherBtn: 'Téléverser un autre ticket',
      myTotalLabel: 'Votre cumul personnel',
      myDonationsCount: 'ticket(s) confirmé(s)',
      contributorsTitle: 'Liste des contributeurs',
      contributorsSubtitle:
        'Merci aux donateurs qui ont déjà partagé leur geste solidaire.',
      youBadge: 'Vous',
      demoContributorBadge: 'Démo',
      ticketsLabel: 'ticket(s)',
      causes: {
        pens: {
          title: 'Stylos et trousses',
          subtitle: 'Écrire, dessiner et ne manquer de rien en classe.',
          milestoneLabel: 'Stylos',
        },
        books: {
          title: 'Cahiers et livres',
          subtitle: 'Des fournitures essentielles pour suivre chaque leçon.',
          milestoneLabel: 'Cahiers & livres',
        },
        backpacks: {
          title: 'Sacs à dos',
          subtitle: 'Un cartable solide pour aller à l’école avec fierté.',
          milestoneLabel: 'Sacs à dos',
        },
        clothes_tablets: {
          title: 'Vêtements et tablettes',
          subtitle: 'Rester au chaud l’hiver et accéder au numérique éducatif.',
          milestoneLabel: 'Vêtements & tablettes',
        },
        school_bus: {
          title: 'Bus scolaire',
          subtitle: 'Assurer le trajet quotidien et éviter l’abandon scolaire.',
          milestoneLabel: 'Bus scolaire',
        },
      },
    },
    operation: {
      title: "L'opération « 1 dinar » en caisse",
      subtitle:
        'Comment un dinar volontaire au supermarché devient une aide concrète contre le décrochage scolaire.',
      flowTitle: 'Le parcours de votre don',
      flowSteps: [
        {
          title: '1. En caisse au supermarché',
          desc: 'Vous demandez d’ajouter 1 DT ou plus à votre total lors du passage en caisse dans une enseigne partenaire.',
        },
        {
          title: '2. Sur votre ticket de caisse',
          desc: 'Le montant apparaît clairement sous la ligne « Don volontaire SOS ».',
        },
        {
          title: '3. Reversé à SOS Villages d’Enfants Tunisie',
          desc: 'L’intégralité des dons collectés est transmise à l’association sans frais ni commission.',
        },
        {
          title: '4. Pour garder les enfants à l’école',
          desc: 'Ces ressources soutiennent les fournitures scolaires, les vêtements, l’équipement et le transport scolaire.',
        },
      ],
      sosveTitle: 'Informations issues de sosve.tn',
      sosveVerifiedIntro:
        'L’opération repose sur un partenariat solidaire en caisse dans des grandes surfaces en Tunisie (telles que MG, Carrefour, Monoprix et Géant) avec autorisation officielle, sans aucune commission retenue par les enseignes.',
      sosvePoints: [
        'Objectif central : soutenir la scolarité des enfants et lutter contre le décrochage scolaire.',
        'Transparence : chaque don volontaire est tracé sur le ticket de caisse client.',
        'Aucun frais intermédiaire : 100 % du montant ajouté en caisse est destiné aux programmes de SOS Villages d’Enfants Tunisie.',
      ],
      placeholderLabel: 'Espace réservé à l’équipe — Contenu officiel sosve.tn',
      placeholderText:
        '[À compléter avec le texte officiel et les chiffres exacts publiés sur sosve.tn — aucune statistique inventée n’est affichée ici.]',
      ocrTitle: 'Comment fonctionne la lecture du ticket et quelles sont ses limites ?',
      ocrDescription:
        'Lorsque vous importez une photo ou un PDF, notre serveur interroge un modèle de vision (Gemini) pour repérer la ligne « Don volontaire SOS », extraire le montant en DT et hacher le numéro de ticket (SHA-256) afin d’éviter qu’un même ticket soit compté deux fois.',
      ocrLimits: [
        'L’encre thermique des tickets peut s’effacer ou être froissée : en cas d’image floue, une saisie manuelle du montant reste possible.',
        'Le numéro de ticket n’est jamais stocké en clair : seul un condensat cryptographique anonyme est conservé pour bloquer les doublons.',
        'Ce prototype ne vérifie pas l’authenticité bancaire ou comptable du ticket auprès des caisses des magasins.',
      ],
      backToUpload: 'Téléverser mon ticket',
      backToLogin: 'Retour à la connexion',
    },
    footer: {
      prototypeNotice: 'Farha · Prototype de hackathon, pas le site officiel de SOS.',
      privacyNote:
        'Vie privée : seuls le montant du don, le hash du ticket et votre choix anonyme sont conservés. Aucun paiement.',
      attribution:
        'Conçu pour Code for a Cause (SOS SUP’COM) · Basé sur React, Tailwind CSS, Lucide Icons, Google Fonts (Cairo & Quicksand) et Gemini Vision.',
    },
  },
  ar: {
    brandName: 'فرحة',
    nav: {
      operation: 'عملية 1 دينار',
      logout: 'تسجيل الخروج',
      myDonations: 'تبرعاتي',
    },
    stepsProgress: {
      step1: 'الخطوة 1 / 3 · تسجيل الدخول',
      step2: 'الخطوة 2 / 3 · رفع وصل الشراء',
      step3: 'الخطوة 3 / 3 · رسالة الشكر واختيار الأثر',
    },
    auth: {
      tabLogin: 'تسجيل الدخول',
      tabRegister: 'إنشاء حساب',
      nameLabel: 'الاسم أو اللقب',
      namePlaceholder: 'مثال: أمين',
      emailLabel: 'البريد الإلكتروني',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'كلمة المرور',
      passwordPlaceholder: '6 أحرف على الأقل',
      submitLogin: 'تسجيل الدخول والمتابعة',
      submitRegister: 'إنشاء الحساب والمتابعة',
      submitting: 'جاري تسجيل الدخول...',
      errorInvalidLogin: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      errorEmailExists: 'يوجد حساب مسجل مسبقاً بهذا البريد الإلكتروني.',
      errorInvalidFormat:
        'يرجى إدخال الاسم (حرفان على الأقل)، وبريد إلكتروني صحيح، وكلمة مرور (6 أحرف على الأقل).',
      errorGeneric: 'تعذر تسجيل الدخول حالياً. يرجى المحاولة مرة أخرى.',
      helperNote: 'سجّل الدخول للانتقال إلى صفحة رفع وصل الشراء.',
      orSeparator: 'أو',
      continueWithGoogle: 'المتابعة عبر Gmail / Google',
      continueWithFacebook: 'المتابعة عبر Facebook',
      popupBlocked: 'يرجى السماح بالنوافذ المنبثقة لإتمام تسجيل الدخول.',
      oauthNotConfigured:
        'تسجيل الدخول عبر هذا المزوّد غير مُعدّ بعد على الخادم (مفاتيح OAuth غير مضبوطة).',
      oauthFailed: 'تم إلغاء تسجيل الدخول الخارجي أو تعذر إتمامه.',
    },
    welcome: {
      kicker: 'فرحة · قرى الأطفال SOS تونس',
      title: 'شكراً لأنك صنعت الفرق',
      subtitle:
        'سجّل الدخول في لحظة، ثم ارفع وصل الشراء لتصلك رسالة الشكر وتختار أين يتجه تبرعك الذي أضفته عند الصندوق.',
      ctaSecondary: 'اكتشف عملية 1 دينار',
      posterCaption: 'الملصق الرسمي للحملة: «كمل دينار على سوم قضيتك وخلى فرحة صغير تكمل».',
      stepsTitle: 'كيف تعمل المنصة في 3 خطوات بسيطة',
      steps: [
        {
          title: '1. تبرعت عند الصندوق',
          desc: 'أثناء خلاص مشترياتك، أضفت 1 دينار أو أكثر تحت سطر «Don volontaire SOS».',
        },
        {
          title: '2. سجّل الدخول وارفع الوصل',
          desc: 'بعد تسجيل الدخول، صوّر الوصل أو أرفقه (JPG أو PNG أو PDF).',
        },
        {
          title: '3. اختر أثر تبرعك',
          desc: 'شاهد رسالة الشكر المخصصة لك واختر المجال المدرسي الذي تفضل توجيه هديتك إليه.',
        },
      ],
    },
    upload: {
      title: 'ارفع وصل الشراء الخاص بك',
      subtitle:
        'نقرأ فقط سطر التبرع التطوعي (مثل «DON VOLONTAI» أو «Don volontaire SOS» أو «DON») ونتأكد أن الوصل لم يُستعمل مرتين.',
      dropTitle: 'اسحب الوصل هنا أو اضغط للاختيار',
      dropHint: 'الصيغ المقبولة: JPG أو PNG أو WebP أو PDF (بحد أقصى 10 ميغابايت)',
      chooseFile: 'اختر ملفاً',
      takePhoto: 'التقط صورة',
      sampleBtn: 'جرّب بوصل تجريبي (3 دينار)',
      sampleNote: 'مثالي لتجربة المنصة فوراً حتى دون توفر وصل ورقي أمامك.',
      loadingTitle: 'جاري قراءة الوصل...',
      loadingSubtitle: 'نبحث بلطف عن مبلغ تبرعك التطوعي لـ SOS.',
      duplicateTitle: 'تم تسجيل هذا الوصل مسبقاً',
      duplicateMessage: 'لقد تم استخدام هذا الوصل من قبل، شكراً لك!',
      duplicateRetry: 'تجربة وصل آخر',
      wrongType: 'صيغة الملف غير مدعومة. يرجى اختيار صورة (JPG أو PNG) أو ملف PDF.',
      fileTooLarge: 'حجم الملف يتجاوز 10 ميغابايت. يرجى اختيار صورة أصغر حجماً.',
      apiError:
        'خدمة القراءة الآلية مشغولة مؤقتاً. يرجى إعادة المحاولة بعد ثوانٍ.',
      fallbackTitle: 'تعذرت القراءة الآلية لهذا الوصل',
      fallbackMessageUnreadable:
        'تبدو الصورة غير واضحة أو داكنة. يرجى التقاط صورة أوضح وأكثر إضاءة للوصل.',
      fallbackMessageNoLine:
        'لم يتم رصد سطر تبرع (« DON VOLONTAI » أو « DON VOLONTAIRE » أو « DON ») في هذا الوصل. يرجى التأكد من وضوح الصورة وظهور سطر التبرع.',
      fallbackAmountLabel: 'المبلغ الذي تبرعت به عند الصندوق (بالدينار)',
      fallbackContinue: 'المتابعة إلى رسالة الشكر',
      retryAutoRead: 'إعادة القراءة الآلية',
      retryUpload: 'رفع وصل آخر',
      detectedTitle: 'تم رصد سطر التبرع في وصلك',
      detectedLineLabel: 'السطر المقروء تلقائياً',
      detectedAmountLabel: 'المبلغ المرصود',
      confirmDetectedBtn: 'تأكيد وعرض رسالة الشكر',
      privacyHint:
        'الخصوصية: لا نحتفظ بأي صورة للوصل — يُحفظ فقط بصمة مشفرة (Hash) لمنع التكرار.',
    },
    thankYou: {
      modalTitle: 'شكراً لك من القلب!',
      modalClose: 'اختر أين يذهب تبرعك',
      mandatoryArabicPhrase: 'عيشك هكا خليت فرحة صغير تكمل',
      receiptReadBadge: 'تمت قراءة الوصل بنجاح',
      sampleModeBadge: 'وضع التجربة (وصل افتراضي)',
      tiers: {
        tier1: 'لفتة بسيطة اليوم تبدأ أثراً كبيراً في حياة طفل.',
        tier2: 'لفتتك الدافئة تهدي قلماً وكراساً يفتحان باب المدرسة لطفل.',
        tier3: 'كرمك يساهم في تجهيز محفظة ويوم دراسي كامل مليء بالفرح.',
        tier4: 'عطاء استثنائي من القلب ينير مستقبل طفل ويحمي حلمه الدراسي.',
      },
    },
    impact: {
      amountLabel: 'تبرعك التطوعي عند الصندوق',
      choiceTitle: 'أين تحب أن يذهب تبرعك؟',
      choiceHelper: 'لقد تم تبرعك بالفعل عند الصندوق. هنا تختار فقط أين تتمنى أن يذهب.',
      remainingLabel: 'المتبقي للتوزيع',
      allocatedLabel: 'الموزّع',
      allHereBtn: 'توجيه الكل هنا',
      autoSplitBtn: 'توزيع متساوٍ',
      confirmChoiceBtn: 'تأكيد اختياري',
      confirmingBtn: 'جاري الحفظ...',
      confirmedBannerTitle: 'تم تسجيل اختيارك، شكراً!',
      confirmedBannerText: 'أضيفت مساهمتك إلى عدادات الأثر الجماعي التجريبية أدناه.',
      busGoalTitle: 'هدف الحافلة المدرسية',
      busGoalSubtitle: 'نقل آمن ومنتظم للأطفال نحو المدرسة',
      collectiveTitle: 'التقدم الجماعي',
      collectiveSubtitle: 'كل دينار يضاف إلى بقية التبرعات لفتح تجهيزات مدرسية جديدة معاً.',
      demoBadge: 'بيانات تجريبية / Demo data',
      demoChoiceNote:
        'ملاحظة شفافية: اختيارك يعبّر عن تفضيل تجريبي للأثر؛ هذا الموقع لا يجمع أموالاً ولا ينقل أرصدة فعلية.',
      milestonesTitle: 'مراحل الأثر الجماعي',
      unlockedLabel: 'مفتوح',
      lockedLabel: 'قيد التقدم',
      learnOperationBtn: 'اكتشف عملية 1 دينار',
      scanAnotherBtn: 'رفع وصل آخر',
      myTotalLabel: 'إجمالي تبرعاتك الشخصية',
      myDonationsCount: 'وصل (وصولات) مؤكدة',
      contributorsTitle: 'قائمة المساهمين',
      contributorsSubtitle:
        'شكراً للمتبرعين الذين شاركوا مساهمتهم التضامنية معنا.',
      youBadge: 'أنت',
      demoContributorBadge: 'تجريبي',
      ticketsLabel: 'وصل',
      causes: {
        pens: {
          title: 'أقلام ومقلمات',
          subtitle: 'للكتابة والرسم ومتابعة الدروس بثقة.',
          milestoneLabel: 'أقلام',
        },
        books: {
          title: 'كراسات وكتب',
          subtitle: 'أدوات أساسية تساعد كل طفل على التعلم.',
          milestoneLabel: 'كراسات وكتب',
        },
        backpacks: {
          title: 'محافظ مدرسية',
          subtitle: 'حقيبة متينة يحملها الطفل إلى المدرسة بفخر.',
          milestoneLabel: 'محافظ',
        },
        clothes_tablets: {
          title: 'ملابس ولوحات رقمية',
          subtitle: 'دفء في الشتاء ووسائل تعليمية حديثة.',
          milestoneLabel: 'ملابس ولوحات',
        },
        school_bus: {
          title: 'حافلة مدرسية',
          subtitle: 'تأمين التنقل اليومي والحد من الانقطاع المدرسي.',
          milestoneLabel: 'حافلة مدرسية',
        },
      },
    },
    operation: {
      title: 'ما هي عملية «1 دينار»؟',
      subtitle: 'كيف يتحول دينار تطوعي عند الصندوق إلى دعم مباشر لمكافحة الانقطاع المدرسي.',
      flowTitle: 'مسار تبرعك خطوة بخطوة',
      flowSteps: [
        {
          title: '1. عند الصندوق في المغازة',
          desc: 'تطلب إضافة 1 دينار أو أكثر إلى مجموع مشترياتك لدى إحدى المغازات الشريكة.',
        },
        {
          title: '2. على وصل الشراء',
          desc: 'يظهر المبلغ بوضوح على الوصل تحت عبارة «Don volontaire SOS».',
        },
        {
          title: '3. التحويل إلى قرى الأطفال SOS تونس',
          desc: 'يتم تحويل كامل المبالغ المجموعة إلى الجمعية دون أي اقتطاع أو عمولة.',
        },
        {
          title: '4. لمواصلة الأطفال تعليمهم',
          desc: 'تُخصَّص هذه التبرعات للأدوات المدرسية والكتب والملابس والنقل المدرسي.',
        },
      ],
      sosveTitle: 'معطيات من الموقع الرسمي sosve.tn',
      sosveVerifiedIntro:
        'تُنفَّذ الحملة بالشراكة مع مغازات كبرى في تونس (مثل MG وكارفور ومونوبري وجيان) بترخيص رسمي، ودون أي عمولة أو مصاريف على المغازات الشريكة.',
      sosvePoints: [
        'الهدف الأساسي: مساندة تمدرس الأطفال والحد من الانقطاع المدرسي.',
        'الشفافية: يظهر كل تبرع بوضوح في وصل الشراء عند الدفع.',
        'تحويل كامل: 100% من المبالغ المجموعة تذهب لبرامج قرى الأطفال SOS تونس.',
      ],
      placeholderLabel: 'مساحة مخصصة للفريق — النص الرسمي من sosve.tn',
      placeholderText:
        '[يُستبدل هذا النص بالصياغة والأرقام الرسمية المنشورة على موقع sosve.tn دون أي أرقام مختلقة.]',
      ocrTitle: 'كيف تعمل قراءة الوصل وما هي حدودها؟',
      ocrDescription:
        'عند رفع صورة أو ملف PDF، يقرأ الخادم عبر نموذج رؤية (Gemini) سطر «Don volontaire SOS» لاستخراج المبلغ وتوليد بصمة رقمية مشفرة (SHA-256) لرقم الوصل لمنع احتسابه مرتين.',
      ocrLimits: [
        'قد يتلاشى حبر الوصل الحراري أو يكون التصوير مهتزاً؛ عندها نوفر إدخالاً يدوياً سهلاً للمبلغ.',
        'لا يُحفظ رقم الوصل بشكل مقروء أبداً، بل بصمة رقمية مجهولة الهوية لمنع التكرار فقط.',
        'هذا النموذج الأولي لا يتحقق من صحة الوصل مالياً مع أنظمة المغازات.',
      ],
      backToUpload: 'ارفع وصلك الآن',
      backToLogin: 'العودة إلى تسجيل الدخول',
    },
    footer: {
      prototypeNotice: 'فرحة · نموذج هاكاثون، وليس الموقع الرسمي لـ SOS.',
      privacyNote:
        'الخصوصية: نحتفظ فقط بمبلغ التبرع وبصمة الوصل المشفرة واختيارك المجهول. لا يوجد أي دفع.',
      attribution:
        'صُمِّم لهاكاثون Code for a Cause (SOS SUP’COM) · مبني بـ React و Tailwind CSS و Lucide Icons و Google Fonts و Gemini Vision.',
    },
  },
};

export function getTierMessage(amountDt: number, lang: Language): string {
  const tiers = TRANSLATIONS[lang].thankYou.tiers;
  if (amountDt <= 1) return tiers.tier1;
  if (amountDt <= 4) return tiers.tier2;
  if (amountDt <= 9) return tiers.tier3;
  return tiers.tier4;
}
