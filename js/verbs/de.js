// German verbs: weak ones by rule, strong ones from the list; prefixes are taken off first (an|kommen, ver|stehen).
import { set, join, cap } from './common.js';

// infinitive: he-form (if the vowel changes), simple past, participle, past subjunctive (if special)
const STRONG = Object.fromEntries(`befehlen befiehlt befahl befohlen beföhle|beginnen - begann begonnen|beißen - biss gebissen|bergen birgt barg geborgen|bersten birst barst geborsten|biegen - bog gebogen|bieten - bot geboten|binden - band gebunden|bitten - bat gebeten|blasen bläst blies geblasen|bleiben - blieb geblieben|braten brät briet gebraten|brechen bricht brach gebrochen|brennen - brannte gebrannt brennte|bringen - brachte gebracht brächte|denken - dachte gedacht dächte|dringen - drang gedrungen|dürfen darf durfte gedurft dürfte|empfehlen empfiehlt empfahl empfohlen|erlöschen erlischt erlosch erloschen|löschen - löschte gelöscht|erschrecken erschrickt erschrak erschrocken|essen isst aß gegessen|fahren fährt fuhr gefahren|fallen fällt fiel gefallen|fangen fängt fing gefangen|fechten ficht focht gefochten|finden - fand gefunden|flechten flicht flocht geflochten|fliegen - flog geflogen|fliehen - floh geflohen|fließen - floss geflossen|fressen frisst fraß gefressen|frieren - fror gefroren|gären - gor gegoren|gebären - gebar geboren|geben gibt gab gegeben|gedeihen - gedieh gediehen|gehen - ging gegangen|gelingen - gelang gelungen|gelten gilt galt gegolten|genesen - genas genesen|genießen - genoss genossen|geschehen geschieht geschah geschehen|gewinnen - gewann gewonnen|gießen - goss gegossen|gleichen - glich geglichen|gleiten - glitt geglitten|graben gräbt grub gegraben|greifen - griff gegriffen|haben hat hatte gehabt hätte|halten hält hielt gehalten|hängen - hing gehangen|heben - hob gehoben|heißen - hieß geheißen|helfen hilft half geholfen hülfe|kennen - kannte gekannt kennte|klingen - klang geklungen|kneifen - kniff gekniffen|kommen - kam gekommen|können kann konnte gekonnt könnte|kriechen - kroch gekrochen|laden lädt lud geladen|lassen lässt ließ gelassen|laufen läuft lief gelaufen|leiden - litt gelitten|leihen - lieh geliehen|lesen liest las gelesen|liegen - lag gelegen|lügen - log gelogen|meiden - mied gemieden|messen misst maß gemessen|misslingen - misslang misslungen|mögen mag mochte gemocht möchte|müssen muss musste gemusst müsste|nehmen nimmt nahm genommen|nennen - nannte genannt nennte|pfeifen - pfiff gepfiffen|preisen - pries gepriesen|raten rät riet geraten|reiben - rieb gerieben|reißen - riss gerissen|reiten - ritt geritten|rennen - rannte gerannt rennte|riechen - roch gerochen|ringen - rang gerungen|rufen - rief gerufen|saufen säuft soff gesoffen|scheiden - schied geschieden|scheinen - schien geschienen|schelten schilt schalt gescholten|scheren - schor geschoren|schieben - schob geschoben|schießen - schoss geschossen|schlafen schläft schlief geschlafen|schlagen schlägt schlug geschlagen|schleichen - schlich geschlichen|schleifen - schliff geschliffen|schließen - schloss geschlossen|schlingen - schlang geschlungen|schmeißen - schmiss geschmissen|schmelzen schmilzt schmolz geschmolzen|schneiden - schnitt geschnitten|schreiben - schrieb geschrieben|schreien - schrie geschrien|schreiten - schritt geschritten|schweigen - schwieg geschwiegen|schwellen schwillt schwoll geschwollen|schwimmen - schwamm geschwommen|schwinden - schwand geschwunden|schwingen - schwang geschwungen|schwören - schwor geschworen schwüre|sehen sieht sah gesehen|sein ist war gewesen wär|singen - sang gesungen|sinken - sank gesunken|sinnen - sann gesonnen|sitzen - saß gesessen|sollen soll sollte gesollt sollte|spinnen - spann gesponnen|sprechen spricht sprach gesprochen|sprießen - spross gesprossen|springen - sprang gesprungen|stechen sticht stach gestochen|stehen - stand gestanden stünde|stehlen stiehlt stahl gestohlen|steigen - stieg gestiegen|sterben stirbt starb gestorben stürbe|stinken - stank gestunken|stoßen stößt stieß gestoßen|streichen - strich gestrichen|streiten - stritt gestritten|tragen trägt trug getragen|treffen trifft traf getroffen|treiben - trieb getrieben|treten tritt trat getreten|trinken - trank getrunken|trügen - trog getrogen|tun tut tat getan täte|verderben verdirbt verdarb verdorben verdürbe|vergessen vergisst vergaß vergessen|verlieren - verlor verloren|zeihen - zieh geziehen|wachsen wächst wuchs gewachsen|waschen wäscht wusch gewaschen|weichen - wich gewichen|weisen - wies gewiesen|wenden - wandte gewandt wendete|werben wirbt warb geworben würbe|werden wird wurde geworden würde|werfen wirft warf geworfen würfe|wiegen - wog gewogen|winden - wand gewunden|wissen weiß wusste gewusst wüsste|wollen will wollte gewollt wollte|wringen - wrang gewrungen|ziehen - zog gezogen|zwingen - zwang gezwungen|erschaffen - erschuf erschaffen|mahlen - mahlte gemahlen|salzen - salzte gesalzen|spalten - spaltete gespalten|melken - molk gemolken|backen - backte gebacken|hauen - haute gehauen|wägen - wog gewogen|schleißen - schliss geschlissen|drießen - dross gedrossen|speien - spie gespien|rinnen - rann geronnen|weben - webte gewebt|scheißen - schiss geschissen|glimmen - glomm geglommen|klimmen - klomm geklommen|dreschen drischt drosch gedroschen|schinden - schindete geschunden|saugen - saugte gesaugt|küren - kürte gekürt|stieben - stob gestoben|quellen quillt quoll gequollen|scheuen - scheute gescheut`.split('|').map(l => { const [k, ...r] = l.split(' '); return [k, r]; }));
const WEAK_TOO = set('beschenken veranlassen umringen beauftragen beantragen verklagen beneiden überreichen begleiten verbreiten bereiten vorbereiten unterbreiten arbeiten bescheren behängen bewenden verwenden anwenden_ entwenden erhängen verhängen beleidigen verleiden bemitleiden schleifen_ bewegen versalzen_ beschreien_'); // look like strong ones, are not
const SEP = 'hintenan hintenüber blond bunt glatt kahl aufrecht weh vorlieb überhand übrig fertig flott beiseite bewusst blank gern groß bestehen verloren verschütt instand infrage kopf eis berg gehen wiederher wiederauf wiederein hierher hierhin hier hinten ineinander inne kaputt krumm leer lieb näher parallel quer sauber schön spitz vorher vorüber wach zustande zwischen abhanden abseits allein aufeinander miteinander untereinander neben empor entlang entzwei heran hinan davon dahinter davor drein drauflos einher dicht dazwischen darunter darüber dagegen daneben darauf dabei dafür daher darin drauf dran drin drunter raus rein runter rauf rüber ran hindurch hinterher hinweg umeinander gegenüber voran vorweg vorauf zuwider blind bloß brach breit fehl maß haus stand wett kehrt lahm trocken nahe rund schief tief warm kalt satt kurz lang rückwärts vorwärts aufwärts abwärts übereinander überein anheim bevor stehen liegen sitzen bleiben hintan acht zugrunde zufrieden sicher ernst leicht schwer gut klar krank tot blau gesund frisch hoch zusammen zurück vorbei voraus vorüber herunter hinunter heraus hinaus herein hinein herüber hinüber herauf hinauf herum umher umhin hinzu herbei herab hinab hervor dahin daran davon dazu weiter entgegen auseinander aneinander durcheinander kennen spazieren wieder statt teil fern fest fort frei gegen gleich heim hoch nach nieder preis rad über unter voll vor wahr weg zurecht zuvor bereit bekannt still schwarz irre leid los mit auf aus bei ein her hin dar ab an da um zu durch'.split(' ').sort((a, b) => b.length - a.length);
const INSEP = 'emp ent miss ver zer be er ge über unter wider hinter voll wieder durch um'.split(' ');
// these four go both ways: the lists say which verbs do NOT follow the usual way
const UM_IN = set('umfließen umranden umranken umschiffen umschwärmen umsorgen umspielen umzäunen umarmen umgeben umfassen umkreisen umringen umrahmen umschreiben umwerben umzingeln umhüllen umklammern umsegeln umrunden umreißen umgarnen'), DURCH_IN = set('durchbluten durcheilen durchfluten durchlöchern durchschreiten durchstreifen durchströmen durchziehen durchqueren durchsuchen durchschauen durchdringen durchleben durchwühlen durchstöbern durchlaufen durchbrechen');
const UEBER_SEP = set('übergreifen überleiten überordnen überstreifen überkippen überschäumen überquellen überschnappen übersprudeln überkriegen überlaufen überkochen überschwappen übersiedeln überhaben'), UNTER_SEP = set('unterkriegen unterhaken untermischen unterkriechen unterschlüpfen untersinken unterjubeln untergehen unterbringen unterkommen untertauchen unterlegen unterordnen unterstellen'), WIEDER_IN = set('wiederholen'), VOLL_IN = set('vollbringen vollenden vollführen vollstrecken vollziehen'), WIDER_SEP = /^wider(spiegeln|hallen|klingen|scheinen)$/;
const BE = /^(be|ge)(?=[iu])(?!irren|inhalten|urteil|urlaub|unruhig|urkund|unstand|irr)/;
const NOGE = set('bevormunden bevorteilen bevorzugen beinhalten beratschlagen recyceln relaxen retweeten kredenzen krakeelen posaunen trompeten klamüsern baldowern promoten offenbaren prophezeien kasteien pediküren maniküren miauen');
const TAIL = [...Object.keys(STRONG).filter(k => !/^(raten|laden|eilen|reiten|rinnen|ringen|weisen_|reiben|sinnen|heben|leiden|reißen_|geben_|gehen_|sein|tun|essen|hauen|küren|gären|loben)$/.test(k)), ...'machen stellen legen setzen kochen drücken kriegen richten hauchen achten schätzen wirken reden schauen arbeiten hobeln löten kehren'.split(' ')].sort((a, b) => b.length - a.length);
const PLAIN = set('maßregeln bevormunden bevorteilen bevorzugen beinhalten datieren reinigen radieren rangieren hausieren haussieren langweilen liebkosen liebäugeln handhaben weihnachten offenbaren beratschlagen herbergen frohlocken antworten angeln ankern einigen einen teilen beten beben bellen bessern betteln beugen beichten beizen bersten beißen bergen erben ernten erden entern zerren geigen gehen geben gelten gießen geißeln wahren losen festigen herrschen hindern hinken zucken züchten zupfen zweifeln ordnen bereuen_ frühstücken radeln wiegen übeln unken umen ächten abonnieren anonymisieren gären gern begehren_ gesellen_ verseln daten_ zuckern beschäftigen_ statten anden enden auen eilen berichten_ veren_ abern dauern dahlien mitteln_ hochen beern beten vollen fernen freien stillen gleichen gleiten');
const SEIN = set('sein bleiben rudern umherstreifen werden gehen kommen fahren fliegen laufen rennen reiten schwimmen springen steigen fallen sinken sterben wachsen fliehen fließen kriechen gleiten schleichen schreiten weichen schwinden schmelzen schwellen sprießen bersten dringen gedeihen genesen geschehen gelingen misslingen erschrecken erlöschen reisen wandern folgen passieren landen eilen begegnen klettern bummeln stolpern stürzen rutschen joggen tauchen_ aufwachen erwachen platzen explodieren marschieren flüchten scheitern rasen radeln kentern altern reifen verwelken verdunsten verhungern verunglücken erkranken aufstehen entstehen auferstehen einschlafen umziehen einziehen ausziehen_ wegziehen losziehen abhauen auftauchen verreisen vertrocknen emigrieren immigrieren auswandern einwandern entkommen entgehen vergehen verkommen entlaufen zerfallen verfallen entfallen entfliehen entspringen verschwinden erscheinen entgleisen eintreten austreten zurücktreten auftreten verlaufen_ einziehen gelangen schlüpfen spazieren hinken_ ausweichen eintreffen zusammenbrechen ausbrechen einbrechen_ verbluten verblassen verstummen kippen sickern strömen eskalieren kollidieren schrumpfen verdorren verarmen erblinden ertrinken ersticken_ erfrieren aufblühen verblühen aufbrechen abbiegen einbiegen übersiedeln prallen');
const HABEN = set('einweichen aufweichen durchweichen umgehen_ begehen anfangen bestehen gestehen verstehen gefallen bekommen erfahren befahren besteigen übergehen_ überfahren überfallen verlaufen verfahren begreifen anfallen_ durchlaufen befallen missfallen anspringen_ überspringen übersteigen beitragen');
const MODAL = set('können müssen dürfen sollen wollen mögen');

