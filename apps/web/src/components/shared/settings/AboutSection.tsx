import React from "react";

export function AboutSection() {
  return (
    <div className="h-full flex flex-col overflow-hidden animate-fade-in-up">
      <div className="flex-1 overflow-y-auto overflow-x-hidden pr-1">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-primary-700">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-gray-900">Evidentiraj</h3>
              <p className="text-xs text-gray-500 mt-0.5">Istorija izmena i ažuriranja</p>
            </div>
          </div>

          {/* Release v3.1 – Hono refactor + performance */}
          <ReleaseBlock
            badge="Najnovije"
            version="v3.1.1"
            date="15. April 2026"
            isLatest={true}
          >
            <li><strong>Hono backend refaktor</strong> – Celokupni API prebačen sa Express‑a na Hono. Brži odgovori, manji overhead, bolja podrška za Edge runtime i Cloudflare Workers.</li>
            <li><strong>RPC klijent na frontendu</strong> – Uveden end‑to‑end tipizirani RPC klijent (<code>hc</code>) koji koristi iste Zod šeme na obe strane. Nema više ručnog pisanja <code>fetch</code> + <code>res.json()</code> – autokomplet za sve rute i parametre.</li>
            <li><strong>Middleware arhitektura</strong> – Auth, rate‑limiting, validacija i logging su sada Hono middleware‑i, ponovo iskoristivi i testirani izolovano. Vreme odziva smanjeno za ~40% u proseku.</li>
            <li><strong>Optimizacija performansi</strong> – Svi API pozivi sada koriste React Query + RPC, eliminisani su višestruki round‑tripovi. Stranice se renderuju do <strong>60% brže</strong> zbog paralelnog prefetch‑a i shared keša.</li>
            <li><strong>Server‑side caching</strong> – Hono‑ov ugrađeni cache middleware smanjuje broj poziva ka bazi, posebno za često čitane resurse (predmeti, statistike).</li>
            <li><strong>Manji bundle</strong> – Zamena Express‑a sa Hono‑om i uklanjanje nepotrebnih dependencija smanjilo je veličinu server‑side bundle‑a za preko 30%.</li>
            <li><strong>Jednostavnije održavanje</strong> – Sav API kod sada prati uniformnu strukturu: rute definisane sa <code>.get()</code>, <code>.post()</code> uz Zod validaciju i RPC tipove. Dodavanje nove funkcionalnosti traje upola kraće.</li>
          </ReleaseBlock>

          {/* Release v2.5 */}
          <ReleaseBlock version="v2.5" date="April 2026">
            <li><strong>Potpuna refaktorizacija po SOLID principima</strong> – Monolitne komponente dekomponovane u više manjih celina (<code>Layout</code>, <code>StudentStatsTable</code>, <code>StatsPage</code>). Sada je kod lakši za testiranje, održavanje i proširenje.</li>
            <li><strong>Nove komponente za grafikone</strong> – <code>CumulativeAttendanceChart</code> (kumulativni napredak) i <code>AbsenceSpikesChart</code> (grafik odsustva) integrisani u <em>Pregled</em> tab.</li>
            <li><strong>Unifikacija statistika i izveštaja</strong> – Stranica <em>Statistike i izveštaja</em> sada objedinjuje ranije odvojene stranice. Tri glavna taba: <strong>Aktuelna distribucija</strong> (sa podtabovima Pregled, Poređenje, Najuspešniji), <strong>Detalji prisustva</strong> (tabela svih studenata) i <strong>Izveštaji</strong> (nedeljni/mesečni izveštaji).</li>
            <li><strong>Tab „Najuspešniji“</strong> – <code>PerformerTable</code> premešten u poseban tab radi preglednosti.</li>
            <li><strong>Redizajn izveštajnih kartica</strong> – <code>SubjectReportCard</code> dobija dva nova taba: <em>Pregled</em> (KPI, trend bar chart, najlošiji termini) i <em>Rizični studenti</em> (tabela studenata koji su na ivici ili prekoračili prag).</li>
            <li><strong>Ispravka neispravnog uslova za „Rizik“</strong> – U <code>StudentStatsTable</code> ispravljena logika dodele statusa: <em>Rizik</em> sada stvarno dodeljuje studentima koji imaju između <code>prag+1</code> i <code>prag+2</code> izostanka (ranije nikad nije bio dodeljivan).</li>
            <li><strong>Popravljen timer na QR karticama</strong> – Timer više ne resetuje pri navigaciji jer koristi apsolutni timestamp <code>expiresAt</code> umesto lokalnog <code>Date.now()</code>.</li>
            <li><strong>Optimizacija i čišćenje koda</strong> – Uklonjeni neiskorišćeni importi, dodati <code>useMemo</code> i <code>useDeferredValue</code> tamo gde nedostaju. Folder struktura komponenti reorganizovana (<code>charts/</code>, <code>tables/</code>, <code>cards/</code>).</li>
            <li>Svi delovi aplikacije sada rade sa ažuriranim keševima – nakon brisanja ili dodavanja prisustva, sve statistike se osvežavaju bez ručnog refresha.</li>
          </ReleaseBlock>

          {/* Release v2.0 */}
          <ReleaseBlock version="v2.0" date="April 2026">
            <li><strong>Potpuna React Query migracija</strong> – Celokupna aplikacija sada koristi React Query za keširanje, pozadinsko osvežavanje i paralelne zahteve. Nestali su <code>useEffect</code> + <code>useState</code> vodopadi – podaci se učitavaju do 3x brže.</li>
            <li><strong>Trenutna evidencija bodova</strong> – Izmene u tabeli (ćelije, kolone, redovi, uvoz) ažuriraju keš odmah, bez dodatnih round‑trip zahteva. Rad sa bodovnom listom je sada instant.</li>
            <li><strong>Filtriranje bez zaostajanja</strong> – <code>useDeferredValue</code> u svim pretragama (studenti, prisustva, tabele). Tabela bodova pri filtriranju prikazuje <strong>prigušenu (60% opacity)</strong> pozadinu dok se filter ne primeni – interfejs ostaje potpuno odzivan.</li>
            <li><strong>Prefetch na hover</strong> – Prelaskom miša preko kartice predmeta, lista upisanih studenata se unapred učitava. Panel sa spiskom se otvara trenutno, bez loading stanja.</li>
            <li><strong>Notifikacije bez polling‑a</strong> – <code>refetchInterval</code> umesto <code>setInterval</code>, uz optimistično ažuriranje keša pri čitanju. Badge nepročitanih se ažurira bez čekanja na server.</li>
            <li><strong>Statistike i matrice prisustva</strong> – Paralelno izvršavanje upita umesto sekvencijalnog. Izveštaji se učitavaju upola vremena.</li>
            <li><strong>Ispravljeni zastareli podaci</strong> – Nakon ručnog ili grupnog dodavanja/brisanja prisustva, keševi statistika i matrice se automatski invalidiraju – brojke u izveštajima su uvek sveže.</li>
            <li>Sve forme i odgovori rade preko React Query mutacija sa direktnim upisom u keš.</li>
            <li>Stranice sa listama (studenti, prisustva, bodovne tabele) koriste <code>useMemo</code> filtriranje – pretraga ne usporava čak ni kod 1000+ redova.</li>
          </ReleaseBlock>

          {/* Release v1.9.0 */}
          <ReleaseBlock version="v1.9.0" date="April 2026">
            <li><strong>Unapređen panel za prisustvo po terminima</strong> – Redizajniran prikaz prisutnih/odsutnih sa odvojenim tabovima i pretragom</li>
            <li><strong>Grupno dodavanje prisustva</strong> – Prisustvo se evidentira jednim klikom svim odsutnim studentima u okviru izabranog termina</li>
            <li><strong>Brisanje prisustva direktno iz panela</strong> – Brzo uklanjanje evidentiranog prisustva bez otvaranja dodatnih dijaloga</li>
            <li><strong>Filtriranje tabele prisustva po datumu i broju termina</strong> – Lakši pregled evidencije za određene dane ili sesije</li>
            <li><strong>Indikatori učitavanja</strong> – Spinneri tokom dodavanja/brisanja za jasniju povratnu informaciju</li>
            <li>Poboljšana stabilnost i performanse panela za prisustvo</li>
          </ReleaseBlock>

          {/* Release v1.8.2 */}
          <ReleaseBlock version="v1.8.2" date="April 2026">
            <li><strong>Izvoz odgovora forme u PDF i Excel</strong> – Odgovori se sada mogu preuzeti kao PDF dokument ili Excel tabela</li>
            <li><strong>Unapređeno slanje emailova</strong> – Povećana pouzdanost slanja 2FA kodova i notifikacija</li>
            <li><strong>Ispravke prikaza detalja odgovora</strong> – Modal za pregled pojedinačnog odgovora sada ispravno prikazuje višestruke izbore i formatira tekst</li>
            <li>Poboljšana stabilnost učitavanja formi i odgovora</li>
          </ReleaseBlock>

          {/* Release v1.7.0 */}
          <ReleaseBlock version="v1.7.0" date="Mart 2026">
            <li><strong>Provera upisa pri skeniranju</strong> – Student koji nije upisan na predmet ne može evidentirati prisustvo skeniranjem QR koda</li>
            <li><strong>Zaštita notifikacija</strong> – Obaveštenja o izostancima se više ne šalju studentima koji nisu upisani na predmet</li>
            <li><strong>Sortiranje tabele bodova</strong> – Redovi se sortiraju po broju indeksa primarno, a po godini upisa sekundarno (format PR 55/2020)</li>
            <li><strong>Eksport prati sortiranje</strong> – PDF i Excel izvoz tabele bodova čuvaju redosled koji je aktivan u tabeli</li>
            <li>Ispravke stilova zaglavlja kolona u tabeli bodova – ujednačen padding i hover efekat</li>
            <li>Akcije u meniju kolone (izmeni, sakrij, obriši) prikazuju boju samo na tekstu, bez pozadine</li>
          </ReleaseBlock>

          {/* Release v1.6.5 */}
          <ReleaseBlock version="v1.6.5" date="Mart 2026">
            <li><strong>Uslovna logika u formama</strong> – Dinamičko prikazivanje pitanja na osnovu prethodnih odgovora</li>
            <li><strong>Izveštaji o prisustvu unapređeni</strong> – Dodat pregled po danima i filtriranje po grupama</li>
            <li><strong>Poboljšano skeniranje QR koda</strong> – Brže prepoznavanje i stabilniji rad na svim uređajima</li>
            <li><strong>Eksport odgovora u Excel</strong> – Pored PDF‑a, sada dostupan i XLSX format za obradu podataka</li>
            <li><strong>Optimizacija performansi</strong> – Brže učitavanje dugih lista i tabela bodova</li>
            <li>Ispravke manjih grešaka u tamnoj temi i prikazu na mobilnim uređajima</li>
          </ReleaseBlock>

          {/* Release v1.6.0 */}
          <ReleaseBlock version="v1.6.0" date="Mart 2026">
            <li><strong>Dvofaktorska autentifikacija</strong> – Dodat opcioni sloj zaštite pri prijavi na nalog</li>
            <li><strong>Kreiranje formi</strong> – Novi alat za kreiranje prilagođenih upitnika i prikupljanje odgovora</li>
            <li><strong>Javni linkovi</strong> – Forme se mogu deliti putem javnog linka za popunjavanje bez prijave</li>
            <li><strong>Pregled odgovora</strong> – Prikupljeni podaci prikazuju se u preglednoj tabeli sa mogućnošću izvoza</li>
            <li><strong>Izveštaji o studentima</strong> – Poboljšan prikaz indeksa studenata ujednačen sa ostatkom aplikacije</li>
          </ReleaseBlock>

          {/* Release v1.5.0 */}
          <ReleaseBlock version="v1.5.0" date="Mart 2026">
            <li><strong>Poboljšanja za mobilne uređaje</strong> – Podešavanja i meni prilagođeni za bolje korišćenje na manjim ekranima</li>
            <li><strong>Tamna tema</strong> – Dodatno poboljšan kontrast i čitljivost u tamnom režimu</li>
            <li><strong>Animacije</strong> – Glatki prelazi prilikom otvaranja dijaloga i menija</li>
            <li>Ispravke prikaza notifikacija i sortiranja termina</li>
          </ReleaseBlock>

          {/* Release v1.4.0 */}
          <ReleaseBlock version="v1.4.0" date="Mart 2026">
            <li><strong>Novi izgled podešavanja</strong> – Redizajniran dijalog sa preglednijom navigacijom</li>
            <li><strong>Informacije o profilu</strong> – Studenti sada imaju uvid u kompletan profil</li>
            <li><strong>Deaktivacija naloga</strong> – Mogućnost trajnog deaktiviranja sopstvenog naloga</li>
            <li>Ujednačen stil dugmadi kroz celu aplikaciju</li>
          </ReleaseBlock>

          {/* Release v1.3.0 */}
          <ReleaseBlock version="v1.3.0" date="Mart 2026">
            <li><strong>Tabele bodova</strong> – Dinamičke tabele za evidentiranje bodova po kolokvijumima, projektima i aktivnostima</li>
            <li><strong>Izvoz u PDF</strong> – Tabele bodova mogu se izvesti sa sažetkom i statistikom</li>
            <li><strong>Upravljanje asistentima</strong> – Dodavanje i uklanjanje asistenata na predmetu</li>
            <li><strong>Notifikacije</strong> – Pregled nepročitanih poruka i obaveštenja</li>
            <li><strong>Paginacija i pretraga</strong> – Brže snalaženje u dužim listama studenata i sesija</li>
          </ReleaseBlock>

          {/* Release v1.2.0 */}
          <ReleaseBlock version="v1.2.0" date="Februar 2026">
            <li><strong>QR kod skeniranje</strong> – Brza evidencija prisustva skeniranjem QR koda</li>
            <li><strong>Student dashboard</strong> – Pregled prisustva po predmetima sa vizuelnim prikazom</li>
            <li><strong>Statistike</strong> – Grafikoni prisustva, distribucije i trendovi</li>
            <li><strong>Tamna tema</strong> – Podrška za svetli i tamni prikaz aplikacije</li>
            <li>Filteri po datumu i tipu sesije na stranici prisustava</li>
          </ReleaseBlock>

          {/* Release v1.1.0 */}
          <ReleaseBlock version="v1.1.0" date="Januar 2026">
            <li><strong>Prva stabilna verzija</strong> – Inicijalno pokretanje aplikacije Evidentiraj</li>
            <li><strong>Prijava i registracija</strong> – Podrška za studente i asistente</li>
            <li><strong>Upravljanje predmetima</strong> – Kreiranje, uređivanje i arhiviranje predmeta</li>
            <li><strong>Evidencija prisustva</strong> – Termini i praćenje prisustva studenata</li>
            <li><strong>Izveštaji</strong> – Izvoz izveštaja o prisustvu u PDF formatu</li>
            <li><strong>Responsive dizajn</strong> – Prilagođen prikaz na svim uređajima</li>
          </ReleaseBlock>
        </div>
      </div>
    </div>
  );
}

interface ReleaseBlockProps {
  children: React.ReactNode;
  version: string;
  date: string;
  badge?: string;
  isLatest?: boolean;
}

function ReleaseBlock({ children, version, date, badge }: ReleaseBlockProps) {
  return (
    <div className="mb-7 pb-6 border-b border-gray-200 last:border-0 last:mb-0 last:pb-0">
      <div className="flex items-center gap-2.5 mb-3.5 flex-wrap">
        {badge && (
          <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-200">
            {badge}
          </span>
        )}
        <span className="text-sm font-bold font-mono bg-white px-2 py-0.5 rounded-md border border-gray-200 text-gray-900">
          {version}
        </span>
        <span className="text-[11px] text-gray-500 ml-auto">
          {date}
        </span>
      </div>
      <ul className="list-none m-0 p-0 flex flex-col gap-2">
        {React.Children.map(children, (child) => (
          <li className="text-[13px] text-gray-700 pl-5 relative leading-relaxed before:content-['•'] before:absolute before:left-1 before:text-primary-600 before:text-xs">
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
}