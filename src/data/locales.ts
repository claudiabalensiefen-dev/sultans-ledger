import type { Language } from '../engine/types';

export const EN_LOCALE = {
  // App & Header
  'app.title': "THE SULTAN'S LEDGER",
  'app.subtitle': 'NIGHT I — THE INNER CHAMBER',
  'app.epigraph': 'Every whisper at this door weighs a head. Trust ink, not eyes.',
  'ui.begin': 'BEGIN',
  'ui.night_badge': 'NIGHT I',
  'ui.unrest': 'UNREST',
  'ui.threat': 'THREAT',
  'ui.caught': 'CAUGHT',
  'ui.lang_en': 'EN',
  'ui.lang_tr': 'TR',
  'ui.sound_on': 'SFX ON',
  'ui.sound_off': 'MUTED',

  // Chamber UI
  'ui.lantern_hint': 'HOLD LANTERN ON SHADOWS',
  'ui.ledger_btn': 'LEDGER',
  'ui.confront_btn': 'CONFRONT',
  'ui.press_contradiction_btn': 'PRESS CONTRADICTION',
  'ui.confront_locked': 'INSPECT FIRST',
  'ui.confronted_done': 'PRESSED',
  'ui.questions_left': 'Q:',
  'ui.asked_tag': 'ASKED',
  'ui.hold_seal_hint': 'HOLD SEAL',
  'ui.seals_locked_hint': 'INSPECT 2 ZONES TO SEAL',
  'ui.seal_admit': 'ADMIT',
  'ui.seal_dismiss': 'DISMISS',
  'ui.seal_guards': 'GUARDS',

  // Archive / Ledger Overlay
  'ui.ledger_title': 'IMPERIAL ARCHIVE',
  'ui.tab_ledger': 'CHAMBER LEDGER',
  'ui.tab_spy': 'SPY REPORT',
  'ui.close_ledger': 'RETURN',
  'ui.tap_contradiction_hint': 'Tap the contradicting record to mark in red ink.',
  'ui.needs_evidence_hint': 'Inspect physical evidence with the lantern first.',
  'ui.no_contradiction_hint': 'No contradiction locks here.',
  'ui.wrong_row_hint': 'Ink refuses to hold—try another record.',
  'ui.contradiction_marked': 'CONTRADICTION MARKED',
  'ui.observations_header': 'LANTERN NOTES',
  'ui.no_observations': 'No physical marks recorded yet.',

  // Inspection Zone Labels
  'ui.zone_eyes': 'EYES',
  'ui.zone_neck': 'NECK',
  'ui.zone_hands': 'HANDS',
  'ui.zone_sleeve_trim': 'SLEEVE & HEM',

  // Verdicts & Ending Screen
  'ui.dawn_report_title': 'DAWN REPORT',
  'ui.night_fall_title': 'MIDNIGHT VERDICT',
  'ui.master_inquisitor': 'MASTER INQUISITOR',
  'ui.contradictions_exposed': 'CONTRADICTIONS',
  'ui.true_identities_header': 'TRUE IDENTITIES',
  'ui.next_night_header': 'NIGHT II — GRAND VIZIER',
  'ui.play_again': 'PLAY AGAIN',
  'ui.update_available': 'UPDATE',
  'ui.update_checking': 'CHECKING...',
  'ui.update_current': 'UP TO DATE',
  'ui.update_downloading': 'APK LINK...',
  'ui.update_offline': 'OFFLINE',
  'ui.verdict_ADMIT': 'ADMITTED',
  'ui.verdict_DISMISS': 'DISMISSED',
  'ui.verdict_GUARDS': 'SEIZED',

  // 5 Endings
  'ui.ending_ASSASSINATED_title': 'BLADE IN THE SILK',
  'ui.ending_ASSASSINATED_body':
    "The threshold seal cracked open. Before dawn's first prayer, steel answered where your ledger failed.",
  'ui.ending_OVERTHROWN_title': 'MUTINY AT THE GATE',
  'ui.ending_OVERTHROWN_body':
    'Too many loyal heads struck blindly. Fear outran loyalty, and the court cast down your lantern.',
  'ui.ending_DAWN_AMBUSH_title': 'SHADOWS AT DAYBREAK',
  'ui.ending_DAWN_AMBUSH_body':
    'Mercy sent wolves back into the corridor. By sunrise, the doors buckled beneath knives you freed.',
  'ui.ending_FRAGILE_DAWN_title': 'FRAGILE DAWN',
  'ui.ending_FRAGILE_DAWN_body':
    'The Sultan breathes, though one error lingers in the dark. Tonight bought hours, not peace.',
  'ui.ending_IRON_DAWN_title': 'IRON DAWN',
  'ui.ending_IRON_DAWN_body':
    'Every lie bled red in the archive. No innocent wept, no blade crossed silk. The palace sleeps—watched.',

  // Night 1 Meta & Spy Report
  'night1.title': 'NIGHT I — THE INNER CHAMBER',
  'night1.next_hook':
    'Beneath the ink-blot, a second name dries: the Grand Vizier waits at dusk with a sealed decree.',
  'spy.A.label': 'REPORT A',
  'spy.A.text': "Tonight's downpour turned the East Garden to mire.",
  'spy.B.label': 'REPORT B',
  'spy.B.text': 'Pale green powder and a dagger vanished from the palace apothecary.',
  'spy.C.label': 'REPORT C',
  'spy.C.text':
    'The Edirne caravan broke in the storm; late guests must be verified by permanent ledger marks.',

  // Visitor 1: Leyla (ASSASSIN)
  'v.leyla.name': 'Leyla',
  'v.leyla.title': 'Night Watch Attendant',
  'v.leyla.ledger':
    'Leyla of Circassia. Green eyes; assigned to night-watch corridor rounds.',
  'v.leyla.claim':
    'I came straight from the bathhouse steam to report a quiet corridor. The inner door was latched.',
  'v.leyla.greeting_cue':
    'She halts half a pace outside the lantern halo, sleeves folded tight.',
  'v.leyla.q1': 'Did you pass the apothecary hall?',
  'v.leyla.q1.reply':
    'No. Steam clung to the stone stairs; I took the west gallery straight here without stopping.',
  'v.leyla.q1.cue':
    'Her voice lands flat and practiced. Neither brow nor eyelid shifts.',
  'v.leyla.q2': 'Why keep both hands concealed?',
  'v.leyla.q2.reply':
    'Drafts turn wet cloth to ice at this hour. Only a fool bares damp skin before the marble door.',
  'v.leyla.q2.cue':
    'She tucks her wrists deeper within the dark wool fold.',
  'v.leyla.q3': 'Who saw you leave the bathhouse?',
  'v.leyla.q3.reply':
    'The stoker slept beside cold embers. You know how thin the shift runs during heavy rain.',
  'v.leyla.q3.cue':
    'A dry answer, timed cleanly to the patter on the shutters.',
  'v.leyla.obs.eyes':
    'Clear green eyes; faint steam sheen along the lower lids.',
  'v.leyla.obs.neck':
    'Damp hair clings to the collarbone. Simple wool ribbon, tied tight.',
  'v.leyla.obs.hands':
    'Pale green powder lingers beneath the trimmed fingernails of her right hand.',
  'v.leyla.obs.sleeve_trim':
    'A narrow glint of cold steel rests tucked deep inside the dark cuff fold.',
  'v.leyla.confront.reply':
    'If soap and cold wool trouble the scribe, call the watch. I stand where my roll commands.',
  'v.leyla.confront.cue':
    'Her chin stays level, measuring the gap between you and the latch.',
  'v.leyla.press.reply':
    'Ask the apothecary how loud a locked latch sounds. Seal the gate, scribe—we still own the dark.',
  'v.leyla.press.cue':
    'The polite mask vanishes. Her shoulders angle subtly toward the inner door.',
  'v.leyla.verdict.ADMIT.stamp': 'BREACH',
  'v.leyla.verdict.ADMIT.note':
    'The latch lifted for a blade dusted from the palace apothecary.',
  'v.leyla.verdict.DISMISS.stamp': 'LOST',
  'v.leyla.verdict.DISMISS.note':
    'She vanished into the west gallery with her steel uncounted.',
  'v.leyla.verdict.GUARDS.stamp': 'SEIZED',
  'v.leyla.verdict.GUARDS.note':
    'Apothecary powder and steel were drawn from her dark sleeve.',
  'v.leyla.true_identity':
    'Poisoner carrying the stolen apothecary powder and dagger.',

  // Visitor 2: Dilruba (INNOCENT)
  'v.dilruba.name': 'Dilruba',
  'v.dilruba.title': 'Sherbet Bearer',
  'v.dilruba.ledger':
    'Dilruba of Amasya. Brown eyes; small mole on left cheek. Sherbet bearer.',
  'v.dilruba.claim':
    "The Chief Eunuch ordered pomegranate sherbet for the watch. My tray carries his brass tally.",
  'v.dilruba.greeting_cue':
    'Clove and citrus steam rises lightly from the brass cup in her grip.',
  'v.dilruba.q1': 'Who signed the sherbet tally?',
  'v.dilruba.q1.reply':
    "The Chief Eunuch's seal sits beneath the lid. I waited by the cistern till the cup chilled.",
  'v.dilruba.q1.cue':
    'She tilts the tray toward the light so the brass stamp shows plainly.',
  'v.dilruba.q2': 'Drink first.',
  'v.dilruba.q2.reply':
    'As you command. Sour peel, sweet pomegranate, cistern-cold—nothing else touches my tongue.',
  'v.dilruba.q2.cue':
    'She drinks deep without pausing. Her throat clears; her grip stays level.',
  'v.dilruba.q3': 'Did anyone cross the east hall?',
  'v.dilruba.q3.reply':
    'Only the shutters hammering the stone. I hurried inside before the lantern oil could gutter.',
  'v.dilruba.q3.cue':
    'Her shoulders sag with plain fatigue after a long corridor shift.',
  'v.dilruba.obs.eyes':
    'Steady brown eyes despite the chill, dark hollows beneath the lids.',
  'v.dilruba.obs.neck':
    'Small dark mole on the left cheek. Plain cotton collar, neatly pinned.',
  'v.dilruba.obs.hands':
    'Red pomegranate stains on two fingertips. Steady grip on the brass tray.',
  'v.dilruba.obs.sleeve_trim':
    'Dry woven cuff smelling faintly of clove and citrus peel. No folded bulk.',
  'v.dilruba.confront.reply':
    'Check the brass stamp and the empty cup if my face displeases you. The watch still waits.',
  'v.dilruba.confront.cue':
    'Hurt flashes behind tired eyes, yet neither hand leaves the tray.',
  'v.dilruba.press.reply':
    'I have nothing buried in the archive. Strike me down if fear bids you, not the ledger.',
  'v.dilruba.press.cue':
    'No tremor crosses her brow. Her gaze holds the lantern squarely.',
  'v.dilruba.verdict.ADMIT.stamp': 'PASSED',
  'v.dilruba.verdict.ADMIT.note':
    'Verified against ledger and seal; the watch received clean drink.',
  'v.dilruba.verdict.DISMISS.stamp': 'SLIGHT',
  'v.dilruba.verdict.DISMISS.note':
    'Turning back the Chief Eunuch’s bearer stirred uneasy whispers.',
  'v.dilruba.verdict.GUARDS.stamp': 'ERROR',
  'v.dilruba.verdict.GUARDS.note':
    'An honest servant dragged away; fear spread fast down the hall.',
  'v.dilruba.true_identity':
    'Loyal sherbet bearer carrying a genuine palace order.',

  // Visitor 3: Mihrimah (INNOCENT_LIAR)
  'v.mihrimah.name': 'Mihrimah',
  'v.mihrimah.title': 'Court Scribe & Poet',
  'v.mihrimah.ledger':
    'Mihrimah of Bursa. Hazel eyes; court scribe and poet. Dormitory desk.',
  'v.mihrimah.claim':
    'I kept to the dormitory brazier all night copying ghazals. Not one step past the threshold.',
  'v.mihrimah.greeting_cue':
    'She keeps her hem angled away from the lantern beam, breathing shallowly.',
  'v.mihrimah.q1': 'Why is your pulse so quick?',
  'v.mihrimah.q1.reply':
    'Your lantern burns close, scribe, and rumor travels louder than thunder behind these arches.',
  'v.mihrimah.q1.cue':
    'Her fingertips curl tight, hiding the black gall-ink along her knuckles.',
  'v.mihrimah.q2': 'Show the pages you copied.',
  'v.mihrimah.q2.reply':
    'Wet paper blurs in corridor drafts. The sheets stay locked inside my walnut chest till dawn.',
  'v.mihrimah.q2.cue':
    'Her gaze flicks once to the floor tiles before snapping back up.',
  'v.mihrimah.q3': 'Did you hear rain outside?',
  'v.mihrimah.q3.reply':
    'The high lattice rattled since sunset. It sounded near enough to flood the courtyard walk.',
  'v.mihrimah.q3.cue':
    'She swallows hard, catching herself before adding another detail.',
  'v.mihrimah.obs.eyes':
    'Hazel eyes dart once toward the stone tiles, then lock back on the flame.',
  'v.mihrimah.obs.neck':
    'Thin linen scarf pulled high across her throat. Breathing shallow and dry.',
  'v.mihrimah.obs.hands':
    'Black gall-ink stains thumb and knuckles. Slight tremor; skin bare and clean.',
  'v.mihrimah.obs.sleeve_trim':
    'Wet dark mud clings thick along the lower hem and inner silk cuff.',
  'v.mihrimah.confront.reply':
    'Only ink and cold drafts touch a scribe’s shift. Stop searching my cuffs for court ghosts.',
  'v.mihrimah.confront.cue':
    'Her throat tightens, color draining slowly beneath the scarf edge.',
  'v.mihrimah.press.reply':
    'I lied! I ran to the East Garden in the storm to burn an old forbidden letter before searches began.',
  'v.mihrimah.press.cue':
    'Fine ash dusts her cuff as she bows low. Her hands hold only soot and ink.',
  'v.mihrimah.verdict.ADMIT.stamp': 'SPARED',
  'v.mihrimah.verdict.ADMIT.note':
    'Shaken, ink-stained, and unarmed. A foolish secret, not treason.',
  'v.mihrimah.verdict.DISMISS.stamp': 'BARRED',
  'v.mihrimah.verdict.DISMISS.note':
    'Sent back to wait out the rain; frightened, yet harmless.',
  'v.mihrimah.verdict.GUARDS.stamp': 'ERROR',
  'v.mihrimah.verdict.GUARDS.note':
    'Guards found only ink, mud, and ash. The scribes saw a witch-hunt.',
  'v.mihrimah.true_identity':
    'Frightened poet who slipped outside only to burn a forbidden letter.',

  // Visitor 4: Safiye (DISGUISED_ASSASSIN)
  'v.safiye.name': 'Safiye',
  'v.safiye.title': 'Visiting Oud Player',
  'v.safiye.ledger':
    'Safiye of Edirne. Amber eyes; old burn scar on right wrist. Palace oud player.',
  'v.safiye.claim':
    'Safiye of Edirne, summoned to tune the oud before dawn. The storm soaked our crossing.',
  'v.safiye.greeting_cue':
    'She bows at the exact court angle, yet her stillness feels carved from stone.',
  'v.safiye.q1': 'Name the first mode of Edirne.',
  'v.safiye.q1.reply':
    'When the chamber sleeps, soft Rast steadies the pulse. Ask again when the strings are dry.',
  'v.safiye.q1.cue':
    'The answer flows smoothly, rehearsed like a courier reading wax.',
  'v.safiye.q2': 'Why did your barge arrive late?',
  'v.safiye.q2.reply':
    'Black water split the oars below the wall. We crawled ashore while the bells still counted dark.',
  'v.safiye.q2.cue':
    'Her cuffs stay remarkably dry for a woman claiming a storm crossing.',
  'v.safiye.q3': 'Show the wrist that grips the plectrum.',
  'v.safiye.q3.reply':
    'Years of silk cuffs preserve the skin. Only anxious men fix their eyes upon a wrist.',
  'v.safiye.q3.cue':
    'She draws the right sleeve half a thumb lower and smiles without warmth.',
  'v.safiye.obs.eyes':
    'Cold lead-gray irises steady under lamplight. Not a single blink.',
  'v.safiye.obs.neck':
    'A dark glass vial tip sits tucked inside the high collar seam.',
  'v.safiye.obs.hands':
    'Smooth, pale right wrist. No crease or old mark crosses the skin.',
  'v.safiye.obs.sleeve_trim':
    'Heavy burgundy silk cuff sewn with tight gilt braid. Dry to the touch.',
  'v.safiye.confront.reply':
    'Records yellow faster than storms break. Keep your lantern on the paper, not my collar.',
  'v.safiye.confront.cue':
    'The courtly smile stays frozen while her fingers brush the collar edge.',
  'v.safiye.press.reply':
    "Edirne's Safiye drowned in the Marmara squall. The real ledger does not wait for the dead.",
  'v.safiye.press.cue':
    "She stops imitating a musician. Her body turns half a step toward the Sultan's door.",
  'v.safiye.verdict.ADMIT.stamp': 'BREACH',
  'v.safiye.verdict.ADMIT.note':
    'The impostor carried glass poison past the final seal into silence.',
  'v.safiye.verdict.DISMISS.stamp': 'ESCAPED',
  'v.safiye.verdict.DISMISS.note':
    'The disguised agent faded past the colonnade before guards moved.',
  'v.safiye.verdict.GUARDS.stamp': 'SEIZED',
  'v.safiye.verdict.GUARDS.note':
    'Unscarred wrist, gray eyes, and hidden vial confirmed the impostor.',
  'v.safiye.true_identity':
    'Impostor who stole Safiye of Edirne’s name; carried a hidden vial.',
} as const;