/** ankommen → {sep: 'an', core: 'kommen'}; verstehen → {sep: '', pre: 'ver', core: 'stehen'} */
export function split(inf) {
  let sep = '', rest = inf, m;
  if ((m = inf.match(/^(.+) (\S+)$/))) return { ...split(m[2]), sep: m[1] + ' ' };          // Rad fahren, spazieren gehen
  const ok = r => STRONG[r] || r === 'knien' || /^[^aeiouäöü]*[aeiouäöüy]+[^aeiouäöü]*.*[^e]?(en|eln|ern)$/.test(r) && r.length > 3 && /[aeiouäöü].*e(n|ln|rn)$/.test(r) && !/^(rr|ck|pf(?!l|r|erch|eif|änd)|ll|ss|tt|nn|mm|ng|nk|rsch|tw)/.test(r);
  if (!PLAIN.has(inf) && !STRONG[inf] && !NOGE.has(inf)) {
    for (const p of SEP) if (inf.startsWith(p) && ok(inf.slice(p.length))) {
      if (p === 'um' && UM_IN.has(inf) || p === 'durch' && DURCH_IN.has(inf) || p === 'über' && !UEBER_SEP.has(inf) || p === 'unter' && !UNTER_SEP.has(inf) || p === 'wieder' && WIEDER_IN.has(inf) || p === 'voll' && VOLL_IN.has(inf) || /^hin(ter)?$/.test(p) && /^hinter(fragen|gehen|lassen|legen|ziehen|bringen|treiben|leuchten|bleiben)$/.test(inf) || /^[tgsd]?ieren$/.test(inf.slice(p.length)) || /^(an(alys|im|nekt|nonc|not|null|onymis|tizip|tichambr|tagonis|glis|ästhes|ästhetis)|ab(onn|sent|solv|sorb|strah|diz|ort|roz)|randal|mitig|rump)ieren$/.test(inf)) break;
      sep = p; rest = inf.slice(p.length); break;
    }
  }
  if (WIDER_SEP.test(inf)) return { sep: 'wider', pre: '', core: inf.slice(5), rest: inf.slice(5) };
  // an adjective or noun in front of a known verb: fertig|machen, geheim|halten, teil|nehmen
  if (!sep && !PLAIN.has(inf) && !STRONG[inf] && !NOGE.has(inf) && !INSEP.some(p => STRONG[inf.slice(p.length)] && inf.startsWith(p))) {
    const k = TAIL.find(k => inf.endsWith(k) && inf.length - k.length >= 3 && /[aeiouäöü]/.test(inf.slice(0, -k.length)) && !/^(ver|zer|ent(?!zwei|lang)|emp(?!or)|er(?!nst)|be(?!reit|kannt|isammen|vor)|ge(?!fangen|heim|rade|ring|sund|nau)|miss|über|unter|wider|hinter)|(ver|be|er|ge)$/.test(inf.slice(0, -k.length)));
    if (k) return { sep: inf.slice(0, -k.length), pre: '', core: k, rest: k };
  }
  if (!PLAIN.has(rest) && !STRONG[rest]) for (const p of BE.test(rest) ? [] : INSEP) if (rest.startsWith(p) && rest.length > p.length + 3 && (STRONG[rest.slice(p.length)] || rest.slice(p.length) === 'knien' || /[aeiouäöü].*e(n|ln|rn)$/.test(rest.slice(p.length)))) {
    if (sep && ['um', 'durch', 'wieder'].includes(p)) continue; if (!sep && ['um', 'durch'].includes(p) && !(p === 'um' ? UM_IN : DURCH_IN).has(rest)) continue;
    return { sep, pre: p, core: rest.slice(p.length), rest };
  }
  return { sep, pre: '', core: rest, rest };
}
const uml = s => s.replace(/(au|a|o|u)(?=[^aou]*$)/, x => ({ au: 'äu', a: 'ä', o: 'ö', u: 'ü' })[x]);
const w = s => s.split(' ');

