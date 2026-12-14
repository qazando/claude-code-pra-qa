// Ilustrações originais em SVG. Cartas sem ilustração aqui usam o emoji de cards.js.

const svg = (body) => `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
const eye = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#111"/>`;
const kernels = Array.from({ length: 15 }, (_, i) =>
  `<circle cx="${43 + (i % 3) * 7}" cy="${47 + Math.floor(i / 3) * 8}" r="3.6" fill="${i % 2 ? '#fde047' : '#facc15'}"/>`).join('');

export const CARD_ART = {
  // Dragão feito de milho, com asas de palha e fumaça de pamonha quentinha.
  'dragao-pamonhao': svg(`
    <rect width="100" height="100" fill="#7c2d12"/><circle cx="50" cy="42" r="38" fill="#ea580c"/>
    <path d="M38 55Q5 48 6 14Q22 20 28 32Q30 18 38 12Q46 30 44 52Z" fill="#84cc16"/><path d="M62 55Q95 48 94 14Q78 20 72 32Q70 18 62 12Q54 30 56 52Z" fill="#84cc16"/>
    <path d="M8 16Q22 34 40 52M38 14Q38 34 42 50M92 16Q78 34 60 52M62 14Q62 34 58 50" stroke="#3f6212" stroke-width="1.5" fill="none"/>
    <path d="M60 84Q84 92 88 74Q92 70 94 76Q92 100 58 94Z" fill="#65a30d"/>
    <ellipse cx="50" cy="64" rx="17" ry="27" fill="#ca8a04"/>${kernels}
    <path d="M50 96Q24 92 30 62Q40 76 50 96Q60 76 70 62Q76 92 50 96Z" fill="#4d7c0f"/>
    <path d="M34 30Q34 16 50 16Q66 16 66 30Q66 46 50 48Q34 46 34 30Z" fill="#eab308"/><path d="M38 19L30 6L46 15ZM62 19L70 6L54 15Z" fill="#fef3c7"/>
    <path d="M36 25L46 28M64 25L54 28" stroke="#713f12" stroke-width="2.5"/>${eye(42, 30)}${eye(58, 30)}
    <path d="M42 39Q50 45 58 39L56 43L53 41L50 44L47 41L44 43Z" fill="#fff"/><circle cx="47" cy="36" r="1" fill="#713f12"/><circle cx="53" cy="36" r="1" fill="#713f12"/>`),

  // Tartaruga gigante que carrega uma catedral no casco.
  'jabuti-catedral': svg(`
    <rect width="100" height="100" fill="#312e81"/><circle cx="76" cy="20" r="10" fill="#fde68a"/><path d="M0 84L100 78V100H0Z" fill="#1e1b4b"/>
    <path d="M30 48V28L36 12L42 28V36L50 24L58 36V28L64 12L70 28V48Z" fill="#cbd5e1"/><path d="M30 28L36 12L42 28ZM58 28L64 12L70 28ZM42 36L50 24L58 36Z" fill="#64748b"/>
    <circle cx="50" cy="39" r="3.5" fill="#f472b6"/><path d="M34 42V34Q36 31 38 34V42ZM62 42V34Q64 31 66 34V42Z" fill="#fbbf24"/>
    <path d="M22 66H34V88H22ZM62 66H74V88H62Z" fill="#65a30d"/><path d="M72 68Q78 50 90 56Q98 62 90 70Q82 74 72 74Z" fill="#84cc16"/>${eye(88, 61, 2.4)}<path d="M86 67Q90 68 93 65" stroke="#3f6212" stroke-width="1.5" fill="none"/>
    <path d="M14 74Q16 44 50 44Q80 44 82 74Z" fill="#92400e"/><path d="M40 50H58L64 64L49 72L34 64ZM18 64L34 64M64 64L80 64M40 50L34 46M58 50L64 46" fill="#b45309" stroke="#451a03" stroke-width="2"/>`),

  // Capivara calma, coroada, dentro da água termal.
  'capivara-imperatriz': svg(`
    <rect width="100" height="100" fill="#0e7490"/><circle cx="50" cy="40" r="32" fill="#f9a8d4"/>
    <path d="M22 100Q18 66 38 56H64Q82 66 78 100Z" fill="#92400e"/><path d="M24 84Q50 70 76 84L78 100H22Z" fill="#7e22ce"/><path d="M24 84Q50 70 76 84" stroke="#fef3c7" stroke-width="5" fill="none"/>
    <ellipse cx="33" cy="30" rx="5" ry="6" fill="#78350f"/><ellipse cx="67" cy="30" rx="5" ry="6" fill="#78350f"/><rect x="30" y="27" width="40" height="42" rx="15" fill="#b45309"/>
    <rect x="35" y="48" width="30" height="20" rx="9" fill="#92400e"/><ellipse cx="45" cy="53" rx="2" ry="3" fill="#1c1917"/><ellipse cx="55" cy="53" rx="2" ry="3" fill="#1c1917"/><path d="M44 62Q50 65 56 62" stroke="#1c1917" stroke-width="2" fill="none"/>
    <path d="M35 42Q39 45 43 42M57 42Q61 45 65 42" stroke="#1c1917" stroke-width="2.5" fill="none"/>
    <path d="M34 28L30 10L42 19L50 6L58 19L70 10L66 28Z" fill="#fbbf24"/><circle cx="50" cy="21" r="3" fill="#ef4444"/><circle cx="40" cy="23" r="2" fill="#22d3ee"/><circle cx="60" cy="23" r="2" fill="#22d3ee"/>
    <path d="M0 88Q12 82 25 88T50 88T75 88T100 88V100H0Z" fill="#22d3ee" opacity=".85"/>`),

  // Onça desenhada em luz de letreiro.
  'onca-neon': svg(`
    <rect width="100" height="100" fill="#0f0720"/><path d="M0 70H12V40H24V62H34V30H46V70H60V36H72V58H84V44H100V100H0Z" fill="#1e1b4b"/>
    <g fill="none" stroke="#e879f9" stroke-width="3" stroke-linejoin="round"><path d="M24 40L22 18L38 26Q50 22 62 26L78 18L76 40Q84 62 66 76Q50 88 34 76Q16 62 24 40Z" fill="#2e1065"/><path d="M42 62L50 68L58 62M50 68V73M38 74Q50 82 62 74"/></g>
    <path d="M31 44L44 50L33 53ZM69 44L56 50L67 53Z" fill="#a3e635"/><path d="M44 58H56L50 65Z" fill="#22d3ee"/>
    <g fill="none" stroke="#22d3ee" stroke-width="2.2"><circle cx="50" cy="33" r="3.5"/><circle cx="39" cy="35" r="2.5"/><circle cx="61" cy="35" r="2.5"/><circle cx="29" cy="62" r="2.5"/><circle cx="71" cy="62" r="2.5"/><path d="M34 64L14 60M34 69L14 72M66 64L86 60M66 69L86 72"/></g>`),

  // Tatu com corpo de bigorna.
  'tatu-bigorna': svg(`
    <rect width="100" height="100" fill="#451a03"/><circle cx="50" cy="66" r="36" fill="#c2410c"/><path d="M10 88H90V100H10Z" fill="#292524"/>
    <path d="M24 88L34 70H66L76 88Z" fill="#475569"/><path d="M76 56Q94 58 96 74" stroke="#78716c" stroke-width="5" fill="none"/>
    <path d="M22 66Q22 28 52 28Q80 28 80 66Z" fill="#94a3b8"/><path d="M36 33Q31 48 33 66M47 28Q44 48 45 66M58 28Q60 48 57 66M69 34Q73 48 69 66" stroke="#334155" stroke-width="3" fill="none"/>
    <path d="M30 48Q12 46 4 66Q18 72 32 66Z" fill="#a8a29e"/><path d="M24 49L22 36L32 46Z" fill="#78716c"/>${eye(19, 57, 2.6)}<circle cx="5" cy="66" r="2.2" fill="#1c1917"/>
    <path d="M62 18L66 8M72 22L80 14M52 16L50 5" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>`),

  // Tucano que voa puxando um raio.
  'tucano-trovoada': svg(`
    <rect width="100" height="100" fill="#134e4a"/><path d="M0 22Q14 8 28 18Q44 4 58 18Q78 8 100 24V0H0Z" fill="#475569"/><path d="M78 20L62 48H74L60 78L92 42H79L92 20Z" fill="#fde047"/>
    <path d="M48 58Q74 60 86 88Q62 88 44 76Z" fill="#111827"/><path d="M58 76L76 98L64 98L50 82Z" fill="#dc2626"/><ellipse cx="46" cy="60" rx="18" ry="24" fill="#111827"/><path d="M32 52Q32 72 44 76Q52 62 46 46Z" fill="#fef9c3"/>
    <circle cx="44" cy="38" r="15" fill="#111827"/><circle cx="41" cy="36" r="7" fill="#38bdf8"/>${eye(41, 36, 4)}
    <path d="M34 30Q8 24 4 50Q8 56 12 50Q20 44 34 46Z" fill="#f97316"/><path d="M4 50Q8 56 12 50Q11 44 7 39Z" fill="#1c1917"/><path d="M10 47Q20 38 34 39" stroke="#9a3412" stroke-width="2" fill="none"/>`),

  // Boto de casaca regendo as ondas.
  'boto-maestro': svg(`
    <rect width="100" height="100" fill="#1e3a8a"/><circle cx="26" cy="24" r="13" fill="#fef3c7"/>
    <path d="M32 100Q26 62 42 42Q58 24 70 36Q80 60 70 100Z" fill="#f472b6"/><path d="M34 100Q30 78 38 62L52 78L70 60Q76 82 70 100Z" fill="#111827"/><path d="M42 62L53 76L64 60L60 56H46Z" fill="#fff"/><path d="M46 61L53 65L46 69ZM60 61L53 65L60 69Z" fill="#ef4444"/>
    <path d="M62 40Q78 42 92 50Q78 56 60 52Z" fill="#f9a8d4"/><path d="M64 49Q76 51 88 50" stroke="#9d174d" stroke-width="1.5" fill="none"/>${eye(60, 41, 2.8)}
    <path d="M42 31H72V27H65L63 12H46L48 27H42Z" fill="#f5f5f4"/><path d="M48 24H65" stroke="#7c3aed" stroke-width="3"/>
    <path d="M38 70Q24 66 18 54" stroke="#f472b6" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M18 54L8 36" stroke="#fef3c7" stroke-width="2.5"/>
    <path d="M0 86Q12 76 25 86T50 86T75 86T100 86V100H0Z" fill="#38bdf8"/><path d="M84 18V32M84 18L94 15V29" stroke="#a5f3fc" stroke-width="2" fill="none"/><circle cx="81" cy="32" r="3" fill="#a5f3fc"/><circle cx="91" cy="29" r="3" fill="#a5f3fc"/>`),

  // Bule esmaltado possuído por um espírito cafeinado.
  'bule-assombrado': svg(`
    <rect width="100" height="100" fill="#3b0764"/><path d="M0 84H100V100H0Z" fill="#78350f"/>
    <path d="M46 24Q36 14 46 6M56 24Q66 14 54 4" stroke="#d8b4fe" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M70 42Q92 40 88 60Q84 74 70 72" stroke="#1d4ed8" stroke-width="6" fill="none"/><path d="M34 62Q18 58 14 36L22 34Q26 48 38 48Z" fill="#2563eb"/>
    <path d="M36 34H66L76 84H26Z" fill="#3b82f6"/><path d="M34 34Q51 22 68 34Z" fill="#1d4ed8"/><circle cx="51" cy="25" r="3.5" fill="#fbbf24"/>
    <path d="M36 48L47 53L37 58ZM66 48L55 53L65 58Z" fill="#fde047"/><path d="M36 66Q51 80 66 66L62 72L57 70L51 76L45 70L40 72Z" fill="#1c1917"/><g fill="#dbeafe"><circle cx="40" cy="41" r="1.5"/><circle cx="60" cy="42" r="1.5"/><circle cx="34" cy="78" r="1.5"/><circle cx="68" cy="77" r="1.5"/></g>`),

  'cafezinho-turbo': svg(`
    <rect width="100" height="100" fill="#115e59"/><g stroke="#5eead4" stroke-width="3"><path d="M50 50L50 0M50 50L92 8M50 50L100 50M50 50L8 8M50 50L0 50"/></g>
    <ellipse cx="48" cy="82" rx="34" ry="7" fill="#e7e5e4"/><path d="M70 48Q90 46 86 60Q82 70 66 68" stroke="#fff" stroke-width="5" fill="none"/><path d="M24 42H72Q72 78 48 80Q24 78 24 42Z" fill="#fff"/><ellipse cx="48" cy="42" rx="24" ry="6" fill="#451a03"/>
    <path d="M52 46L38 62H47L43 75L59 58H50Z" fill="#f59e0b"/><path d="M38 32Q32 24 39 16M49 30Q43 20 51 10M60 32Q54 24 61 16" stroke="#fef3c7" stroke-width="3" stroke-linecap="round" fill="none"/>`),

  'rede-preguica': svg(`
    <rect width="100" height="100" fill="#f97316"/><circle cx="50" cy="42" r="20" fill="#fde047"/><path d="M0 76Q50 66 100 76V100H0Z" fill="#a16207"/>
    <path d="M12 92Q18 50 10 14M88 92Q82 50 90 14" stroke="#78350f" stroke-width="6" fill="none"/><path d="M10 16Q-4 12 0 26M10 16Q20 2 30 14M10 16Q10 2 0 4M90 16Q104 12 100 26M90 16Q80 2 70 14M90 16Q90 2 100 4" stroke="#166534" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M14 38L26 50M86 38L74 50" stroke="#fef3c7" stroke-width="2"/><path d="M24 48Q50 62 76 48Q72 82 50 82Q28 82 24 48Z" fill="#c026d3"/><path d="M28 60Q50 73 72 60M33 70Q50 80 67 70" stroke="#fde68a" stroke-width="3" fill="none"/>
    <path d="M62 54L80 28" stroke="#cbd5e1" stroke-width="4"/><path d="M60 46L70 54" stroke="#78350f" stroke-width="4"/><path d="M36 42H44L36 50H44M48 30H54L48 36H54" stroke="#fff" stroke-width="2.2" fill="none"/>`),
};
