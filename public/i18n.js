/* إيبلا شوب جملة · الترجمة
   المفتاح هو النص العربي كما يظهر في app.js، والقيمة [الإنجليزية، الفرنسية].
   لإضافة نص جديد: اكتبه بالعربية داخل t('...') في app.js ثم أضف سطره هنا. النص الناقص يظهر بالعربية. */
'use strict';
window.I18N = {
  // ---- عام وقائمة أعلى الصفحة
  'إيبلا شوب جملة': ['Ebla Shop Wholesale', 'Ebla Shop Gros'],
  'بيع بالجملة للتجار فقط': ['Wholesale for traders only', 'Vente en gros, réservée aux professionnels'],
  'المنتجات': ['Products', 'Produits'],
  'الدفع والإرجاع': ['Payment & returns', 'Paiement et retours'],
  'دخول': ['Log in', 'Connexion'],
  'تسجيل تاجر': ['Register', 'Inscription'],
  'لوحة الإدارة': ['Admin', 'Administration'],
  'خروج': ['Log out', 'Déconnexion'],
  'السلة': ['Cart', 'Panier'],
  'طلباتي': ['My orders', 'Mes commandes'],
  'تعذّر الاتصال، حاول مرة أخرى': ['Connection failed, please try again', 'Échec de connexion, veuillez réessayer'],
  'خطأ في الخادم، حاول مرة أخرى': ['Server error, please try again', 'Erreur du serveur, veuillez réessayer'],
  'جارٍ التحميل…': ['Loading…', 'Chargement…'],
  'حفظ': ['Save', 'Enregistrer'],
  'تم الحفظ': ['Saved', 'Enregistré'],
  'حذف': ['Remove', 'Supprimer'],
  'تعديل': ['Edit', 'Modifier'],
  'إضافة': ['Add', 'Ajouter'],

  // ---- حالة الحساب
  'حسابك قيد المراجعة. ستظهر لك الأسعار ويمكنك الطلب بعد موافقة الإدارة.': ['Your account is under review. Prices and ordering open once the admin approves it.', 'Votre compte est en cours de vérification. Les prix et les commandes seront accessibles après validation.'],
  'لم تتم الموافقة على حسابك.': ['Your account was not approved.', 'Votre compte n’a pas été validé.'],
  'تواصل معنا على واتساب': ['Contact us on WhatsApp', 'Contactez-nous sur WhatsApp'],
  'تواصل معنا للاستفسار': ['Contact us for details', 'Contactez-nous pour en savoir plus'],

  // ---- الكتالوج والمنتج
  'منتجات سورية بسعر الجملة': ['Syrian products at wholesale prices', 'Produits syriens à prix de gros'],
  'للتجار وأصحاب المحلات داخل سوريا وفي كل الدول العربية. الأسعار تظهر بعد تسجيل حسابك وموافقة الإدارة عليه. الدفع عند الاستلام عبر شركة الشحن.': ['For traders and shop owners in Syria and across the Arab world. Prices appear once you register and the admin approves your account. Payment is cash on delivery through the shipping company.', 'Pour les commerçants en Syrie et dans tout le monde arabe. Les prix s’affichent après votre inscription et la validation de votre compte. Paiement à la livraison via la société de transport.'],
  'اقرأ شروط الدفع والإرجاع': ['Read the payment and returns terms', 'Lire les conditions de paiement et de retour'],
  'سجّل كتاجر': ['Register as a trader', 'S’inscrire comme professionnel'],
  'لدي حساب': ['I have an account', 'J’ai un compte'],
  'ابحث عن منتج أو رمز…': ['Search a product or code…', 'Rechercher un produit ou un code…'],
  'بحث': ['Search', 'Rechercher'],
  'الكل': ['All', 'Tout'],
  'أقل طلب:': ['Min. order:', 'Commande min. :'],
  'لا توجد منتجات هنا بعد.': ['No products here yet.', 'Aucun produit pour le moment.'],
  'لا توجد منتجات بعد.': ['No products yet.', 'Aucun produit pour le moment.'],
  '← كل المنتجات': ['← All products', '← Tous les produits'],
  'الماركة / المعمل': ['Brand / factory', 'Marque / atelier'],
  'رمز المنتج:': ['Product code:', 'Code produit :'],
  'وحدة البيع': ['Sales unit', 'Unité de vente'],
  'أقل كمية للطلب': ['Minimum order', 'Quantité minimale'],
  'الدفع': ['Payment', 'Paiement'],
  'عند الاستلام عبر شركة الشحن (لا بيع بالآجل)': ['Cash on delivery through the shipping company (no credit)', 'À la livraison via la société de transport (pas de crédit)'],
  'التبديل والإرجاع': ['Exchanges & returns', 'Échanges et retours'],
  'لا يوجد، إلا إن وصلت البضاعة مخالفة للمواصفات أو معيوبة، والكلفة علينا': ['None, unless the goods arrive defective or not as specified; then we pay the return cost', 'Aucun, sauf marchandise défectueuse ou non conforme ; dans ce cas, le retour est à nos frais'],
  'الكمية': ['Quantity', 'Quantité'],
  'ملاحظة على الطلب (لون، مقاس… اختياري)': ['Order note (colour, size… optional)', 'Remarque (couleur, taille… facultatif)'],
  'أضف إلى السلة': ['Add to cart', 'Ajouter au panier'],
  'أُضيف إلى السلة': ['Added to cart', 'Ajouté au panier'],
  'سجّل كتاجر لترى السعر وتطلب': ['Register as a trader to see prices and order', 'Inscrivez-vous pour voir les prix et commander'],
  'للقطعة': ['per piece', 'la pièce'],
  'السعر عند الطلب': ['Price on request', 'Prix sur demande'],
  '🔒 سجّل كتاجر لرؤية السعر': ['🔒 Register to see the price', '🔒 Inscrivez-vous pour voir le prix'],
  '🔒 السعر بعد اعتماد حسابك': ['🔒 Price shown after approval', '🔒 Prix visible après validation'],
  'أقل كمية {n} {u}': ['Minimum quantity is {n} {u}', 'Quantité minimale : {n} {u}'],
  'المجموع': ['Total', 'Total'],

  // ---- الوحدات والأقسام والخانات الافتراضية
  'سيرية': ['pack', 'lot'],
  'كرتونة': ['carton', 'carton'],
  'دزينة': ['dozen', 'douzaine'],
  'قطعة': ['pcs', 'pcs'],
  'طرد': ['parcel', 'colis'],
  'ألبسة': ['Clothing', 'Vêtements'],
  'زيوت وصابون': ['Oils & soap', 'Huiles et savons'],
  'المقاسات': ['Sizes', 'Tailles'],
  'الألوان': ['Colours', 'Couleurs'],
  'الخامة': ['Fabric', 'Matière'],
  'الفئة (رجالي / نسائي / أطفال)': ['For (men / women / kids)', 'Pour (homme / femme / enfant)'],
  'الحجم': ['Size', 'Contenance'],
  'نوع العبوة': ['Packaging', 'Conditionnement'],
  'بلد المنشأ': ['Origin', 'Origine'],

  // ---- السلة والطلبات
  'السلة فارغة.': ['Your cart is empty.', 'Votre panier est vide.'],
  'تصفّح المنتجات': ['Browse products', 'Voir les produits'],
  'أنت تاجر تصدير: سيصل طلبك كطلب عرض سعر. نراجعه ونرسل لك السعر النهائي مع أجرة الشحن قبل التنفيذ.': ['You are an export trader: your order arrives as a quote request. We review it and send you the final price including shipping before anything ships.', 'Vous êtes client export : votre commande est une demande de devis. Nous vous envoyons le prix final, transport compris, avant toute expédition.'],
  'نرسل لك المبلغ النهائي مع أجرة الشحن لتؤكده، ثم يخرج الطلب مع شركة الشحن.': ['We send you the final amount including shipping for your confirmation, then the order leaves with the shipping company.', 'Nous vous envoyons le montant final, transport compris, pour confirmation, puis la commande part avec le transporteur.'],
  'الدفع عند الاستلام فقط: شركة الشحن تسلّمك الطرد وتستلم منك المبلغ مباشرة. لا يوجد بيع بالآجل.': ['Cash on delivery only: the shipping company hands you the parcel and collects the amount from you directly. No credit sales.', 'Paiement à la livraison uniquement : le transporteur vous remet le colis et encaisse le montant directement. Aucune vente à crédit.'],
  'شروط البيع بالجملة: قبل خروج البضاعة من عند المنتج نرسل لك المبلغ النهائي، وتؤكده مرتين: في التطبيق ثم على واتساب. بعد تأكيدك لا يوجد تبديل ولا إرجاع أبدًا، إلا إذا وصلت مخالفة للمواصفات المتفق عليها أو معيوبة، وعندها يتحمل إيبلا شوب جملة كلفة الإرجاع.': ['Wholesale terms: before the goods leave the producer we send you the final amount, and you confirm it twice: in the app, then on WhatsApp. After you confirm there are no exchanges or returns, unless the goods arrive defective or not matching the agreed specifications; then Ebla Shop Wholesale pays the return cost.', 'Conditions de vente en gros : avant que la marchandise quitte le producteur, nous vous envoyons le montant final, que vous confirmez deux fois : dans l’application puis sur WhatsApp. Après confirmation, aucun échange ni retour, sauf marchandise défectueuse ou non conforme aux spécifications convenues ; le retour est alors à la charge d’Ebla Shop Gros.'],
  'قرأت شروط الدفع والإرجاع وأوافق عليها': ['I have read and accept the payment and returns terms', 'J’ai lu et j’accepte les conditions de paiement et de retour'],
  'الشروط كاملة': ['full terms', 'conditions complètes'],
  'ملاحظات (عنوان التسليم، موعد، تفاصيل…)': ['Notes (delivery address, timing, details…)', 'Remarques (adresse de livraison, délai, détails…)'],
  'أرسل طلب عرض السعر': ['Send quote request', 'Envoyer la demande de devis'],
  'أرسل الطلب': ['Send order', 'Envoyer la commande'],
  'وافق على الشروط أولًا': ['Please accept the terms first', 'Veuillez d’abord accepter les conditions'],
  'وصل طلب عرض السعر': ['Quote request received', 'Demande de devis reçue'],
  'وصل طلبك': ['Order received', 'Commande reçue'],
  'طلب عرض سعر رقم {n}': ['Quote request #{n}', 'Demande de devis n° {n}'],
  'طلب رقم {n}': ['Order #{n}', 'Commande n° {n}'],
  'تصدير': ['Export', 'Export'],
  'محلي': ['Domestic', 'Local'],
  '(قبل الشحن)': ['(before shipping)', '(hors transport)'],
  'السعر النهائي المعتمد': ['Final agreed amount', 'Montant final convenu'],
  'الدفع عند الاستلام لشركة الشحن.': ['Pay the shipping company on delivery.', 'Paiement au transporteur à la livraison.'],
  'أكّد التاجر في التطبيق': ['Confirmed in the app', 'Confirmé dans l’application'],
  'وصل تأكيده على واتساب': ['WhatsApp confirmation received', 'Confirmation WhatsApp reçue'],
  'بانتظار تأكيدك:': ['Awaiting your confirmation:', 'En attente de votre confirmation :'],
  'المبلغ النهائي {x} يُدفع لشركة الشحن عند الاستلام.': ['the final amount of {x} is paid to the shipping company on delivery.', 'le montant final de {x} est payé au transporteur à la livraison.'],
  'انتبه: بعد التأكيد لا يمكن تبديل الطلب ولا إرجاعه، إلا إذا وصل معيوبًا أو غير مطابق للمواصفات المتفق عليها، وعندها نتحمل نحن كلفة الإرجاع.': ['Important: once you confirm, the order cannot be exchanged or returned, unless it arrives defective or not matching the agreed specifications, in which case we pay the return cost.', 'Important : après confirmation, la commande ne peut être ni échangée ni retournée, sauf si elle arrive défectueuse ou non conforme aux spécifications convenues ; le retour est alors à nos frais.'],
  'بعد الضغط على «أوافق» يفتح واتساب برسالة تأكيد جاهزة، أرسلها لنا.': ['After you tap “I agree”, WhatsApp opens with a ready confirmation message. Please send it to us.', 'Après « J’accepte », WhatsApp s’ouvre avec un message de confirmation prêt. Envoyez-le-nous.'],
  'أوافق على المبلغ والشروط': ['I accept the amount and the terms', 'J’accepte le montant et les conditions'],
  'أوافق، أرسلوا الطلب': ['I agree, send the order', 'J’accepte, expédiez la commande'],
  'لا أريد الطلب': ['Cancel the order', 'Annuler la commande'],
  'ضع علامة الموافقة على الشروط أولًا': ['Tick the box to accept the terms first', 'Cochez d’abord la case d’acceptation'],
  'تم التأكيد. أرسل الآن التأكيد على واتساب': ['Confirmed. Now send the confirmation on WhatsApp', 'Confirmé. Envoyez maintenant la confirmation sur WhatsApp'],
  'أؤكد طلب الجملة رقم {n} بمبلغ {x}$ والدفع عند الاستلام، وأوافق على شروط البيع.': ['I confirm wholesale order #{n} for ${x}, cash on delivery, and I accept the terms of sale.', 'Je confirme la commande de gros n° {n} pour {x} $, paiement à la livraison, et j’accepte les conditions de vente.'],
  'أُلغي الطلب': ['Order cancelled', 'Commande annulée'],
  'لا توجد طلبات بعد.': ['No orders yet.', 'Aucune commande pour le moment.'],
  'ملاحظة التاجر:': ['Trader note:', 'Remarque du client :'],
  'من الإدارة:': ['From us:', 'De notre part :'],
  'جديد': ['New', 'Nouvelle'],
  'بانتظار تأكيد التاجر': ['Awaiting confirmation', 'En attente de confirmation'],
  'مؤكد': ['Confirmed', 'Confirmée'],
  'تم الشحن': ['Shipped', 'Expédiée'],
  'تم التسليم': ['Delivered', 'Livrée'],
  'ملغي': ['Cancelled', 'Annulée'],

  // ---- الحسابات
  'دخول التجار': ['Trader login', 'Connexion professionnels'],
  'رقم الهاتف مع رمز البلد': ['Phone number with country code', 'Téléphone avec indicatif'],
  'كلمة السر': ['Password', 'Mot de passe'],
  'ليس لديك حساب؟': ['No account?', 'Pas de compte ?'],
  'تسجيل تاجر جديد': ['New trader registration', 'Inscription professionnel'],
  'البيع بالجملة فقط، والدفع عند الاستلام عبر شركة الشحن (لا بيع بالآجل). بعد التسجيل تراجع الإدارة حسابك وتحدد نوعه (محلي أو تصدير)، ثم تظهر لك الأسعار.': ['Wholesale only, cash on delivery through the shipping company (no credit). After you register, the admin reviews your account and sets its type (domestic or export), then prices appear.', 'Vente en gros uniquement, paiement à la livraison via le transporteur (pas de crédit). Après inscription, nous vérifions votre compte et fixons son type (local ou export), puis les prix s’affichent.'],
  'الاسم الكامل': ['Full name', 'Nom complet'],
  'اسم المحل أو الشركة': ['Shop or company name', 'Nom du commerce ou de la société'],
  'نوع النشاط (محل ألبسة، موزّع، مستورد…)': ['Business type (clothing shop, distributor, importer…)', 'Activité (boutique, distributeur, importateur…)'],
  'البلد': ['Country', 'Pays'],
  'المدينة': ['City', 'Ville'],
  'رقم الهاتف (واتساب) مع رمز البلد': ['Phone (WhatsApp) with country code', 'Téléphone (WhatsApp) avec indicatif'],
  'البريد الإلكتروني (اختياري)': ['Email (optional)', 'E-mail (facultatif)'],
  'كلمة السر (6 أحرف على الأقل)': ['Password (at least 6 characters)', 'Mot de passe (6 caractères minimum)'],
  'أرسل طلب التسجيل': ['Send registration', 'Envoyer l’inscription'],
  'لديك حساب؟': ['Have an account?', 'Déjà inscrit ?'],
  'ادخل': ['Log in', 'Connectez-vous'],
  'وصل طلب تسجيلك': ['Registration received', 'Inscription reçue'],
  'قيد المراجعة': ['Under review', 'En vérification'],
  'معتمد': ['Approved', 'Validé'],
  'مرفوض': ['Rejected', 'Refusé'],
  'موقوف': ['Suspended', 'Suspendu'],
  'تاجر محلي (داخل سوريا)': ['Domestic trader (inside Syria)', 'Client local (en Syrie)'],
  'تاجر تصدير (خارج سوريا)': ['Export trader (outside Syria)', 'Client export (hors Syrie)'],

  // ---- الدول
  'سوريا': ['Syria', 'Syrie'], 'العراق': ['Iraq', 'Irak'], 'الأردن': ['Jordan', 'Jordanie'], 'لبنان': ['Lebanon', 'Liban'],
  'السعودية': ['Saudi Arabia', 'Arabie saoudite'], 'الإمارات': ['UAE', 'Émirats arabes unis'], 'الكويت': ['Kuwait', 'Koweït'],
  'قطر': ['Qatar', 'Qatar'], 'البحرين': ['Bahrain', 'Bahreïn'], 'عُمان': ['Oman', 'Oman'], 'مصر': ['Egypt', 'Égypte'],
  'ليبيا': ['Libya', 'Libye'], 'تونس': ['Tunisia', 'Tunisie'], 'الجزائر': ['Algeria', 'Algérie'], 'المغرب': ['Morocco', 'Maroc'],
  'السودان': ['Sudan', 'Soudan'], 'اليمن': ['Yemen', 'Yémen'], 'فلسطين': ['Palestine', 'Palestine'], 'تركيا': ['Turkey', 'Turquie'], 'أخرى': ['Other', 'Autre'],

  // ---- لوحة الإدارة
  'لوحة إدارة الجملة': ['Wholesale admin', 'Administration du gros'],
  'التجار': ['Traders', 'Clients'],
  '{n} بانتظار الموافقة': ['{n} awaiting approval', '{n} en attente'],
  'الطلبات': ['Orders', 'Commandes'],
  'الأقسام': ['Categories', 'Catégories'],
  'الإعدادات': ['Settings', 'Paramètres'],
  'تاجر بانتظار الموافقة': ['traders awaiting approval', 'clients en attente'],
  'تاجر معتمد': ['approved traders', 'clients validés'],
  'طلب مفتوح': ['open orders', 'commandes ouvertes'],
  'منتج معروض': ['products listed', 'produits en ligne'],
  'سجّل': ['joined', 'inscrit le'],
  'النشاط:': ['Business:', 'Activité :'],
  'نوع الحساب (يحدد السعر الذي يراه)': ['Account type (decides which price they see)', 'Type de compte (détermine le prix affiché)'],
  '— اختر —': ['— choose —', '— choisir —'],
  'ملاحظة داخلية': ['Internal note', 'Note interne'],
  'موافقة': ['Approve', 'Valider'],
  'رفض': ['Reject', 'Refuser'],
  'إيقاف': ['Suspend', 'Suspendre'],
  'لا يوجد تجار مسجلون بعد.': ['No traders registered yet.', 'Aucun client inscrit pour le moment.'],
  'الخطوات: اكتب المبلغ النهائي واختر «أُرسل المبلغ النهائي»، ثم يؤكد التاجر في التطبيق وعلى واتساب. لا يمكن الشحن قبل التأكيدين.': ['Steps: enter the final amount and choose “Awaiting confirmation”; the trader then confirms in the app and on WhatsApp. Shipping is blocked until both.', 'Étapes : saisissez le montant final et choisissez « En attente de confirmation » ; le client confirme ensuite dans l’application et sur WhatsApp. Expédition impossible avant les deux.'],
  'الحالة': ['Status', 'Statut'],
  'المبلغ النهائي $ الذي تحصّله شركة الشحن': ['Final amount $ collected by the shipping company', 'Montant final $ encaissé par le transporteur'],
  'وصل تأكيد التاجر على واتساب': ['Trader’s WhatsApp confirmation received', 'Confirmation WhatsApp du client reçue'],
  'رسالة للتاجر': ['Message to trader', 'Message au client'],
  '+ منتج جديد': ['+ New product', '+ Nouveau produit'],
  'مخفي': ['Hidden', 'Masqué'],
  'محلي:': ['Domestic:', 'Local :'],
  'تصدير:': ['Export:', 'Export :'],
  'المورد:': ['Supplier:', 'Fournisseur :'],
  'تعذّر قراءة الصورة': ['Could not read the image', 'Impossible de lire l’image'],
  '← المنتجات': ['← Products', '← Produits'],
  'منتج جديد': ['New product', 'Nouveau produit'],
  'تعديل منتج': ['Edit product', 'Modifier le produit'],
  'الاسم': ['Name', 'Nom'],
  'القسم': ['Category', 'Catégorie'],
  'رمز المنتج (اختياري)': ['Product code (optional)', 'Code produit (facultatif)'],
  'الماركة أو اسم المعمل (اختياري، يظهر للتجار تحت اسم المنتج)': ['Brand or factory name (optional, shown under the product name)', 'Marque ou atelier (facultatif, affiché sous le nom du produit)'],
  'عدد القطع في الوحدة': ['Pieces per unit', 'Pièces par unité'],
  'أقل كمية للطلب (بالوحدات)': ['Minimum order (units)', 'Quantité minimale (unités)'],
  'سعر الوحدة للتاجر المحلي $': ['Unit price, domestic $', 'Prix unitaire local $'],
  'سعر الوحدة لتاجر التصدير $': ['Unit price, export $', 'Prix unitaire export $'],
  'الوصف': ['Description', 'Description'],
  'الاسم والوصف بالإنجليزية والفرنسية (اختياري)': ['Name and description in English and French (optional)', 'Nom et description en anglais et en français (facultatif)'],
  'الصور': ['Photos', 'Photos'],
  'المنتِج / المورد (لا يظهر للتجار)': ['Producer / supplier (hidden from traders)', 'Producteur / fournisseur (non visible)'],
  'هاتف المورد (لا يظهر للتجار)': ['Supplier phone (hidden from traders)', 'Téléphone fournisseur (non visible)'],
  'معروض في المتجر': ['Listed in the store', 'Visible dans la boutique'],
  'جارٍ رفع الصورة…': ['Uploading photo…', 'Envoi de la photo…'],
  'كل قسم له خانات خاصة به. مثال: الألبسة (المقاسات، الألوان، الخامة)، والزيوت (الحجم، نوع العبوة، بلد المنشأ). اكتب الخانات مفصولة بفاصلة.': ['Each category has its own fields, e.g. clothing (sizes, colours, fabric) or oils (size, packaging, origin). Separate fields with commas.', 'Chaque catégorie a ses propres champs, ex. vêtements (tailles, couleurs, matière) ou huiles (contenance, conditionnement, origine). Séparez-les par des virgules.'],
  'اسم القسم': ['Category name', 'Nom de la catégorie'],
  'الخانات': ['Fields', 'Champs'],
  'ظاهر': ['Visible', 'Visible'],
  'قسم جديد': ['New category', 'Nouvelle catégorie'],
  'مثال: زيوت وصابون': ['e.g. Oils & soap', 'ex. Huiles et savons'],
  'الحجم، نوع العبوة، بلد المنشأ': ['Size, packaging, origin', 'Contenance, conditionnement, origine'],
  'أُضيف القسم': ['Category added', 'Catégorie ajoutée'],
  'اسم المتجر': ['Store name', 'Nom de la boutique'],
  'رقم واتساب الإدارة (يظهر للتجار للتواصل)': ['Admin WhatsApp number (shown to traders)', 'Numéro WhatsApp de l’administration (visible par les clients)'],
  'نبذة قصيرة': ['Short description', 'Courte présentation'],

  // ---- رسائل الخادم
  'محاولات كثيرة، حاول بعد ربع ساعة': ['Too many attempts, try again in 15 minutes', 'Trop de tentatives, réessayez dans 15 minutes'],
  'سجّل الدخول أولًا': ['Please log in first', 'Veuillez vous connecter'],
  'هذه الصفحة للإدارة فقط': ['This page is for the admin only', 'Page réservée à l’administration'],
  'رقم الهاتف غير صحيح. اكتبه مع رمز البلد، مثل +963 9xx xxx xxx': ['Invalid phone number. Include the country code, e.g. +963 9xx xxx xxx', 'Numéro invalide. Indiquez l’indicatif, ex. +213 5xx xx xx xx'],
  'كلمة السر من 6 إلى 64 حرفًا': ['Password must be 6 to 64 characters', 'Le mot de passe doit comporter de 6 à 64 caractères'],
  'الاسم واسم المحل أو الشركة والبلد مطلوبة': ['Name, shop or company name and country are required', 'Nom, commerce ou société et pays sont obligatoires'],
  'هذا الرقم مسجّل من قبل، سجّل الدخول': ['This number is already registered, please log in', 'Ce numéro est déjà inscrit, connectez-vous'],
  'الرقم أو كلمة السر غير صحيحة': ['Wrong number or password', 'Numéro ou mot de passe incorrect'],
  'المنتج غير موجود': ['Product not found', 'Produit introuvable'],
  'حساب الإدارة لا يطلب': ['The admin account cannot place orders', 'Le compte administrateur ne peut pas commander'],
  'حسابك لم يُعتمد بعد. ستصلك موافقة الإدارة قريبًا': ['Your account is not approved yet. You will hear from us soon', 'Votre compte n’est pas encore validé. Vous aurez bientôt de nos nouvelles'],
  'السلة فارغة': ['Your cart is empty', 'Votre panier est vide'],
  'منتج في السلة لم يعد متوفرًا، احذفه وأعد المحاولة': ['A product in your cart is no longer available; remove it and try again', 'Un produit du panier n’est plus disponible ; retirez-le et réessayez'],
  'يجب الموافقة على شروط الإرجاع قبل إرسال الطلب': ['You must accept the returns terms before sending the order', 'Vous devez accepter les conditions de retour avant d’envoyer la commande'],
  'يجب الموافقة على شروط الإرجاع': ['You must accept the returns terms', 'Vous devez accepter les conditions de retour'],
  'غير موجود': ['Not found', 'Introuvable'],
  'الطلب غير موجود': ['Order not found', 'Commande introuvable'],
  'لا يوجد مبلغ نهائي بانتظار موافقتك على هذا الطلب': ['There is no final amount awaiting your confirmation on this order', 'Aucun montant final n’attend votre confirmation pour cette commande'],
  'التاجر غير موجود': ['Trader not found', 'Client introuvable'],
  'حالة غير معروفة': ['Unknown status', 'Statut inconnu'],
  'نوع الحساب: محلي أو تصدير': ['Account type must be domestic or export', 'Type de compte : local ou export'],
  'اختر نوع الحساب (محلي أو تصدير) قبل الموافقة': ['Choose the account type (domestic or export) before approving', 'Choisissez le type de compte (local ou export) avant de valider'],
  'صيغة الصورة غير مدعومة (PNG أو JPG أو WEBP)': ['Unsupported image format (PNG, JPG or WEBP)', 'Format d’image non pris en charge (PNG, JPG ou WEBP)'],
  'الصورة أكبر من 4 ميغابايت': ['Image is larger than 4 MB', 'Image supérieure à 4 Mo'],
  'اسم المنتج مطلوب': ['Product name is required', 'Le nom du produit est obligatoire'],
  'اسم القسم مطلوب': ['Category name is required', 'Le nom de la catégorie est obligatoire'],
  'لا يُؤكَّد الطلب ولا يُشحن قبل موافقة التاجر على المبلغ النهائي في التطبيق': ['The order cannot be confirmed or shipped before the trader accepts the final amount in the app', 'La commande ne peut être confirmée ni expédiée avant l’acceptation du montant final par le client dans l’application'],
  'لا يُشحن الطلب قبل وصول تأكيد التاجر على واتساب': ['The order cannot ship before the trader’s WhatsApp confirmation', 'La commande ne peut être expédiée avant la confirmation WhatsApp du client'],
  'اكتب المبلغ النهائي قبل إرسال العرض للتاجر': ['Enter the final amount before sending it to the trader', 'Saisissez le montant final avant de l’envoyer au client'],
  'التاجر وافق على هذا المبلغ، لا يمكن تغييره': ['The trader accepted this amount; it cannot be changed', 'Le client a accepté ce montant ; il ne peut plus être modifié'],
  'الملف كبير جدًا': ['File too large', 'Fichier trop volumineux']
};

