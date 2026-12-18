/* ===== ship14 · التوصيل لكل سوريا مع شركة شحن، وبلا عربون (12 كانون الأول 2026) =====
   القواعد نفسها في الملفات الأصلية (common2_tail.js: المحافظات والمراحل، app2b.js: إتمام الطلب وصفحة الطلب،
   app2c.js: الشحنات وذمة شركة الشحن). هنا فقط: نسخ رقم الشحنة، والترجمة الإنكليزية للنصوص الجديدة. */
document.addEventListener('click', function(e){
  const t = e.target.closest ? e.target.closest('[data-s14]') : null; if (!t) return;
  if (t.dataset.s14 === 'copytrk'){
    const v = t.dataset.v || '', done = function(){ toast(L('نُسخ رقم الشحنة', 'Shipment number copied')); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, function(){ toast(v); });
    else { try { const ta = document.createElement('textarea'); ta.value = v; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch (er) { toast(v); } }
  }
});
Object.assign(EN, {
  'دمشق':'Damascus', 'ريف دمشق':'Rif Dimashq', 'حلب':'Aleppo', 'إدلب':'Idlib', 'حمص':'Homs', 'حماة':'Hama', 'اللاذقية':'Latakia', 'طرطوس':'Tartus',
  'درعا':'Daraa', 'السويداء':'As-Suwayda', 'القنيطرة':'Quneitra', 'دير الزور':'Deir ez-Zor', 'الرقة':'Raqqa', 'الحسكة':'Hasakah',
  'إلى أين نوصل طلبك؟':'Where should we deliver?',
  'نوصل إلى كل سوريا مع أريافها عبر شركة شحن. اختر محافظتك:':'We deliver to all of Syria, including the countryside, with a shipping company. Choose your governorate:',
  'المحافظة':'Governorate', 'اختر محافظتك':'Choose your governorate',
  'العنوان بالتفصيل (المدينة أو البلدة، الحي، أقرب معلم)':'Full address (city or town, neighbourhood, nearest landmark)',
  'مثلًا: سرمدا، شارع السوق، بجانب جامع الرحمن، بناء الفيصل، الطابق الثاني':'e.g. Sarmada, Market Street, next to Al-Rahman Mosque, Al-Faisal building, 2nd floor',
  'اكتب العنوان مع اسم المدينة أو البلدة وأقرب معلم':'Write the address with the city or town name and the nearest landmark',
  'خلال 2 إلى 4 أيام، والمنطقة الشرقية من 4 إلى 6 أيام':'Within 2 to 4 days; 4 to 6 days for the eastern region',
  'خلال 4 إلى 6 أيام':'within 4 to 6 days', 'يصلك خلال 4 إلى 6 أيام':'Arrives in 4 to 6 days',
  'نفحص طلبك ونغلّفه ثم نسلّمه لشركة الشحن. يظهر رقم الشحنة في صفحة طلبك لتتبّعه.':'We inspect and pack your order, then hand it to the shipping company. The shipment number appears on your order page so you can track it.',
  'الدفع عند الاستلام':'Pay on delivery', 'الدفع عند الاستلام في كل سوريا':'Pay on delivery anywhere in Syria',
  'تدفع عند استلام طلبك من شركة الشحن، في كل سوريا':'You pay when you receive your order from the shipping company, anywhere in Syria',
  'طلبك يزيد على':'Your order is over',
  '، لذلك نؤكده معك على واتساب قبل التجهيز. لا يوجد أي دفع مسبق: تدفع المبلغ كاملًا عند الاستلام.':', so we confirm it with you on WhatsApp before preparing. No prepayment: you pay the full amount on delivery.',
  '، لذلك نؤكده معك على واتساب قبل التجهيز. لا يوجد أي دفع مسبق.':', so we confirm it with you on WhatsApp before preparing. No prepayment.',
  '، فلا نبدأ تجهيزه قبل أن تؤكده على واتساب. لا يوجد أي دفع مسبق: تدفع عند الاستلام.':', so we do not start preparing it until you confirm on WhatsApp. No prepayment: you pay on delivery.',
  'وافق على شرط التحويل للمتابعة':'Accept the transfer condition to continue',
  'اختياري: يفتح واتساب والرسالة جاهزة، فنتأكد أن الرقم رقمك ونبدأ التجهيز أسرع.':'Optional: WhatsApp opens with the message ready, so we know the number is yours and start preparing sooner.',
  'رقم الشحنة':'Shipment number', 'شركة الشحن':'Shipping company', 'تتبّع شحنتك':'Track your shipment', 'انسخ الرقم':'Copy number', 'آخر حالة:':'Latest status:',
  'يظهر هنا بعد أن نسلّم طلبك لشركة الشحن، وتتبّعه من هذه الصفحة.':'It appears here once we hand your order to the shipping company, and you can track it from this page.',
  'تأكيد الطلب على واتساب':'Confirm the order on WhatsApp', 'أكّدت طلبك معنا':'You confirmed your order', 'أكّد طلبك على واتساب':'Confirm your order on WhatsApp',
  'سلّمناه لشركة الشحن':'Handed to the shipping company', 'في الطريق إلى عنوانك':'On its way to your address',
  'وصل طلبك':'Your order has arrived', 'استلمته من شركة الشحن':'You received it from the shipping company',
  'بانتظار تأكيدك على واتساب':'Waiting for your WhatsApp confirmation', 'أكّد طلبك على واتساب لنبدأ التجهيز':'Confirm your order on WhatsApp so we can start preparing',
  'الدفعة المسبقة':'Prepayment', 'التوصيل إلى:':'Deliver to:',
  'نوصل إلى كل سوريا مع أريافها عبر شركة شحن، خلال 2 إلى 4 أيام (المنطقة الشرقية من 4 إلى 6 أيام)، والدفع عند الاستلام.':'We deliver to all of Syria, including the countryside, with a shipping company, in 2 to 4 days (4 to 6 days for the eastern region). You pay on delivery.',
  'نسلّمها لشركة الشحن':'We hand it to the shipping company', 'ورقم الشحنة يظهر في صفحة طلبك لتتبّعه':'and the shipment number appears on your order page for tracking',
  'تصلك خلال 2 إلى 4 أيام':'Arrives in 2 to 4 days', 'المنطقة الشرقية من 4 إلى 6 أيام، وتدفع عند الاستلام':'4 to 6 days for the eastern region, and you pay on delivery',
  'الدفع عند الاستلام في كل سوريا، بلا عربون ولا دفع مسبق. ويمكنك إن أحببت التحويل إلى حساب «إيبلا شوب» عبر شام كاش. الطلبات التي تزيد على':'Pay on delivery anywhere in Syria, with no deposit and no prepayment. If you prefer, you can transfer to the «Ebla Shop» account via Sham Cash. Orders over',
  'نؤكدها معك على واتساب قبل التجهيز.':'are confirmed with you on WhatsApp before preparing.',
  'استلام القطعة منك':'Collecting the item from you', 'نرتّبه معك على واتساب عبر شركة الشحن':'We arrange it with you on WhatsApp through the shipping company',
  'تُحسب بعد اختيار المحافظة':'Calculated after you choose a governorate', 'نؤكدها معك عند تأكيد الطلب':'Confirmed with you when you confirm the order', 'نؤكدها معك':'To be confirmed with you',
  'أجرة الشحن حسب محافظتك، وتظهر عند إتمام الطلب':'The shipping fee depends on your governorate and shows at checkout',
  '، ونؤكد الأجرة معك عند تأكيد الطلب':', and we confirm the fee with you when you confirm the order',
  /* لوحة الإدارة */
  'الشحنات':'Shipments', 'ما سلّمناه لشركة الشحن':'Handed to the shipping company', 'عند شركة الشحن':'With the shipping company', 'بلا رقم شحنة':'No shipment number',
  'وصلت للزبون':'Delivered to customer', 'لم تُسلَّم':'Not delivered', 'تحصّله شركة الشحن':'Collected by the shipping company', 'في ذمة شركة الشحن':'Owed by the shipping company',
  'سلّمناه لشركة الشحن':'Handed to the shipping company', 'سجّل وصول الشحنة':'Record shipment arrival', 'بانتظار تأكيد الزبون على واتساب':'Waiting for the customer to confirm on WhatsApp',
  'أكّد الزبون، ابدأ التجهيز':'Customer confirmed, start preparing', 'اطلب التأكيد على واتساب':'Ask for confirmation on WhatsApp', 'تتبع الشحنة':'Shipment tracking'
});