// "Mach! Sag!" are short in everyday German; most other regular verbs keep -e: "Hoffe! Folge! Repariere!"
const SHORT = set('mach sag frag kauf hör hol koch spiel stell leg setz schau glaub such lern wein lach pack zeig schick guck wein putz schmeck steck kleb klopf klingel ruh fühl beeil');
function simple(rest, pre, core) {
  if (pre && !STRONG[rest] && !STRONG[core]) { const q = INSEP.find(x => core.startsWith(x) && STRONG[core.slice(x.length)] && !WEAK_TOO.has(core)); if (q) { pre += q; core = core.slice(q.length); } }
  if (core === 'knien' && pre) { const t = simple(core, '', core), f = x => pre + x; for (const k of ['pres', 'prt', 'k1', 'k2', 'imp']) t[k] = t[k].map(f); t.part = pre + 'kniet'; t.part1 = pre + t.part1; t.why = 'insep'; return t; }
  const T = {}, st = STRONG[rest] && !WEAK_TOO.has(rest) ? STRONG[rest] : pre && STRONG[core] && !WEAK_TOO.has(rest) ? STRONG[core] : null, p = st && !STRONG[rest] ? pre : '', inf = st ? (p ? core : rest) : rest;
  const el = /[^i]?e[lr]n$/.test(inf) && !/^(tun|sein)$/.test(inf), stem = inf === 'tun' ? 'tu' : inf === 'sein' ? 'sei' : inf === 'knien' ? 'knie' : el ? inf.slice(0, -1) : inf.slice(0, -2);
  const dt = /[dt]$/.test(stem) || /(ch|mm|[^aeiouäöülrmnhy])[mn]$/.test(stem), sz = /[sßzx]$/.test(stem), n = el ? 'n' : 'en', V = f => p + f;
  if (inf === 'sein') T.pres = w('bin bist ist sind seid sind'); else if (inf === 'haben') T.pres = w('habe hast hat haben habt haben'); else if (inf === 'werden') T.pres = w('werde wirst wird werden werdet werden');
  else if (inf === 'tun') T.pres = w('tue tust tut tun tut tun');
  else if (MODAL.has(inf) || inf === 'wissen') { const s = st[0]; T.pres = [s, /ß$|ss$/.test(s) ? s + 't' : s + 'st', s, inf, stem + 't', inf]; }
  else {
    let er = stem + (dt ? 'et' : 't'), du = stem + (sz ? 't' : dt ? 'est' : 'st');
    if (st && st[0] !== '-') { er = st[0]; const x = er.replace(/t$/, ''); du = /t$/.test(stem) ? (/st$/.test(er) ? er : er + 'st') : /[sßz]$/.test(x) ? er : x + 'st'; }
    T.pres = [el ? (/eln$/.test(inf) ? stem.replace(/el$/, 'le') : stem + 'e') : stem + 'e', du, er, inf, stem + (dt ? 'et' : 't'), inf];
  }
  // simple past
  const past = st ? st[1] : stem + (dt ? 'ete' : 'te');
  if (/te$/.test(past)) T.prt = [past, past + 'st', past, past + 'n', past + 't', past + 'n'];
  else if (inf === 'werden') T.prt = w('wurde wurdest wurde wurden wurdet wurden');
  else T.prt = [past, past + (/[sßzdt]$/.test(past) ? 'est' : 'st'), past, past + 'en', past + (/[dt]$/.test(past) ? 'et' : 't'), past + 'en'];
  if (/[ei]e$/.test(past) && !/te$/.test(past)) T.prt = [past, past + 'st', past, past + 'n', past + 't', past + 'n'];
  // subjunctives
  const k2 = st ? st[3] || uml(past) + (/te$/.test(past) ? '' : /ie$/.test(past) ? '' : 'e') : past;
  T.k2 = inf === 'sein' ? w('wäre wärst wäre wären wärt wären') : [k2, k2 + 'st', k2, k2 + 'n', k2 + 't', k2 + 'n'];
  const k = inf === 'tun' ? 'tu' : el && /eln$/.test(inf) ? stem.replace(/el$/, 'l') : stem; T.k1 = inf === 'sein' ? w('sei seiest sei seien seiet seien') : [k + 'e', k + 'est', k + 'e', inf, el ? stem + 't' : stem + 'et', inf];
  T.part = NOGE.has(rest) ? stem + (dt ? 'et' : 't') : st ? (p || (STRONG[rest] && pre) ? (STRONG[rest] ? st[2] : pre + st[2].replace(/^ge/, '')) : st[2]) : (pre || /[aeiouäöüy].*ieren$/.test(rest) || /eien$/.test(rest) && /^(prophez|kast)/.test(rest) ? '' : 'ge') + stem + (dt ? 'et' : 't');
  if (inf === 'essen' && pre) T.part = pre + 'gessen';
  T.part1 = V(inf) + 'd';
  const eI = st && st[0] !== '-' && /^[^äöü]*$/.test(st[0]) && !MODAL.has(inf) && !['wissen', 'haben', 'werden', 'sein', 'tun'].includes(inf);
  T.imp = [inf === 'sein' ? 'sei' : inf === 'haben' ? 'hab' : inf === 'werden' ? 'werde' : inf === 'wissen' ? 'wisse' : inf === 'sehen' ? 'sieh' : MODAL.has(inf) ? '-' : eI ? (/t$/.test(stem) ? st[0].replace(/tt$/, 'tt') : st[0].replace(/t$/, '')) : el ? T.pres[0] : dt || /ig$/.test(stem) || pre || !STRONG[inf] && !SHORT.has(stem) ? stem + 'e' : stem, MODAL.has(inf) ? '-' : T.pres[4], inf === 'sein' ? 'seien' : MODAL.has(inf) ? '-' : inf, inf === 'sein' ? 'seien' : MODAL.has(inf) ? '-' : inf];
  for (const t of ['pres', 'prt', 'k2', 'k1', 'imp']) T[t] = T[t].map(f => f === '-' ? f : V(f));
  if (inf === 'knien') { T.pres[0] = T.k1[0] = T.k1[2] = 'knie'; T.k1[1] = 'kniest'; T.k1[4] = 'kniet'; }
  T.irr = !!st; T.why = MODAL.has(inf) ? 'modal' : st ? 'strong' : /ieren$/.test(rest) ? 'ieren' : pre ? 'insep' : el ? 'eln' : dt ? 'et' : '';
  return T;
}
const weak = r => { const k = STRONG[r]; delete STRONG[r]; const t = simple(r, '', r); STRONG[r] = k; return t; };
const AUX = { haben: simple('haben', '', 'haben'), sein: simple('sein', '', 'sein'), werden: simple('werden', '', 'werden') };
const REF = w('mich dich sich uns euch sich'), DAT = w('mir dir sich uns euch sich'), cache = {};
export function norm(text) {
  const s = text.trim().replace(/\s+/g, ' ').replace(/^miß/, 'miss').replace(/^(sich³?) (.)/i, (_, a, b) => a.toLowerCase() + ' ' + b.toLowerCase());
  const t = / /.test(s.replace(/^sich³? /, '')) ? s : s.toLowerCase();
  return /^(sich³? )?([\p{L}]+ )?[a-zäöüß]+(en|eln|ern|n)$/u.test(t) && (/(en|eln|ern)$/.test(t) || /(tun|sein)$/.test(t)) ? t : null;
}
export function conj(text) {
  const inf = norm(text); if (!inf) return null; if (cache[inf]) return cache[inf];
  const d = /^sich³ /.test(inf), refl = /^sich/.test(inf), b = inf.replace(/^sich³? /, ''), { sep, pre, core, rest } = split(b), s = rest === 'hängen' && /^(auf|ein|um|an|aus|vor|hin|weg)/.test(sep) || rest === 'weichen' && /^(auf|ein|durch)$/.test(sep) ? weak(rest) : simple(rest, pre, core);     // das Bild aufhängen: hängte auf
  const full = sep + rest, plain = full.replace(/ /g, ''), sein = !refl && (SEIN.has(plain) || !pre && !HABEN.has(plain) && SEIN.has(rest) || !sep && SEIN.has(rest)), a = AUX[sein ? 'sein' : 'haben'], R = refl ? (d ? DAT : REF) : null;
  const tail = sep.trim().replace(/^wieder(her|auf|ein)$/, 'wieder $1'), fin = f => (x, i) => join(x, R?.[i], tail), part = sep + s.part, zu = sep ? `${sep}${/ $/.test(sep) ? '' : ''}zu${/ $/.test(sep) ? ' ' : ''}${rest}` : 'zu ' + rest, m = (t, e) => t.map((x, i) => join(x, R?.[i], e));
  const T = { pres: s.pres.map(fin()), perf: m(a.pres, part), prt: s.prt.map(fin()), plup: m(a.prt, part), fut: m(AUX.werden.pres, full), futp: m(AUX.werden.pres, `${part} ${sein ? 'sein' : 'haben'}`),
    wuerde: m(AUX.werden.k2, full), k2: s.k2.map(fin()), k2p: m(a.k2, part), k1: s.k1.map(fin()),
    imp: s.imp.map((f, i) => f === '-' ? f : join(f, i === 2 ? 'wir' : i === 3 ? 'Sie' : '', R ? (d ? w('dir euch uns sich') : w('dich euch uns sich'))[i] : '', tail)) };
  return cache[inf] = { inf: inf.replace('³', ''), base: full, refl, dat: d, sein, sep, rest, modal: MODAL.has(rest), t: T, parts: [inf.replace('³', ''), `${s.pres[2]}${tail ? ' ' + tail : ''}`, `${s.prt[2]}${tail ? ' ' + tail : ''}`, `${sein ? 'ist' : 'hat'} ${part}`], zu, raw: { ...s, part }, irr: s.irr, why: tail ? 'sep' : s.why };
}