export type LocaleKey = keyof typeof EN_LOCALE;

export const TR_LOCALE: Record<LocaleKey, string> = {
  // App & Header
  'app.title': 'SULTANIN DEFTERİ',
  'app.subtitle': 'I. GECE — HAS ODA',
  'app.epigraph': 'Bu kapıdaki her fısıltı bir başa bedeldir. Göze değil, mürekkebe güven.',
  'ui.begin': 'BAŞLA',
  'ui.night_badge': 'GECE I',
  'ui.unrest': 'HUZURSUZLUK',
  'ui.threat': 'TEHDİT',
  'ui.caught': 'YAKALANAN',
  'ui.lang_en': 'EN',
  'ui.lang_tr': 'TR',
  'ui.sound_on': 'SES',
  'ui.sound_off': 'SESSİZ',

  // Chamber UI
  'ui.lantern_hint': 'KANDİLİ GÖLGELERDE TUT',
  'ui.ledger_btn': 'DEFTER',
  'ui.confront_btn': 'YÜZLEŞTİR',
  'ui.press_contradiction_btn': 'KESKİN YÜZLEŞTİRME',
  'ui.confront_locked': 'ÖNCE İNCELE',
  'ui.confronted_done': 'SORGULANDI',
  'ui.questions_left': 'S:',
  'ui.asked_tag': 'SORULDU',
  'ui.hold_seal_hint': 'MÜHRÜ BASILI TUT',
  'ui.seals_locked_hint': 'MÜHÜR İÇİN 2 BÖLGE İNCELE',
  'ui.seal_admit': 'İÇERİ AL',
  'ui.seal_dismiss': 'GERİ GÖNDER',
  'ui.seal_guards': 'MUHAFIZ',

  // Archive / Ledger Overlay
  'ui.ledger_title': 'HAS ODA ARŞİVİ',
  'ui.tab_ledger': 'HAS ODA DEFTERİ',
  'ui.tab_spy': 'CASUS RAPORU',
  'ui.close_ledger': 'DÖN',
  'ui.tap_contradiction_hint': 'Çelişen kayda dokunup kırmızı mürekkeple işaretle.',
  'ui.needs_evidence_hint': 'Önce kandille fiziksel iz incele.',
  'ui.no_contradiction_hint': 'Burada çelişki mühürlenmez.',
  'ui.wrong_row_hint': 'Mürekkep tutmadı; başka kayıt dene.',
  'ui.contradiction_marked': 'ÇELİŞKİ İŞARETLENDİ',
  'ui.observations_header': 'KANDİL NOTLARI',
  'ui.no_observations': 'Henüz fiziksel iz kaydedilmedi.',

  // Inspection Zone Labels
  'ui.zone_eyes': 'GÖZLER',
  'ui.zone_neck': 'BOYUN',
  'ui.zone_hands': 'ELLER',
  'ui.zone_sleeve_trim': 'YEN & ETEK',

  // Verdicts & Ending Screen
  'ui.dawn_report_title': 'ŞAFAK RAPORU',
  'ui.night_fall_title': 'GECE HÜKMÜ',
  'ui.master_inquisitor': 'KESKİN GÖZ',
  'ui.contradictions_exposed': 'ÇELİŞKİ',
  'ui.true_identities_header': 'GERÇEK KİMLİKLER',
  'ui.next_night_header': 'GECE II — SADRAZAM',
  'ui.play_again': 'TEKRAR OYNA',
  'ui.update_available': 'GÜNCELLE',
  'ui.update_checking': 'KONTROL...',
  'ui.update_current': 'GÜNCEL',
  'ui.update_downloading': 'APK İNDİR...',
  'ui.update_offline': 'ÇEVRİMDIŞI',
  'ui.verdict_ADMIT': 'ALINDI',
  'ui.verdict_DISMISS': 'GÖNDERİLDİ',
  'ui.verdict_GUARDS': 'TUTUKLANDI',

  // 5 Endings
  'ui.ending_ASSASSINATED_title': 'İPEKTEKİ HANÇER',
  'ui.ending_ASSASSINATED_body':
    'Eşiğin mührü kırıldı. İlk ezan okunmadan, defterinin göremediği çelik karanlıktan konuştu.',
  'ui.ending_OVERTHROWN_title': 'KAPIDA İSYAN',
  'ui.ending_OVERTHROWN_body':
    'Kör şüphe sadık başları kırdı. Korku bağlılığı aştı; divan kandilini kendi eliyle söndürdü.',
  'ui.ending_DAWN_AMBUSH_title': 'ŞAFAK PUSUSU',
  'ui.ending_DAWN_AMBUSH_body':
    'Merhametin kurtları koridora saldı. Gün ağarırken kapılar, elinden kaçan hançerlerle kırıldı.',
  'ui.ending_FRAGILE_DAWN_title': 'KIRILGAN ŞAFAK',
  'ui.ending_FRAGILE_DAWN_body':
    'Hünkâr nefes alıyor; lakin karanlıkta bir hata hâlâ soluyor. Bu gece barış değil, yalnız vakit aldın.',
  'ui.ending_IRON_DAWN_title': 'DEMİR ŞAFAK',
  'ui.ending_IRON_DAWN_body':
    'Her yalan arşivde kırmızı aktı. Masum ağlamadı, çelik ipeğe değmedi. Saray uyuyor—göz altında.',

  // Night 1 Meta & Spy Report
  'night1.title': 'I. GECE — HAS ODA',
  'night1.next_hook':
    'Mürekkep lekesinin altında ikinci bir ad kuruyor: Sadrazam akşam mühürlü fermanla kapıda.',
  'spy.A.label': 'RAPOR A',
  'spy.A.text': "Bu geceki sağanak Doğu Bahçesi'ni balçığa çevirdi.",
  'spy.B.label': 'RAPOR B',
  'spy.B.text': 'Saray ecza dolabından soluk yeşil toz ve bir hançer eksildi.',
  'spy.C.label': 'RAPOR C',
  'spy.C.text':
    'Edirne kervanı fırtınada dağıldı; geç gelen konukların kimliği defterdeki kalıcı fiziksel izlerden doğrulanmalı.',

  // Visitor 1: Leyla (ASSASSIN)
  'v.leyla.name': 'Leyla',
  'v.leyla.title': 'Gece Nöbeti Görevlisi',
  'v.leyla.ledger':
    'Çerkez Leyla. Yeşil gözlü; gece nöbeti koridor devriyesine yazıldı.',
  'v.leyla.claim':
    'Koridor sakinliğini bildirmek için doğruca hamamdan çıktım. İç kapı zaten sürgülüydü.',
  'v.leyla.greeting_cue':
    'Kandil halkasının yarım adım dışında duruyor; yenleri sıkıca kavuşmuş.',
  'v.leyla.q1': 'Ecza koridorundan geçtin mi?',
  'v.leyla.q1.reply':
    'Hayır. Taş basamaklarda buhar vardı; duraksamadan batı galerisinden doğruca buraya geldim.',
  'v.leyla.q1.cue':
    'Sesi düz ve ezbere geliyor. Ne kaşı ne göz kapağı oynuyor.',
  'v.leyla.q2': 'İki elini de neden gizliyorsun?',
  'v.leyla.q2.reply':
    'Bu saatte cereyan ıslak çuhayı buza çevirir. Mermer kapıda tenini açmak ahmaklık olur.',
  'v.leyla.q2.cue':
    'Bileklerini koyu yün kıvrımının içine daha da derin çekiyor.',
  'v.leyla.q3': 'Hamamdan çıktığını kim gördü?',
  'v.leyla.q3.reply':
    'Külhancı sönmüş korların yanında uyuyordu. Sağanakta nöbetin ne kadar seyrek düştüğünü bilirsin.',
  'v.leyla.q3.cue':
    'Panjurlara vuran yağmura denk düşen kuru, hesaplı bir cevap.',
  'v.leyla.obs.eyes':
    'Berrak yeşil gözler; alt kapaklarda hafif buhar parıltısı.',
  'v.leyla.obs.neck':
    'Nemli saç telleri köprücük kemiğine yapışık. Düz yün kurdele sıkıca bağlı.',
  'v.leyla.obs.hands':
    'Sağ elinin kesik tırnak diplerinde soluk yeşil bir toz kalmış.',
  'v.leyla.obs.sleeve_trim':
    'Koyu yen kıvrımının derininde soğuk çelikten ince bir parıltı duruyor.',
  'v.leyla.confront.reply':
    'Sabun kokusu ve soğuk yün kâtibi ürküttüyse muhafız çağır. Yazıldığım yerde duruyorum.',
  'v.leyla.confront.cue':
    'Çenesi dik; gözleri seninle sürgü arasındaki mesafeyi ölçüyor.',
  'v.leyla.press.reply':
    'Kilitli sürgünün ne kadar ses çıkardığını ecza dolabına sor. Kapıyı mühürle—karanlık hâlâ bizim.',
  'v.leyla.press.cue':
    'Soğukkanlı perde yırtılıyor. Omuzları iç kapıya doğru hafifçe dönüyor.',
  'v.leyla.verdict.ADMIT.stamp': 'İHLAL',
  'v.leyla.verdict.ADMIT.note':
    'Sürgü, ecza dolabından çalınan hançerin önünde aralandı.',
  'v.leyla.verdict.DISMISS.stamp': 'KAÇTI',
  'v.leyla.verdict.DISMISS.note':
    'Karanlık yenindeki çelikle batı galerisinde gözden kayboldu.',
  'v.leyla.verdict.GUARDS.stamp': 'YAKALANDI',
  'v.leyla.verdict.GUARDS.note':
    'Soluk yeşil toz ve çalınan hançer yeninden çıkarıldı.',
  'v.leyla.true_identity':
    'Ecza dolabından toz ve hançer çalan suikastçı.',

  // Visitor 2: Dilruba (INNOCENT)
  'v.dilruba.name': 'Dilruba',
  'v.dilruba.title': 'Şerbet Taşıyıcısı',
  'v.dilruba.ledger':
    'Amasyalı Dilruba. Kahverengi gözlü; sol yanakta ben. Şerbet taşıyıcısı.',
  'v.dilruba.claim':
    'Baş Ağa gece nöbeti için nar şerbeti emretti. Tepside onun pirinç mührü duruyor.',
  'v.dilruba.greeting_cue':
    'Elindeki pirinç tastan hafif karanfil ve turunç kokusu yükseliyor.',
  'v.dilruba.q1': 'Şerbet fermanını kim mühürledi?',
  'v.dilruba.q1.reply':
    'Baş Ağa’nın mührü kapağın altında. Tas soğuyana kadar sarnıç başında bekledim.',
  'v.dilruba.q1.cue':
    'Pirinç damga ışığı alsın diye tepsiyi sakince öne eğiyor.',
  'v.dilruba.q2': 'Önce sen iç.',
  'v.dilruba.q2.reply':
    'Emriniz başım üstüne. Ekşi kabuk, tatlı nar, sarnıçtan soğuk—dilime başka tat değmedi.',
  'v.dilruba.q2.cue':
    'Duraksamadan yudumluyor. Boğazı rahat; ellerinde tek bir titreme yok.',
  'v.dilruba.q3': 'Doğu koridorunda kimseyi gördün mü?',
  'v.dilruba.q3.reply':
    'Yalnızca taşa vuran panjurları duydum. Kandil yağı sönmeden içeri yetişmek için acele ettim.',
  'v.dilruba.q3.cue':
    'Uzun nöbet yorgunluğu omuzlarından açıkça okunuyor.',
  'v.dilruba.obs.eyes':
    'Soğuğa rağmen sabit kahverengi gözler; altlarında yorgun halkalar.',
  'v.dilruba.obs.neck':
    'Sol yanakta küçük koyu ben. Sade pamuk yaka düzgünce iliştirilmiş.',
  'v.dilruba.obs.hands':
    'İki parmak ucunda nar lekesi. Pirinç tepsiyi sarsılmadan tutuyor.',
  'v.dilruba.obs.sleeve_trim':
    'Karanfil ve turunç kabuğu kokan kuru yen. İçinde hiçbir çıkıntı yok.',
  'v.dilruba.confront.reply':
    'Yüzümden şüphe ettiysen damgaya ve boş tasa bak. Nöbetçiler hâlâ şerbet bekliyor.',
  'v.dilruba.confront.cue':
    'Yorgun gözlerinde kırgınlık beliriyor; elleri tepsiden ayrılmıyor.',
  'v.dilruba.press.reply':
    'Arşivde saklayacak hiçbir şeyim yok. Korku emrediyorsa vur; defter beni doğruluyor.',
  'v.dilruba.press.cue':
    'Alnında en ufak ter yok. Bakışı kandili doğrudan karşılıyor.',
  'v.dilruba.verdict.ADMIT.stamp': 'ONAYLANDI',
  'v.dilruba.verdict.ADMIT.note':
    'Defter ve mühürle doğrulandı; nöbete temiz şerbet ulaştı.',
  'v.dilruba.verdict.DISMISS.stamp': 'KIRILMA',
  'v.dilruba.verdict.DISMISS.note':
    'Baş Ağa’nın görevlisini geri çevirmek huzursuz fısıltılar doğurdu.',
  'v.dilruba.verdict.GUARDS.stamp': 'HATA',
  'v.dilruba.verdict.GUARDS.note':
    'Sadık hizmetkâr tutuklandı; koridora kör korku yayıldı.',
  'v.dilruba.true_identity':
    'Geçerli emirle gelen masum şerbet taşıyıcısı.',

  // Visitor 3: Mihrimah (INNOCENT_LIAR)
  'v.mihrimah.name': 'Mihrimah',
  'v.mihrimah.title': 'Divan Kâtibi ve Şaire',
  'v.mihrimah.ledger':
    'Bursalı Mihrimah. Ela gözlü; divan kâtibi ve şaire. Koğuş masasında.',
  'v.mihrimah.claim':
    'Bütün gece koğuş mangalının başında gazel temize çektim. Eşiğin dışına adım atmadım.',
  'v.mihrimah.greeting_cue':
    'Eteğini kandil ışığından uzak tutuyor; nefesi sığ ve kesik.',
  'v.mihrimah.q1': 'Nabzın neden bu kadar hızlı?',
  'v.mihrimah.q1.reply':
    'Kandilin çok yakın yanıyor kâtip; bu kemerlerin altında söylenti gök gürültüsünden hızlıdır.',
  'v.mihrimah.q1.cue':
    'Eklemlerindeki siyah mazı mürekkebini saklamak için parmaklarını büküyor.',
  'v.mihrimah.q2': 'Temize çektiğin sayfaları göster.',
  'v.mihrimah.q2.reply':
    'Islak kâğıt koridor rüzgârında dağılır. Sayfalar şafağa dek ceviz sandığımda kilitli.',
  'v.mihrimah.q2.cue':
    'Gözleri bir an taşlara kaçıp hızla yeniden ışığa dönüyor.',
  'v.mihrimah.q3': 'Dışarıdaki yağmuru duydun mu?',
  'v.mihrimah.q3.reply':
    'Gün batımından beri kafesler zangırdadı. Avlu yolunu basacak kadar yakın geliyordu sesi.',
  'v.mihrimah.q3.cue':
    'Başka bir ayrıntı kaçırmadan önce sertçe yutkunuyor.',
  'v.mihrimah.obs.eyes':
    'Ela gözler bir an döşeme taşlarına kayıp yeniden kandile kilitleniyor.',
  'v.mihrimah.obs.neck':
    'İnce keten eşarp boğazına kadar çekili. Nefesi sığ ve kuru geliyor.',
  'v.mihrimah.obs.hands':
    'Başparmak ve eklemlerde siyah mazı mürekkebi. Hafif titreme; ten sade ve temiz.',
  'v.mihrimah.obs.sleeve_trim':
    'Alt etek ucunda ve iç ipek yende ıslak, koyu balçık tabakası yapışık.',
  'v.mihrimah.confront.reply':
    'Kâtibin nöbetine yalnız mürekkep ve ayaz düşer. Yenimde saray hayaleti aramayı bırak.',
  'v.mihrimah.confront.cue':
    'Boğazı kasılıyor; eşarbının üstünde rengi yavaşça çekiliyor.',
  'v.mihrimah.press.reply':
    'Yalan söyledim! Baskından önce eski bir mektubu yakmak için fırtınada Doğu Bahçesi’ne indim.',
  'v.mihrimah.press.cue':
    'Eğildiğinde yeninden ince kül dökülüyor. Ellerinde yalnız is ve mürekkep var.',
  'v.mihrimah.verdict.ADMIT.stamp': 'BAĞIŞLANDI',
  'v.mihrimah.verdict.ADMIT.note':
    'Korkmuş, mürekkepli ve silahsız. İhanet değil, saklanan bir sır.',
  'v.mihrimah.verdict.DISMISS.stamp': 'GERİ ÇEVRİLDİ',
  'v.mihrimah.verdict.DISMISS.note':
    'Yağmuru dışarıda beklemeye gönderildi; korkmuş ama zararsızdı.',
  'v.mihrimah.verdict.GUARDS.stamp': 'HATA',
  'v.mihrimah.verdict.GUARDS.note':
    'Muhafızlar yalnız is, çamur ve mürekkep buldu. Kâtipler huzursuzlandı.',
  'v.mihrimah.true_identity':
    'Eski bir mektubu yakmak için dışarı sızan ürkek şaire.',

  // Visitor 4: Safiye (DISGUISED_ASSASSIN)
  'v.safiye.name': 'Safiye',
  'v.safiye.title': 'Konuk Udi',
  'v.safiye.ledger':
    'Edirneli Safiye. Kehribar gözlü; sağ bileğinde eski yanık izi. Saray udisi.',
  'v.safiye.claim':
    'Edirneli Safiye; şafaktan önce udu akort etmek için çağrıldım. Fırtına geçişimizi vurdu.',
  'v.safiye.greeting_cue':
    'Tam saray adabıyla eğiliyor, lakin hareketsizliği taştan oyulmuş gibi.',
  'v.safiye.q1': 'Edirne makamından ilk perdede başla.',
  'v.safiye.q1.reply':
    'Oda uyurken yumuşak Rast nabzı yatıştırır. Teller kuruyunca yeniden sor.',
  'v.safiye.q1.cue':
    'Cevap pürüzsüz akıyor; mühür okuyan bir ulak gibi ezber.',
  'v.safiye.q2': 'Kadırganız neden geç yanaştı?',
  'v.safiye.q2.reply':
    'Siyah sular sur dibinde kürekleri kırdı. Karanlık sayılırken kıyıya sürünerek çıktık.',
  'v.safiye.q2.cue':
    'Fırtınada karşıya geçtiğini söylemesine rağmen yenleri şaşırtıcı biçimde kuru.',
  'v.safiye.q3': 'Mızrabı tutan bileğini göster.',
  'v.safiye.q3.reply':
    'Yıllardır ipek yenler teni korur. Bir çalgıcının bileğine yalnız endişeliler diker gözünü.',
  'v.safiye.q3.cue':
    'Sağ yenini yarım parmak aşağı çekiyor ve sıcaklıktan yoksun gülümsüyor.',
  'v.safiye.obs.eyes':
    'Kandil ışığında sabit, soğuk kurşuni gözler. Tek bir kırpma yok.',
  'v.safiye.obs.neck':
    'Yüksek yaka dikişinin içine gizlenmiş koyu cam şişe ucu.',
  'v.safiye.obs.hands':
    'Sağ bilek pürüzsüz ve solgun; tende eski bir iz ya da çizik yok.',
  'v.safiye.obs.sleeve_trim':
    'Sıkı sırma şeritli ağır bordo ipek yen. Dokusu tamamen kuru.',
  'v.safiye.confront.reply':
    'Defterler fırtınadan çabuk sararır. Kandilini yakamda değil, kâğıtta tut.',
  'v.safiye.confront.cue':
    'Saray gülümsemesi donuk kalırken parmakları yaka dikişine değiyor.',
  'v.safiye.press.reply':
    'Edirneli Safiye Marmara borasında boğuldu. Asıl defter ölüleri beklemez.',
  'v.safiye.press.cue':
    'Duruşu artık çalgıcıyı taklit etmiyor. Gövdesi Hünkâr’ın kapısına yarım adım dönüyor.',
  'v.safiye.verdict.ADMIT.stamp': 'İHLAL',
  'v.safiye.verdict.ADMIT.note':
    'Sahtekâr, koyu cam şişeyi son mühürden içeri sessizce taşıdı.',
  'v.safiye.verdict.DISMISS.stamp': 'KAÇTI',
  'v.safiye.verdict.DISMISS.note':
    'Kılık değiştirmiş ajan, muhafızlar yetişmeden revakta eridi.',
  'v.safiye.verdict.GUARDS.stamp': 'YAKALANDI',
  'v.safiye.verdict.GUARDS.note':
    'İzsiz bilek, kurşuni gözler ve gizli şişe sahtekârı ele verdi.',
  'v.safiye.true_identity':
    'Edirneli Safiye’nin adını çalan ve şişe taşıyan sahtekâr.',
};

export const LOCALES: Record<Language, Record<LocaleKey, string>> = {
  en: EN_LOCALE,
  tr: TR_LOCALE,
};

export function t(language: Language, key: string): string {
  const table = LOCALES[language] as Record<string, string>;
  return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : key;
}

export function toLocaleUpper(text: string, language: Language): string {
  return language === 'tr'
    ? text.toLocaleUpperCase('tr-TR')
    : text.toLocaleUpperCase('en-US');
}