/* رسائل فيها أسماء وأرقام: [نمط، إنجليزي، فرنسي]، و$1 $2… تُترجم أيضًا إن كانت كلمات معروفة (مثل الوحدات) */
window.I18N_PATTERNS = [
  [/^أقل كمية من «(.+)» هي (\d+) (.+)$/, 'Minimum quantity of “$1” is $2 $3', 'Quantité minimale de « $1 » : $2 $3'],
  [/^«(.+)» بلا سعر حاليًا، تواصل مع الإدارة$/, '“$1” has no price right now, please contact us', '« $1 » n’a pas de prix pour le moment, contactez-nous']
];

/* صفحة الشروط كاملة بالإنجليزية والفرنسية (العربية في app.js) */
window.TERMS_HTML = {
  en: wa => `<h1>How we work: ordering, payment and returns</h1>
    <p>Ebla Shop Wholesale sells wholesale only, to traders and shop owners inside and outside Syria. These terms apply to every order, so please read them before you order.</p>
    <h2>1. Ordering steps</h2>
    <ol><li>Choose products and quantities and send the order from your cart.</li>
      <li>We review the order and send you the <b>final amount</b>, including shipping.</li>
      <li><b>You confirm the order twice:</b> first with the “I agree” button in “My orders”, then with a confirmation message on WhatsApp.</li>
      <li>Only after both confirmations do the goods leave the producer for the shipping company.</li></ol>
    <h2>2. Payment: one method only</h2>
    <div class="note"><b>Cash on delivery through the shipping company.</b> There are never any credit sales.</div>
    <ul><li>The producer hands the parcel to the shipping company.</li>
      <li>The shipping company delivers it to you in your country, inside or outside Syria.</li>
      <li>You pay the final amount to the shipping company when you receive the parcel, and it transfers the money to us.</li>
      <li>There is no payment inside the website or the app.</li></ul>
    <h2>3. Exchanges and returns</h2>
    <div class="note bad"><b>Once you confirm an order, it cannot be exchanged or returned.</b></div>
    <p>The only exception: the goods arrive <b>defective</b> or <b>not matching the agreed specifications</b> (item, size, colour, fabric, quantity). Only in that case is the order returned, and <b>Ebla Shop Wholesale pays the full return cost</b>.</p>
    <p>So please check the product, quantity and amount carefully before you confirm. If you have any question, ask us before confirming.</p>
    <h2>4. If goods arrive defective or not as specified</h2>
    <p>Contact us as soon as you receive them${wa ? ` on <a href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}, and send clear photos of the parcel, the goods and the order number.</p>
    <h2>5. Prices</h2>
    <p>Prices are in US dollars and appear once the admin approves your account. The price for traders inside Syria differs from the export price, and the admin sets your account type.</p>`,
  fr: wa => `<h1>Notre fonctionnement : commande, paiement et retours</h1>
    <p>Ebla Shop Gros vend uniquement en gros, aux commerçants en Syrie et à l’étranger. Ces conditions s’appliquent à chaque commande : lisez-les avant de commander.</p>
    <h2>1. Étapes de la commande</h2>
    <ol><li>Vous choisissez les produits et les quantités, puis envoyez la commande depuis le panier.</li>
      <li>Nous vérifions la commande et vous envoyons le <b>montant final</b>, transport compris.</li>
      <li><b>Vous confirmez la commande deux fois :</b> d’abord avec le bouton « J’accepte » dans « Mes commandes », puis par un message de confirmation sur WhatsApp.</li>
      <li>La marchandise ne quitte le producteur pour le transporteur qu’après ces deux confirmations.</li></ol>
    <h2>2. Paiement : un seul mode</h2>
    <div class="note"><b>Paiement à la livraison via la société de transport.</b> Aucune vente à crédit, jamais.</div>
    <ul><li>Le producteur remet le colis au transporteur.</li>
      <li>Le transporteur vous le livre dans votre pays, en Syrie ou à l’étranger.</li>
      <li>Vous payez le montant final au transporteur à la réception du colis, et il nous reverse la somme.</li>
      <li>Aucun paiement sur le site ou dans l’application.</li></ul>
    <h2>3. Échanges et retours</h2>
    <div class="note bad"><b>Une fois la commande confirmée, elle ne peut être ni échangée ni retournée.</b></div>
    <p>Seule exception : la marchandise arrive <b>défectueuse</b> ou <b>non conforme aux spécifications convenues</b> (article, taille, couleur, matière, quantité). Dans ce cas uniquement, la commande est retournée et <b>Ebla Shop Gros prend en charge la totalité des frais de retour</b>.</p>
    <p>Vérifiez donc soigneusement le produit, la quantité et le montant avant de confirmer. Pour toute question, contactez-nous avant de confirmer.</p>
    <h2>4. Marchandise défectueuse ou non conforme</h2>
    <p>Contactez-nous dès réception${wa ? ` sur <a href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}, avec des photos nettes du colis, de la marchandise et le numéro de commande.</p>
    <h2>5. Prix</h2>
    <p>Les prix sont en dollars américains et s’affichent après validation de votre compte. Le prix pour les clients en Syrie diffère du prix export ; l’administration fixe le type de votre compte.</p>`
};