export const rows = ['1s', '2s', '3m', '1p', '2p', '3p'], labels = ['ich', 'du', 'er / sie / es', 'wir', 'ihr', 'sie / Sie'], impRows = ['2s', '2p', '1p', '2u'], impLabels = ['du', 'ihr', 'wir', 'Sie'];
export const tenses = [
  ['pres', 'Präsens', 'pres', 'ind', 'A1'], ['perf', 'Perfekt', 'past', 'ind', 'A2'], ['prt', 'Präteritum', 'story', 'ind', 'B1'], ['plup', 'Plusquamperfekt', 'plup', 'ind', 'B2'], ['fut', 'Futur I', 'fut', 'ind', 'B1'], ['futp', 'Futur II', 'futp', 'ind', 'C1'],
  ['wuerde', 'Konjunktiv II mit würde', 'cond', 'cond', 'B1'], ['k2', 'Konjunktiv II', 'subi', 'cond', 'B2'], ['k2p', 'Konjunktiv II der Vergangenheit', 'condp', 'cond', 'B2'], ['k1', 'Konjunktiv I', 'rep', 'subj', 'C1'], ['imp', 'Imperativ', 'imp', 'imp', 'A2'], ['pass', 'Passiv', 'pass', 'pass', 'B1'],
];
const SU = { '1s': 'ich', '2s': 'du', '2u': 'Sie', '3m': 'er', '3f': 'sie', '3n': 'es', '1p': 'wir', '2p': 'ihr', '3p': 'sie' }, IDX = { '1s': 0, '2s': 1, '2u': 5, '3m': 2, '3f': 2, '1p': 3, '2p': 4, '3p': 5 };
const PREP = /^(mit|zu|zur|zum|in|im|ins|auf|an|am|ans|aus|bei|beim|von|vom|nach|für|über|um|vor|unter|gegen|ohne|durch|seit|neben|zwischen|hinter|bis|als|wie|aufs|ums|übers) /;
const kindOf = c => !c ? 'none' : /^ein(e[nmrs]?)? /.test(c) ? 'ein' : PREP.test(c) || /^[a-zäöü]/.test(c) && !/^(der|die|das|den|dem|des|dies\w*|mein\w*|dein\w*|sein\w*|ihr\w*|unser\w*|euer\w*|eur\w*|alle\w*|jed\w*|ihn|es|sie|ihm|viel\w*|etwas) ?/.test(c) ? 'adv' : /^[A-ZÄÖÜ]/.test(c) ? 'bare' : 'def';
// the middle of the sentence: object, "schon/gerade" and nicht/kein in their usual places
function mid(comp, neg, adv = '') {
  let g = ''; const c = comp.replace(/~(\w)/, (_, x) => { g = x; return ''; }), k = g === 'x' ? 'adv' : g || kindOf(c) === 'bare' ? 'bare' : kindOf(c);
  const kein = 'kein' + ({ m: 'en', f: 'e', p: 'e', n: '' }[g] ?? 'e');
  const d = k === 'bare' && c.match(/^(de[mr] \S+) (\S.*)$/); if (d) return join(d[1], mid(d[2] + '~' + g, neg, adv));                         // dem Kind | keine Angst
  if (k === 'none') return join(adv, neg && 'nicht'); if (k === 'ein') return join(adv, neg ? 'k' + c : c); if (k === 'bare') return join(adv, neg && kein, c);
  if (k === 'adv') return join(adv, neg && 'nicht', c);
  const two = c.match(/^((?:den|die|das|dem|der|dies[a-z]+) (?:[a-zäöüß]+ )*[A-ZÄÖÜ][A-Za-zäöüß-]*) (?!(?:den|die|das|dem|der|des) )(.+)$/);      // das Buch | auf den Tisch: nicht comes in between
  if (two && !/gerade|gestern|morgen/.test(adv)) return join(two[1], adv, neg && 'nicht', two[2]);
  return neg ? join(c, adv, 'nicht') : /gerade|gestern|morgen/.test(adv) ? join(adv, c) : join(c, adv);
}
const tidy = s => s.replace(/\s+/g, ' ').replace(/ ([.,!?])/g, '$1').trim();
export function say(v, slot, who, mode = 'a', own = '') {
  const c = conj(mode === 'n' && v.vn || v.v); if (!c) return ''; const i = v.it || who === '3n' ? 2 : IDX[who], neg = mode === 'n', q = mode === 'q', S = v.su || (v.it ? 'es' : SU[who]), s = c.raw, W = AUX.werden, hv = AUX[c.sein && !v.p ? 'sein' : 'haben']; let obj = v.c || '';
  // "mir gefällt der Tee": the person is in the dative
  if (v.dat) return dative(v, c, slot, who, mode, own);
  const R = c.refl ? (c.dat ? DAT : REF)[i] : '', modal = c.modal && obj && !/^((k?ein|dies)\w*|d(er|ie|as|en|em)) |~/.test(obj), P = modal ? c.rest : c.raw.part, sep = c.sep.trim().replace(/^wieder(her|auf|ein)$/, 'wieder $1'), I = c.base, wrap = x => tidy(cap(x) + (q ? '?' : '.'));
  let tail = ''; if (!modal && /(^| )zu \p{Ll}+$/u.test(obj)) { tail = obj; obj = ''; }
  const M = (adv = '') => modal ? join(adv, neg && 'nicht', obj) : mid(obj, neg, adv);
  // main clause: [time] verb subject … end
  const main = (fin, end, adv = '', first = '') => q ? join(fin, S, R, first && !adv ? M(first) : M(adv), end, tail) : first ? join(first, fin, S, R, M(adv), end, tail) : join(S, fin, R, M(adv), end, tail);
  const sub = (fin, end, adv = '') => modal && end === c.rest && fin !== W.pres[i] ? join(S, neg && 'nicht', adv, fin, obj, end) : join(S, R, M(adv), end, fin, tail), sf = t => c.sep.replace(/ $/, ' ') + s[t][i];
  const own2 = ['sein', 'haben', 'wissen'].includes(c.rest) || c.modal;
  const already = neg ? 'noch' : 'schon';
  const st = v.st, B = who === '1s' || who === '1p' ? 'ihnen' : 'mir'; if (st && own !== 'loose' && ['late', 'plupc', 'futc', 'ever'].includes(slot)) return '';
  switch (slot) {
    case 'ever': return wrap(main(hv.pres[i], P, neg ? 'noch nie' : 'schon einmal').replace(' nicht ', ' ').replace(/ kein(e|en|er|es)? /, (_, e) => e ? ` ein${e} ` : ' ein '));
    case 'plupc': return wrap(q ? main(s.prt[i], sep) + ', bevor das Telefon klingelte' : 'bevor das Telefon klingelte, ' + main(s.prt[i], sep, '', ' ').trim()); case 'futc': return wrap(q ? main(W.pres[i], I, 'morgen um diese Zeit') : main(W.pres[i], I, '', 'morgen um diese Zeit'));
    case 'pres': return wrap(main(s.pres[i], sep)); case 'cont': return wrap(st ? q ? main(s.pres[i], sep, 'im Moment') : main(s.pres[i], sep, '', 'im Moment') : main(s.pres[i], sep, 'gerade'));
    case 'past': return own !== 'perf' && own2 ? wrap(main(s.prt[i], sep, '', 'gestern')) : wrap(main(hv.pres[i], P, '', 'gestern'));
    case 'story': return wrap(q ? main(s.prt[i], sep, 'an jenem Tag') : main(s.prt[i], sep, '', 'an jenem Tag')); case 'impf': return wrap(main(s.prt[i], sep, '', 'früher'));
    case 'pcont': return wrap(main(s.prt[i], sep, st ? '' : 'gerade') + ', als das Telefon klingelte'); case 'perf': return wrap(main(hv.pres[i], P, already)); case 'plup': return wrap(main(hv.prt[i], P, already));
    case 'late': return wrap(main(s.pres[i], sep, '', 'in letzter Zeit')); case 'near': return wrap(main(W.pres[i], I)); case 'fut': return wrap(main(W.pres[i], I, '', 'morgen'));
    case 'futp': if (modal) return wrap(q ? join(W.pres[i], S, 'bis dahin', already, neg && 'nicht', 'haben', obj, c.rest) : join('bis dahin', W.pres[i], S, already, neg && 'nicht', 'haben', obj, c.rest)); return wrap(q ? main(W.pres[i], `${P} ${c.sein ? 'sein' : 'haben'}`, 'bis dahin ' + already) : main(W.pres[i], modal ? `${P} haben` : `${P} ${c.sein ? 'sein' : 'haben'}`, already, 'bis dahin'));
    case 'cond': { const x = own2 && own !== 'wuerde' || own === 'k2' ? [s.k2[i], sep] : [W.k2[i], I]; return wrap(q ? main(...x, 'in dem Fall') : main(...x, '', 'in dem Fall')); } case 'condp': return wrap(q ? main(hv.k2[i], P, 'in dem Fall') : main(hv.k2[i], P, '', 'in dem Fall'));
    case 'subj': return wrap((q ? 'ist es' : 'es ist') + ' wichtig, dass ' + sub(sf('pres'), '')); case 'subp': return wrap((q ? 'ist es' : 'es ist') + ' gut, dass ' + sub(hv.pres[i], P)); case 'subl': return wrap((q ? 'war es' : 'es war') + ' wichtig, dass ' + sub(sf('prt'), ''));
    case 'subi': return wrap((q ? 'wäre es' : 'es wäre') + ' gut, wenn ' + (own === 'k2' || own2 ? sub(sf('k2'), '') : sub(W.k2[i], I)));
    case 'subpp': return wrap((q ? 'wäre es' : 'es wäre') + ' besser gewesen, wenn ' + sub(hv.k2[i], P)); case 'pinf': return wrap((q ? 'ist es' : 'es ist') + ' besser, wenn ' + sub(sf('pres'), ''));
    case 'when': return q ? wrap(`sagst du ${B} Bescheid, wenn ` + sub(sf('pres'), '')) : wrap(`sag ${B} Bescheid, wenn ` + sub(sf('pres'), ''));
    case 'rep': return own === 'k1' ? wrap((q ? 'sagt man' : 'man sagt') + ', ' + join(S, s.k1[i], R, M(), sep)) : wrap((q ? 'sagt man' : 'man sagt') + ', dass ' + sub(sf('pres'), ''));
    case 'imp': { if (v.it || v.su) return ''; const k = { '2s': 0, '2p': 1, '1p': 2, '2u': 3 }[who] ?? 0; if (s.imp[k] === '-') return ''; const rr = c.refl ? (c.dat ? w('dir euch uns sich') : w('dich euch uns sich'))[k] : '';
      if (q) return tidy(join(['Kannst du', 'Könnt ihr', 'Können wir', 'Können Sie'][k], rr, 'bitte', mid(obj, false), I, tail) + '?');
      return tidy(cap(join(s.imp[k], k === 2 ? 'wir' : k === 3 ? 'Sie' : '', rr, mid(obj, neg), sep, tail)) + '!'); }
    case 'pass': case 'passp': case 'passf': { if (!v.p) return ''; const sj = v.s || obj.replace(/^den /, 'der ').replace(/^einen /, 'ein ').replace(/^diesen /, 'dieser '), n = /^ein/.test(sj) && neg ? '' : neg ? 'nicht' : '', x = /^ein/.test(sj) && neg ? 'k' + sj : sj, f = (slot === 'passp' ? W.prt : W.pres)[v.p.includes('p') ? 5 : 2], t = slot === 'pass' ? '' : slot === 'passf' ? 'morgen' : 'gestern', e = join(P, slot === 'passf' && 'werden');
      return own === 'form' ? join(f, e) : wrap(q ? join(f, x, t, n, e) : t ? join(t, f, x, n, e) : join(x, f, n, e)); }
  }
  return '';
}
export const passive = ['Präsens', 'Präteritum', 'Futur I'];
/** "gefällt mir": the thing is the subject, the person is in the dative */
export const mine = (v, c, id, who) => c.t[id][2].replace(/^\S+/, x => `${x} ${DP[who]}`);
const DP = { '1s': 'mir', '2s': 'dir', '2u': 'Ihnen', '3m': 'ihm', '3f': 'ihr', '1p': 'uns', '2p': 'euch', '3p': 'ihnen' };
function dative(v, c, slot, who, mode, own) {
  const s = c.raw, D = DP[who], pl = /^(die|diese) \S+(en|er|e|s)$/.test(v.c) && v.pl, i = pl ? 5 : 2, neg = mode === 'n', q = mode === 'q', X = v.c, W = AUX.werden, hv = AUX[c.sein ? 'sein' : 'haben'], sep = c.sep.trim(), wrap = x => tidy(cap(x) + (q ? '?' : '.')), nn = neg ? 'nicht' : '';
  const main = (f, end, adv = '', first = '') => q ? join(f, D, X, adv || first, nn, end) : first ? join(first, f, D, X, adv, nn, end) : join(D, f, X, adv, nn, end), sub = (f, end, adv = '') => join(D, X, adv, nn, end, f), sf = t => c.sep + s[t][i], al = neg ? 'noch' : 'schon';
  switch (slot) {
    case 'pres': return wrap(main(s.pres[i], sep)); case 'cont': return wrap(main(s.pres[i], sep, 'gerade')); case 'past': return own === 'perf' ? wrap(main(hv.pres[i], s.part, '', 'gestern')) : wrap(main(s.prt[i], sep, '', 'gestern')); case 'story': return wrap(main(s.prt[i], sep, '', 'an jenem Tag')); case 'impf': return wrap(main(s.prt[i], sep, '', 'früher'));
    case 'pcont': return wrap(main(s.prt[i], sep, 'gerade') + ', als das Telefon klingelte'); case 'perf': return wrap(main(hv.pres[i], s.part, al)); case 'plup': return wrap(main(hv.prt[i], s.part, al)); case 'late': return wrap(main(s.pres[i], sep, '', 'in letzter Zeit'));
    case 'plupc': return wrap(q ? main(s.prt[i], sep) + ', bevor das Telefon klingelte' : 'bevor das Telefon klingelte, ' + main(s.prt[i], sep, '', ' ').trim()); case 'futc': return wrap(main(W.pres[i], c.base, '', 'morgen um diese Zeit'));
    case 'near': return wrap(main(W.pres[i], c.base)); case 'fut': return wrap(main(W.pres[i], c.base, '', 'morgen')); case 'futp': return wrap(main(W.pres[i], `${s.part} ${c.sein ? 'sein' : 'haben'}`, al, 'bis dahin')); case 'cond': return wrap(q ? main(W.k2[i], c.base, 'in dem Fall') : main(W.k2[i], c.base, '', 'in dem Fall')); case 'condp': return wrap(q ? main(hv.k2[i], s.part, 'in dem Fall') : main(hv.k2[i], s.part, '', 'in dem Fall')); case 'ever': return v.st && own !== 'loose' ? '' : wrap(main(hv.pres[i], s.part, neg ? 'noch nie' : 'schon einmal').replace(' nicht ', ' '));
    case 'subj': return wrap((q ? 'ist es' : 'es ist') + ' wichtig, dass ' + sub(sf('pres'), '')); case 'subp': return wrap((q ? 'ist es' : 'es ist') + ' gut, dass ' + sub(hv.pres[i], s.part)); case 'subl': return wrap((q ? 'war es' : 'es war') + ' wichtig, dass ' + sub(sf('prt'), '')); case 'subi': return wrap((q ? 'wäre es' : 'es wäre') + ' gut, wenn ' + (own === 'k2' ? sub(sf('k2'), '') : sub(W.k2[i], c.base)));
    case 'subpp': return wrap((q ? 'wäre es' : 'es wäre') + ' besser gewesen, wenn ' + sub(hv.k2[i], s.part)); case 'pinf': return wrap((q ? 'ist es' : 'es ist') + ' besser, wenn ' + sub(sf('pres'), '')); case 'when': return wrap((q ? 'sagst du mir' : 'sag mir') + ' Bescheid, wenn ' + sub(sf('pres'), ''));
    case 'rep': return own === 'k1' ? wrap((q ? 'sagt man' : 'man sagt') + ', ' + join(D, s.k1[i], X, nn, sep)) : wrap((q ? 'sagt man' : 'man sagt') + ', dass ' + sub(sf('pres'), ''));
  }
  return '';
}
