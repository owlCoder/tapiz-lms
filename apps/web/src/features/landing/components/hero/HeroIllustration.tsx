const PAPER = "#ffffff";
const INK = "#1b1712";
const MUTED = "#7b828d";
const WASH = "#edf5ff";

/*
 * One continuous product story rather than several independent decorations:
 * Tapiz Docs writes a lesson, Tapiz Decks turns it into a visual explanation,
 * Tapiz Forms collects an answer, and Tapiz Insights closes the loop.
 *
 * The scenes and the timeline are animated entirely in effects.css. Keeping
 * the SVG declarative avoids a timer/state-driven React render loop and gives
 * prefers-reduced-motion users a complete, static overview.
 */
export function HeroIllustration() {
  return (
    <svg
      className="lp-hero-illustration"
      viewBox="0 0 520 410"
      fill="none"
      role="img"
      aria-label="Tok rada kroz Tapiz Docs, Tapiz Decks, Tapiz Forms i Tapiz Insights"
    >
      {/* soft offset sheets make the workspace feel like a living document stack */}
      <rect x="66" y="55" width="408" height="284" rx="18" fill="var(--lp-rust)" opacity=".12" transform="rotate(2 270 197)" />
      <rect x="45" y="65" width="430" height="286" rx="18" fill={PAPER} stroke={INK} strokeWidth="3" />

      {/* shared product window chrome */}
      <path d="M45 83c0-10 8-18 18-18h394c10 0 18 8 18 18v28H45V83Z" fill={WASH} />
      <path d="M45 111h430" stroke={INK} strokeWidth="2.5" />
      <circle cx="67" cy="88" r="4" fill="var(--lp-rust)" />
      <circle cx="82" cy="88" r="4" fill={INK} opacity=".28" />
      <circle cx="97" cy="88" r="4" fill={INK} opacity=".14" />

      {/* Docs */}
      <g className="lp-hero-scene lp-hero-scene-docs">
        <g className="lp-hero-product-mark">
          <rect x="65" y="127" width="30" height="30" rx="8" fill="var(--lp-rust)" />
          <path d="M75 135h8l5 5v10H75V135Z" stroke={PAPER} strokeWidth="2" strokeLinejoin="round" />
          <path d="M83 135v5h5" stroke={PAPER} strokeWidth="2" strokeLinejoin="round" />
        </g>
        <text x="105" y="149" fill={INK} fontFamily="Inter, sans-serif" fontSize="15" fontWeight="700">Tapiz Docs</text>
        <text x="327" y="146" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="8" fontWeight="700">SAČUVANO</text>
        <circle cx="382" cy="142" r="10" fill="#ffd6a5" stroke={PAPER} strokeWidth="2" />
        <circle cx="397" cy="142" r="10" fill="#c5e5d5" stroke={PAPER} strokeWidth="2" />
        <rect x="414" y="131" width="41" height="22" rx="7" fill="var(--lp-rust)" />
        <text x="434.5" y="146" textAnchor="middle" fill={PAPER} fontFamily="Inter, sans-serif" fontSize="8" fontWeight="700">Podeli</text>

        {/* formatting toolbar */}
        <rect x="65" y="164" width="390" height="25" rx="7" fill={WASH} />
        <rect x="73" y="170" width="56" height="13" rx="4" fill={PAPER} />
        <text x="80" y="180" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="600">Normalan tekst</text>
        <text x="142" y="181" fill={INK} fontFamily="Fraunces, serif" fontSize="11" fontWeight="700">B</text>
        <text x="159" y="181" fill={INK} fontFamily="Fraunces, serif" fontSize="11" fontStyle="italic">I</text>
        <path d="M177 173h10M177 177h10M177 181h7" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
        <path d="M203 172v10m-4-5h8M219 173h12m-12 4h9m-9 4h12" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
        <circle cx="431" cy="176.5" r="6" fill={PAPER} />
        <path d="M429 176.5h4M431 174.5v4" stroke="var(--lp-rust)" strokeWidth="1.5" strokeLinecap="round" />
        <text x="441" y="180" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7">Dodaj</text>

        {/* document outline */}
        <rect x="65" y="196" width="76" height="127" rx="8" fill={WASH} />
        <text x="75" y="211" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">SADRŽAJ</text>
        <rect x="73" y="219" width="59" height="20" rx="5" fill="var(--lp-rust)" opacity=".14" />
        <circle cx="81" cy="229" r="3.5" fill="var(--lp-rust)" />
        <text x="89" y="232" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">Uvod</text>
        <circle cx="81" cy="250" r="3.5" fill={INK} opacity=".18" />
        <text x="89" y="253" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7">Primeri</text>
        <circle cx="81" cy="271" r="3.5" fill={INK} opacity=".18" />
        <text x="89" y="274" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7">Zadatak</text>
        <circle cx="81" cy="292" r="3.5" fill={INK} opacity=".18" />
        <text x="89" y="295" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7">Zaključak</text>
        <rect x="74" y="306" width="47" height="5" rx="2.5" fill={INK} opacity=".08" />

        {/* editable page */}
        <rect x="149" y="196" width="219" height="127" rx="7" fill={PAPER} stroke={INK} strokeOpacity=".12" />
        <text x="163" y="211" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">UVOD U STATISTIKU · LEKCIJA 04</text>
        <rect x="163" y="219" width="170" height="13" rx="4" fill={INK} opacity=".08" />
        <rect className="lp-hero-doc-title" x="163" y="219" width="142" height="13" rx="4" fill={INK} />
        <g className="lp-hero-doc-lines" fill={INK} opacity=".48">
          <rect x="163" y="242" width="183" height="4.5" rx="2.25" />
          <rect x="163" y="254" width="167" height="4.5" rx="2.25" />
          <rect x="163" y="266" width="178" height="4.5" rx="2.25" />
          <rect x="163" y="278" width="112" height="4.5" rx="2.25" />
        </g>
        <rect x="163" y="291" width="190" height="22" rx="5" fill={WASH} />
        <rect x="171" y="298" width="36" height="7" rx="3.5" fill="var(--lp-rust)" opacity=".55" />
        <rect x="213" y="298" width="89" height="4" rx="2" fill={INK} opacity=".22" />
        <rect x="213" y="306" width="112" height="4" rx="2" fill={INK} opacity=".12" />

        {/* comments/activity rail */}
        <rect x="376" y="196" width="79" height="127" rx="8" fill={WASH} />
        <text x="386" y="211" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">SARADNJA</text>
        <circle cx="389" cy="226" r="7" fill="#ffd6a5" />
        <rect x="400" y="221" width="42" height="4" rx="2" fill={INK} opacity=".35" />
        <rect x="400" y="229" width="32" height="3" rx="1.5" fill={INK} opacity=".13" />
        <circle cx="389" cy="250" r="7" fill="#c5e5d5" />
        <rect x="400" y="245" width="38" height="4" rx="2" fill={INK} opacity=".35" />
        <rect x="400" y="253" width="45" height="3" rx="1.5" fill={INK} opacity=".13" />
        <path d="M386 270h59" stroke={INK} strokeOpacity=".1" />
        <g className="lp-hero-doc-callout">
          <rect x="384" y="280" width="63" height="31" rx="7" fill="var(--lp-rust)" opacity=".14" />
          <circle cx="396" cy="295.5" r="6" fill="var(--lp-rust)" />
          <path d="m393 295.5 2 2 4-4.5" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="406" y="293" fill={INK} fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="700">Spremno</text>
          <text x="406" y="301" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5.5">za objavu</text>
        </g>
        <rect className="lp-hero-type-cursor" x="285" y="276" width="2" height="9" rx="1" fill="var(--lp-rust)" />
      </g>

      {/* Decks */}
      <g className="lp-hero-scene lp-hero-scene-decks">
        <g className="lp-hero-product-mark">
          <rect x="65" y="127" width="30" height="30" rx="8" fill="var(--lp-rust)" />
          <rect x="73" y="135" width="14" height="13" rx="2" stroke={PAPER} strokeWidth="2" />
          <path d="M76 143l3-3 2.5 2 3.5-4" stroke={PAPER} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <text x="105" y="149" fill={INK} fontFamily="Inter, sans-serif" fontSize="15" fontWeight="700">Tapiz Decks</text>
        <text x="304" y="146" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="8" fontWeight="700">12 SLAJDOVA</text>
        <circle cx="382" cy="142" r="10" fill="#c5e5d5" stroke={PAPER} strokeWidth="2" />
        <rect x="400" y="131" width="55" height="22" rx="7" fill="var(--lp-rust)" />
        <path d="m409 137 8 5-8 5v-10Z" fill={PAPER} />
        <text x="423" y="146" fill={PAPER} fontFamily="Inter, sans-serif" fontSize="8" fontWeight="700">Prikaži</text>

        {/* deck toolbar */}
        <rect x="65" y="164" width="390" height="24" rx="7" fill={WASH} />
        <path d="M76 171v10m-5-5h10M91 172h12m-12 4h9m-9 4h12" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
        <rect x="115" y="170" width="16" height="12" rx="3" fill={PAPER} stroke={INK} strokeOpacity=".2" />
        <circle cx="123" cy="176" r="3" fill="var(--lp-rust)" opacity=".65" />
        <path d="m143 180 4-7 4 7m-6-3h4M165 172h10v8h-10zM189 172h12m-12 4h12m-12 4h8" stroke={INK} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />
        <rect x="378" y="169" width="67" height="14" rx="5" fill={PAPER} />
        <text x="411.5" y="179" textAnchor="middle" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="600">Tema · Ocean</text>

        {/* slide thumbnails */}
        <rect x="65" y="195" width="67" height="128" rx="8" fill={WASH} />
        <text x="73" y="207" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">SLAJDOVI</text>
        <rect x="73" y="213" width="51" height="28" rx="4" fill={PAPER} stroke="var(--lp-rust)" strokeWidth="2" />
        <rect x="78" y="218" width="19" height="3" rx="1.5" fill={INK} />
        <rect x="78" y="225" width="12" height="2" rx="1" fill={INK} opacity=".2" />
        <rect x="101" y="221" width="5" height="13" rx="1.5" fill="var(--lp-rust)" />
        <rect x="109" y="226" width="5" height="8" rx="1.5" fill="var(--lp-rust)" opacity=".65" />
        <text x="68" y="230" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">1</text>
        <rect x="73" y="248" width="51" height="28" rx="4" fill={PAPER} stroke={INK} strokeOpacity=".12" />
        <rect x="78" y="253" width="26" height="3" rx="1.5" fill={INK} opacity=".3" />
        <circle cx="99" cy="266" r="6" fill="var(--lp-rust)" opacity=".3" />
        <path d="m94 266 4 3 6-7" stroke="var(--lp-rust)" strokeWidth="1.5" />
        <text x="68" y="265" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">2</text>
        <rect x="73" y="283" width="51" height="28" rx="4" fill={PAPER} stroke={INK} strokeOpacity=".12" />
        <rect x="78" y="288" width="25" height="3" rx="1.5" fill={INK} opacity=".3" />
        <rect x="78" y="296" width="38" height="2" rx="1" fill={INK} opacity=".12" />
        <rect x="78" y="302" width="31" height="2" rx="1" fill={INK} opacity=".12" />
        <text x="68" y="300" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">3</text>

        {/* active slide canvas */}
        <rect x="140" y="195" width="232" height="128" rx="8" fill={WASH} />
        <text x="153" y="213" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">REZULTATI NAKON 4. NEDELJE</text>
        <rect x="153" y="220" width="84" height="8" rx="4" fill={INK} />
        <rect x="153" y="234" width="61" height="4" rx="2" fill={INK} opacity=".25" />
        <rect x="153" y="247" width="63" height="45" rx="6" fill={PAPER} />
        <text x="161" y="259" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5.5" fontWeight="700">PROSEK GRUPE</text>
        <text x="161" y="280" fill={INK} fontFamily="Fraunces, serif" fontSize="19" fontWeight="700">8.7</text>
        <path d="m192 276 6-7 5 4 6-10" stroke="var(--lp-rust)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M231 301V239M231 301h126" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M231 281h126M231 261h126M231 241h126" stroke={INK} strokeWidth="1" opacity=".08" />
        <g className="lp-hero-deck-bars" fill="var(--lp-rust)">
          <rect x="243" y="277" width="14" height="24" rx="3" />
          <rect x="270" y="261" width="14" height="40" rx="3" />
          <rect x="297" y="269" width="14" height="32" rx="3" />
          <rect x="324" y="249" width="14" height="52" rx="3" />
        </g>
        <path className="lp-hero-deck-trend" d="m243 269 34-21 30 7 31-24" stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle className="lp-hero-deck-dot" cx="338" cy="231" r="4.5" fill="var(--lp-rust)" />
        <rect x="151" y="303" width="63" height="11" rx="5.5" fill="var(--lp-rust)" opacity=".12" />
        <text x="182.5" y="311" textAnchor="middle" fill="var(--lp-rust)" fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">+18% napredak</text>

        {/* properties panel */}
        <rect x="380" y="195" width="75" height="128" rx="8" fill={WASH} />
        <text x="390" y="209" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">DIZAJN</text>
        <text x="390" y="225" fill={INK} fontFamily="Inter, sans-serif" fontSize="6">Raspored</text>
        <rect x="390" y="231" width="55" height="22" rx="4" fill={PAPER} stroke="var(--lp-rust)" strokeWidth="1.5" />
        <rect x="395" y="236" width="20" height="3" rx="1.5" fill={INK} opacity=".4" />
        <rect x="395" y="243" width="10" height="5" rx="1" fill="var(--lp-rust)" opacity=".5" />
        <rect x="409" y="243" width="30" height="5" rx="1" fill={INK} opacity=".1" />
        <text x="390" y="269" fill={INK} fontFamily="Inter, sans-serif" fontSize="6">Boje</text>
        <circle cx="396" cy="281" r="5" fill="var(--lp-rust)" />
        <circle cx="412" cy="281" r="5" fill="#1b1712" />
        <circle cx="428" cy="281" r="5" fill="#c5e5d5" />
        <path d="M390 296h55" stroke={INK} strokeOpacity=".1" />
        <rect x="390" y="305" width="41" height="8" rx="4" fill={PAPER} />
        <text x="410.5" y="311" textAnchor="middle" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5.5">Animacija</text>
      </g>

      {/* Forms */}
      <g className="lp-hero-scene lp-hero-scene-forms">
        <g className="lp-hero-product-mark">
          <rect x="65" y="127" width="30" height="30" rx="8" fill="var(--lp-rust)" />
          <path d="M74 136h12M74 142h12M74 148h7" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
        </g>
        <text x="105" y="149" fill={INK} fontFamily="Inter, sans-serif" fontSize="15" fontWeight="700">Tapiz Forms</text>
        <rect x="324" y="132" width="52" height="19" rx="6" fill={WASH} />
        <circle cx="334" cy="141.5" r="3.5" fill="#45a66b" />
        <text x="342" y="145" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">Aktivno</text>
        <circle cx="390" cy="142" r="10" fill="#ffd6a5" stroke={PAPER} strokeWidth="2" />
        <rect x="407" y="131" width="48" height="22" rx="7" fill="var(--lp-rust)" />
        <text x="431" y="146" textAnchor="middle" fill={PAPER} fontFamily="Inter, sans-serif" fontSize="8" fontWeight="700">Objavi</text>

        {/* form navigation and response summary */}
        <rect x="65" y="164" width="390" height="25" rx="7" fill={WASH} />
        <rect x="72" y="169" width="49" height="15" rx="5" fill={PAPER} />
        <text x="96.5" y="180" textAnchor="middle" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">Pitanja</text>
        <text x="150" y="180" textAnchor="middle" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="600">Odgovori · 126</text>
        <path d="M205 170v13" stroke={INK} strokeOpacity=".12" />
        <text x="218" y="180" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="7">Kviz nakon časa</text>
        <rect x="398" y="170" width="47" height="13" rx="4" fill={PAPER} />
        <text x="421.5" y="179" textAnchor="middle" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6">Pregledaj</text>

        {/* question editor */}
        <rect x="65" y="196" width="275" height="127" rx="9" fill={PAPER} stroke={INK} strokeOpacity=".12" />
        <rect x="65" y="196" width="5" height="127" rx="2.5" fill="var(--lp-rust)" />
        <text x="80" y="212" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="700">PITANJE 2 OD 4 · JEDAN ODGOVOR</text>
        <text x="80" y="230" fill={INK} fontFamily="Inter, sans-serif" fontSize="11.5" fontWeight="700">Kako ocenjuješ današnji čas?</text>
        <g className="lp-hero-form-option lp-hero-form-option-1">
          <rect x="80" y="241" width="245" height="23" rx="6" fill={WASH} />
          <circle cx="93" cy="252.5" r="5" stroke={INK} strokeWidth="1.5" opacity=".45" />
          <text x="105" y="256" fill={INK} fontFamily="Inter, sans-serif" fontSize="7.5" fontWeight="600">Odlično — sve je bilo jasno</text>
        </g>
        <g className="lp-hero-form-option lp-hero-form-option-2">
          <rect x="80" y="270" width="245" height="23" rx="6" fill="var(--lp-rust)" opacity=".14" />
          <rect x="80" y="270" width="245" height="23" rx="6" stroke="var(--lp-rust)" strokeWidth="1.7" />
          <circle cx="93" cy="281.5" r="5" fill="var(--lp-rust)" />
          <circle className="lp-hero-form-radio" cx="93" cy="281.5" r="2.2" fill={PAPER} />
          <text x="105" y="285" fill={INK} fontFamily="Inter, sans-serif" fontSize="7.5" fontWeight="700">Dobro — želim još jedan primer</text>
        </g>
        <rect x="80" y="300" width="120" height="14" rx="5" fill={WASH} />
        <text x="88" y="310" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6">Dodaj opciju ili “Ostalo”</text>
        <g className="lp-hero-form-submit">
          <rect x="226" y="298" width="99" height="17" rx="5.5" fill="var(--lp-rust)" />
          <text x="275.5" y="309.5" textAnchor="middle" fill={PAPER} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">Sačuvaj pitanje</text>
        </g>

        {/* settings and live response rail */}
        <rect x="348" y="196" width="107" height="127" rx="9" fill={WASH} />
        <text x="359" y="211" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="700">PODEŠAVANJA</text>
        <text x="359" y="228" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="600">Obavezno pitanje</text>
        <rect x="426" y="219" width="20" height="11" rx="5.5" fill="var(--lp-rust)" />
        <circle cx="440.5" cy="224.5" r="4" fill={PAPER} />
        <text x="359" y="247" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="600">Bodovi</text>
        <rect x="421" y="238" width="25" height="13" rx="4" fill={PAPER} />
        <text x="433.5" y="247" textAnchor="middle" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6">10</text>
        <path d="M359 260h86" stroke={INK} strokeOpacity=".1" />
        <text x="359" y="276" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6.5" fontWeight="700">NAPREDAK FORME</text>
        <rect x="359" y="284" width="86" height="6" rx="3" fill={INK} opacity=".09" />
        <rect className="lp-hero-form-progress" x="359" y="284" width="56" height="6" rx="3" fill="var(--lp-rust)" />
        <text x="359" y="306" fill={INK} fontFamily="Fraunces, serif" fontSize="15" fontWeight="700">50%</text>
        <text x="399" y="304" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5.5">2 od 4 pitanja</text>
      </g>

      {/* Insights: the fourth step closes the learning loop */}
      <g className="lp-hero-scene lp-hero-scene-insights">
        <g className="lp-hero-product-mark">
          <rect x="65" y="127" width="30" height="30" rx="8" fill="var(--lp-rust)" />
          <path d="M74 148v-6m6 6v-11m6 11v-8" stroke={PAPER} strokeWidth="2.3" strokeLinecap="round" />
        </g>
        <text x="105" y="149" fill={INK} fontFamily="Inter, sans-serif" fontSize="15" fontWeight="700">Tapiz Insights</text>
        <rect x="304" y="132" width="77" height="20" rx="6" fill={WASH} />
        <path d="M314 137v10m-4-5h8" stroke="var(--lp-rust)" strokeWidth="1.5" strokeLinecap="round" />
        <text x="325" y="145.5" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="600">Svi predmeti</text>
        <rect x="388" y="132" width="67" height="20" rx="6" fill={WASH} />
        <text x="421.5" y="145.5" textAnchor="middle" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="600">Ovaj mesec</text>

        {/* compact KPI strip */}
        <rect x="65" y="164" width="91" height="50" rx="8" fill={WASH} />
        <text x="75" y="178" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">ANGAŽOVANJE</text>
        <text className="lp-hero-insight-number" x="75" y="201" fill={INK} fontFamily="Fraunces, serif" fontSize="18" fontWeight="700">84%</text>
        <rect x="118" y="190" width="29" height="13" rx="5" fill="#dff4e8" />
        <text x="132.5" y="199" textAnchor="middle" fill="#287d4d" fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">↑ 12%</text>

        <rect x="163" y="164" width="91" height="50" rx="8" fill={WASH} />
        <text x="173" y="178" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">AKTIVNI</text>
        <text x="173" y="201" fill={INK} fontFamily="Fraunces, serif" fontSize="18" fontWeight="700">126</text>
        <circle cx="235" cy="195" r="9" fill="var(--lp-rust)" opacity=".14" />
        <path d="M231 198c0-4 8-4 8 0m-4-4a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="var(--lp-rust)" strokeWidth="1.4" />

        <rect x="261" y="164" width="91" height="50" rx="8" fill={WASH} />
        <text x="271" y="178" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">PROSEK</text>
        <text x="271" y="201" fill={INK} fontFamily="Fraunces, serif" fontSize="18" fontWeight="700">8.7</text>
        <path d="m316 198 7-8 6 4 10-13" stroke="var(--lp-rust)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        <rect x="359" y="164" width="96" height="50" rx="8" fill={WASH} />
        <text x="369" y="178" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="6" fontWeight="700">ZAVRŠENO</text>
        <text x="369" y="201" fill={INK} fontFamily="Fraunces, serif" fontSize="18" fontWeight="700">91%</text>
        <circle cx="432" cy="191" r="11" stroke={INK} strokeWidth="3" opacity=".1" />
        <path d="M432 180a11 11 0 1 1-8 18" stroke="var(--lp-rust)" strokeWidth="3" strokeLinecap="round" />

        {/* trend report */}
        <rect x="65" y="222" width="248" height="101" rx="9" fill={WASH} />
        <text x="76" y="237" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">Napredak studenata</text>
        <circle cx="217" cy="234" r="3" fill="var(--lp-rust)" />
        <text x="224" y="237" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5.5">Ova grupa</text>
        <circle cx="271" cy="234" r="3" fill={INK} opacity=".2" />
        <text x="278" y="237" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5.5">Prosek</text>
        <path d="M77 308V247M77 308h222" stroke={INK} strokeWidth="1.3" strokeLinecap="round" opacity=".35" />
        <path d="M77 288h222M77 268h222M77 248h222" stroke={INK} strokeWidth="1" opacity=".07" />
        <text x="76" y="318" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">N1</text>
        <text x="128" y="318" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">N2</text>
        <text x="180" y="318" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">N3</text>
        <text x="232" y="318" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">N4</text>
        <text x="284" y="318" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">N5</text>
        <path className="lp-hero-insight-area" d="m82 295 52-17 51 8 52-29 55-15v66H82V295Z" fill="var(--lp-rust)" opacity=".14" />
        <path className="lp-hero-insight-line" d="m82 295 52-17 51 8 52-29 55-15" stroke="var(--lp-rust)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <g className="lp-hero-insight-dots" fill={PAPER} stroke="var(--lp-rust)" strokeWidth="3">
          <circle cx="82" cy="295" r="3.5" />
          <circle cx="134" cy="278" r="3.5" />
          <circle cx="185" cy="286" r="3.5" />
          <circle cx="237" cy="257" r="3.5" />
          <circle cx="292" cy="242" r="3.5" />
        </g>

        {/* distribution + recent activity */}
        <rect x="321" y="222" width="134" height="101" rx="9" fill={WASH} />
        <text x="332" y="237" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="700">Ishodi učenja</text>
        <circle cx="355" cy="267" r="18" stroke={INK} strokeWidth="7" opacity=".08" />
        <circle className="lp-hero-insight-ring" cx="355" cy="267" r="18" stroke="var(--lp-rust)" strokeWidth="7" strokeLinecap="round" strokeDasharray="82 32" transform="rotate(-90 355 267)" />
        <text x="355" y="270" textAnchor="middle" fill={INK} fontFamily="Inter, sans-serif" fontSize="7" fontWeight="800">73%</text>
        <circle cx="387" cy="255" r="3" fill="var(--lp-rust)" />
        <text x="394" y="258" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5.5">Savladano</text>
        <circle cx="387" cy="269" r="3" fill={INK} opacity=".18" />
        <text x="394" y="272" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5.5">U toku</text>
        <path d="M332 292h112" stroke={INK} strokeOpacity=".09" />
        <circle cx="336" cy="304" r="3" fill="#45a66b" />
        <text x="344" y="306.5" fill={INK} fontFamily="Inter, sans-serif" fontSize="5.5" fontWeight="600">12 novih odgovora</text>
        <text x="432" y="306.5" fill={MUTED} fontFamily="Inter, sans-serif" fontSize="5">sada</text>
        <circle cx="336" cy="315" r="3" fill="var(--lp-rust)" />
        <text x="344" y="317.5" fill={INK} fontFamily="Inter, sans-serif" fontSize="5.5" fontWeight="600">Prosek je porastao</text>
      </g>

      {/* timeline — communicates the flow even before the animation starts */}
      <path d="M72 377H448" stroke="var(--lp-muted-2)" strokeWidth="6" strokeLinecap="round" opacity=".25" />
      <path className="lp-hero-flow-progress" d="M72 377H448" stroke="var(--lp-rust)" strokeWidth="6" strokeLinecap="round" />
      {[
        { x: 72, label: "Docs", className: "lp-hero-step-1" },
        { x: 197, label: "Decks", className: "lp-hero-step-2" },
        { x: 323, label: "Forms", className: "lp-hero-step-3" },
        { x: 448, label: "Insights", className: "lp-hero-step-4" },
      ].map((step) => (
        <g className={`lp-hero-flow-step ${step.className}`} key={step.label}>
          <circle cx={step.x} cy="377" r="10" fill="var(--lp-canvas, #101521)" stroke="var(--lp-rust)" strokeWidth="3" />
          <circle className="lp-hero-flow-step-core" cx={step.x} cy="377" r="5" fill="var(--lp-rust)" />
          <text x={step.x} y="402" textAnchor="middle" fill="currentColor" fontFamily="Inter, sans-serif" fontSize="11" fontWeight="700">{step.label}</text>
        </g>
      ))}
    </svg>
  );
}
