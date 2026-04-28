// Settings section displaying app version, changelog, and tech stack info.
import React from "react";

export function AboutSection() {
  return (
    <div className="h-full flex flex-col overflow-hidden animate-fade-in-up">
      <div className="flex-1 overflow-y-auto overflow-x-hidden pr-1">
        <div className="max-w-3xl mx-auto">

          {/* ── v5.1.1 – Najnovije ─────────────────────────────────── */}
          <ReleaseBlock badge="Najnovije" version="v5.1.1" date="28. april 2026.">
            <li>
              <strong>Vodič za nove asistente</strong> – Pri prvoj prijavi na sistem, automatski se otvara vodič koji vas provodi kroz kreiranje predmeta, upis studenata i pokretanje prvog termina. Vodič je dostupan u svakom trenutku putem dugmeta <em>Vodič</em> u meniju.
            </li>
            <li>
              <strong>Komparacija predmeta – brža i preglednija</strong> – Stranica za poređenje dva predmeta sada brže učitava podatke i prikazuje rezultate u jasnijem rasporedu.
            </li>
            <li>
              <strong>Pregled studenta – stabilniji prikaz po predmetima</strong> – Otklonjena su manja vizuelna poskakivanja pri učitavanju prisustva po predmetima.
            </li>
          </ReleaseBlock>

          {/* ── v5.0.3 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v5.0.3" date="26. april 2026.">
            <li>
              <strong>Moderni izbornik tema</strong> – Dodata opcija „Sistemska tema" koja automatski prati podešavanja vašeg uređaja (svetlo/tamno). Izgled teme sada je pregledniji sa minijaturama koje prikazuju sidebar i sadržaj.
            </li>
            <li>
              <strong>Redizajn liste formi</strong> – Forme se sada prikazuju u responzivnoj mreži (1 kolona na mobilnom, 3 kolone na desktopu), što olakšava pregled i upravljanje.
            </li>
            <li>
              <strong>Kreiranje forme direktno ispod zaglavlja</strong> – Nova forma se otvara inline (bez odlaska na posebnu stranicu), a dugme za zatvaranje menja se u „Zatvori". Uređivanje forme i dalje koristi poseban prikaz.
            </li>
            <li>
              <strong>Poboljšan modal sa opcionim X dugmetom</strong> – Komponenta <code>BaseModal</code> sada podržava prop <code>xShown</code> za kontrolu prikaza ikone za zatvaranje.
            </li>
            <li>
              <strong>Unapređenje panela za prisustvo po terminima</strong> – Dodat skeleton loader tokom učitavanja (umesto prethodnog spinnera) i bolji raspored filtera na mobilnim uređajima (datum i termin u istom redu kao dve kolone).
            </li>
            <li>
              <strong>Grafikon trenda odziva smanjen na desktopu</strong> – Visina smanjena sa 128px na 96px za veće ekrane radi boljeg uklapanja u prikaz.
            </li>
            <li>
              <strong>Ispravka ikone za odjavu u skupijenom sidebaru</strong> – Dugme za odjavu sada se nalazi ispod avatar korisnika, a ne pored njega.
            </li>
            <li>
              <strong>Poboljšana tamna tema</strong> – Sitne korekcije kontrasta i boja za bolju čitljivost.
            </li>
          </ReleaseBlock>

          {/* ── v4.0.1 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v4.0.1" date="19. april 2026.">
            <li>
              <strong>Filtriranje statistika po tipu termina</strong> – Na stranici <em>Statistike i izveštaji</em> sada možete odabrati željeni tip termina (Predavanja, Vežbe, Laboratorije) i svi grafikoni, tabele i KPI kartice će se automatski prilagoditi.
            </li>
            <li>
              <strong>Isti filter u Izveštajima (nedeljni/mesečni)</strong> – Izveštaji o predmetima takođe podržavaju filtriranje po tipu termina, što vam omogućava precizniji uvid u odziv po vrstama nastave.
            </li>
            <li>
              <strong>Tip termina prikazan u PDF izveštajima</strong> – Prilikom izvoza evidencije prisustva, dodata je kolona „Tip termina" radi bolje preglednosti.
            </li>
            <li>
              <strong>Pametnije poravnanje kolona u PDF tabelama</strong> – Poslednja kolona sada se automatski širi da popuni preostali prostor, čineći PDF izveštaje preglednijim.
            </li>
            <li>
              <strong>Redizajn izbornika za termin (dva odvojena selektora)</strong> – Prvo birate tip termina, a zatim broj termina – jednostavnije i jasnije.
            </li>
            <li>
              <strong>Ispravke grešaka pri filtriranju statistika</strong> – Rešen problem sa nestajanjem podataka kada se izabere tip termina koji nema nijedan termin.
            </li>
            <li>
              <strong>Unapređenje performansi</strong> – Smanjeno je ponovno renderovanje grafikona prilikom promene filtera.
            </li>
          </ReleaseBlock>

          {/* ── v3.1.1 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v3.1.1" date="15. april 2026.">
            <li>
              <strong>Znatno brži rad aplikacije</strong> – Ceo sistem u pozadini je unapređen tako da se stranice učitavaju i do 60% brže. Promene i prikaz podataka sada su gotovo trenutni.
            </li>
            <li>
              <strong>Pametnije učitavanje podataka</strong> – Statistike i izveštaji se unapred pripremaju dok koristite aplikaciju, tako da nema nepotrebnog čekanja.
            </li>
            <li>
              <strong>Manje opterećenje vašeg uređaja</strong> – Optimizacijom koda smanjili smo količinu podataka koja se prenosi, što znači brži rad čak i na sporijoj internet vezi.
            </li>
            <li>
              <strong>Jednostavnije održavanje</strong> – Iako to ne vidite direktno, promene u pozadini omogućavaju nam da nove funkcije donosimo brže i pouzdanije.
            </li>
          </ReleaseBlock>

          {/* ── v2.5 ───────────────────────────────────────────────── */}
          <ReleaseBlock version="v2.5" date="april 2026.">
            <li>
              <strong>Potpuno reorganizovane statistike i izveštaji</strong> – Sve što vas zanima o uspehu i prisustvu sada je na jednom mestu. Stranica je podeljena na jasne tabove: <em>Aktuelna distribucija</em>, <em>Detalji prisustva</em> i <em>Izveštaji</em>.
            </li>
            <li>
              <strong>Novi grafikoni</strong> – Dodati su kumulativni prikaz napretka i grafik skokova odsustva, kako biste lakše pratili trendove.
            </li>
            <li>
              <strong>Tab „Najuspešniji"</strong> – Sada izdvojen radi preglednosti, tako da brzo možete videti ko prednjači.
            </li>
            <li>
              <strong>Detaljniji izveštaji o predmetima</strong> – Unutar svakog predmeta sada imate dva nova taba: <em>Pregled</em> (ključne brojke i trendovi) i <em>Rizični studenti</em> (spisak studenata koji su blizu ili prešli dozvoljeni broj izostanaka).
            </li>
            <li>
              <strong>Ispravljena logika za oznaku „Rizik"</strong> – Studenti koji su između graničnog i dozvoljenog broja izostanaka sada konačno dobijaju ispravnu oznaku.
            </li>
            <li>
              <strong>Timer na QR karticama više ne nestaje</strong> – Prilikom prelaska na drugu stranicu, odbrojavanje se ne resetuje – uvek vidite tačno preostalo vreme.
            </li>
            <li>
              <strong>Opšte poboljšanje stabilnosti</strong> – Uklonjeni su sitni bagovi i ubrzani pojedini delovi aplikacije.
            </li>
          </ReleaseBlock>

          {/* ── v2.0 ───────────────────────────────────────────────── */}
          <ReleaseBlock version="v2.0" date="april 2026.">
            <li>
              <strong>Munjevito učitavanje podataka</strong> – Aplikacija sada pamti već učitane podatke, tako da se pri ponovnom otvaranju iste stranice podaci prikazuju trenutno. Učitavanje je i do 3 puta brže.
            </li>
            <li>
              <strong>Trenutna evidencija bodova</strong> – Svaka promena u bodovnoj tabeli (dodavanje, izmena, brisanje) odmah se odražava na ekranu – nema osvežavanja stranice.
            </li>
            <li>
              <strong>Pretraga bez usporavanja</strong> – Kada kucate u polje za pretragu, tabela se prilagođava bez trzanja. Za vreme kucanja prikaz je blago prigušen, ali interfejs ostaje potpuno odzivan.
            </li>
            <li>
              <strong>Predviđanje vaših klikova</strong> – Ako zadržite miša preko kartice predmeta, aplikacija će unapred pripremiti spisak studenata – kada kliknete, sve je već spremno.
            </li>
            <li>
              <strong>Notifikacije bez kašnjenja</strong> – Broj nepročitanih obaveštenja ažurira se sam od sebe, bez potrebe za ručnim osvežavanjem.
            </li>
            <li>
              <strong>Sveže brojke u izveštajima</strong> – Nakon svake izmene prisustva, statistike se automatski osvežavaju – više nećete videti stare podatke.
            </li>
          </ReleaseBlock>

          {/* ── v1.9.0 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.9.0" date="april 2026.">
            <li>
              <strong>Redizajniran panel za prisustvo po terminima</strong> – Pregledniji prikaz sa odvojenim tabovima i mogućnošću pretrage studenata.
            </li>
            <li>
              <strong>Grupno evidentiranje prisustva</strong> – Jednim klikom možete dodati prisustvo svim odsutnim studentima u okviru izabranog termina.
            </li>
            <li>
              <strong>Brisanje prisustva direktno iz panela</strong> – Više nije potrebno otvaranje dodatnih dijaloga za brisanje.
            </li>
            <li>
              <strong>Filtriranje tabele prisustva</strong> – Možete prikazati evidenciju samo za određeni dan ili samo za određeni broj termina.
            </li>
            <li>
              <strong>Spinneri pri učitavanju</strong> – Jasnije povratne informacije dok se podaci dodaju ili brišu.
            </li>
          </ReleaseBlock>

          {/* ── v1.8.2 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.8.2" date="april 2026.">
            <li>
              <strong>Izvoz odgovora iz formi u PDF i Excel</strong> – Sada možete preuzeti sve prikupljene odgovore kao PDF dokument ili Excel tabelu.
            </li>
            <li>
              <strong>Pouzdanije slanje emailova</strong> – Poboljšana isporuka 2FA kodova i notifikacija.
            </li>
            <li>
              <strong>Ispravan prikaz odgovora u modalnom prozoru</strong> – Višestruki izbori i formatirani tekst sada se pravilno prikazuju.
            </li>
          </ReleaseBlock>

          {/* ── v1.7.0 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.7.0" date="mart 2026.">
            <li>
              <strong>Provera upisa pri skeniranju QR koda</strong> – Student koji nije upisan na predmet ne može da evidentira prisustvo skeniranjem.
            </li>
            <li>
              <strong>Zaštita od nepotrebnih notifikacija</strong> – Obaveštenja o izostancima više se ne šalju studentima koji nisu upisani na predmet.
            </li>
            <li>
              <strong>Sortiranje tabele bodova</strong> – Redovi se sada sortiraju po broju indeksa (npr. PR 55/2020) i godini upisa.
            </li>
            <li>
              <strong>Eksport prati sortiranje</strong> – Kada izvezete tabelu u PDF ili Excel, redosled redova biće isti kao na ekranu.
            </li>
            <li>
              <strong>Ujednačen izgled zaglavlja kolona</strong> – Popravljeni padding i hover efekat.
            </li>
          </ReleaseBlock>

          {/* ── v1.6.5 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.6.5" date="mart 2026.">
            <li>
              <strong>Uslovna logika u formama</strong> – Pitanja se sada mogu dinamički prikazivati ili skrivati u zavisnosti od prethodnih odgovora.
            </li>
            <li>
              <strong>Unapređeni izveštaji o prisustvu</strong> – Dodat pregled po danima i mogućnost filtriranja po grupama.
            </li>
            <li>
              <strong>Brže i stabilnije skeniranje QR koda</strong> – Poboljšano prepoznavanje na svim uređajima.
            </li>
            <li>
              <strong>Eksport odgovora u Excel</strong> – Pored PDF formata, sada dostupan i XLSX.
            </li>
            <li>
              <strong>Brže učitavanje dugih lista</strong> – Optimizovane tabele bodova i liste studenata.
            </li>
            <li>
              <strong>Ispravke tamne teme</strong> – Bolji kontrast i prikaz na mobilnim uređajima.
            </li>
          </ReleaseBlock>

          {/* ── v1.6.0 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.6.0" date="mart 2026.">
            <li>
              <strong>Dvofaktorska autentifikacija</strong> – Dodatni sloj zaštite pri prijavi – možete ga uključiti u podešavanjima.
            </li>
            <li>
              <strong>Kreiranje prilagođenih formi</strong> – Novi alat za pravljenje upitnika i prikupljanje odgovora.
            </li>
            <li>
              <strong>Javni linkovi za forme</strong> – Forme možete deliti putem linka koji ne zahteva prijavu.
            </li>
            <li>
              <strong>Pregled odgovora</strong> – Svi prikupljeni podaci prikazuju se u tabeli, a možete ih i izvesti.
            </li>
            <li>
              <strong>Ujednačen prikaz indeksa</strong> – Indeksi studenata sada izgledaju isto na svim mestima u aplikaciji.
            </li>
          </ReleaseBlock>

          {/* ── v1.5.0 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.5.0" date="mart 2026.">
            <li>
              <strong>Poboljšan rad na mobilnim uređajima</strong> – Podešavanja i meni prilagođeni za manje ekrane.
            </li>
            <li>
              <strong>Tamna tema – poboljšanja</strong> – Bolji kontrast i čitljivost.
            </li>
            <li>
              <strong>Glatke animacije</strong> – Prelazi pri otvaranju dijaloga i menija su sada fluidniji.
            </li>
            <li>Ispravke prikaza notifikacija i sortiranja termina.</li>
          </ReleaseBlock>

          {/* ── v1.4.0 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.4.0" date="mart 2026.">
            <li>
              <strong>Redizajn dijaloga za podešavanja</strong> – Preglednija navigacija i jasniji raspored opcija.
            </li>
            <li>
              <strong>Pregled profila za studente</strong> – Sada možete videti sve podatke svog profila na jednom mestu.
            </li>
            <li>
              <strong>Deaktivacija naloga</strong> – Ukoliko želite, možete trajno deaktivirati svoj nalog.
            </li>
            <li>Ujednačen stil svih dugmadi u aplikaciji.</li>
          </ReleaseBlock>

          {/* ── v1.3.0 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.3.0" date="mart 2026.">
            <li>
              <strong>Tabele bodova</strong> – Dinamičke tabele za evidentiranje bodova po kolokvijumima, projektima i aktivnostima.
            </li>
            <li>
              <strong>Izvoz tabela u PDF</strong> – Uz sažetak i statistiku.
            </li>
            <li>
              <strong>Upravljanje asistentima</strong> – Mogućnost dodavanja i uklanjanja asistenata na predmetu.
            </li>
            <li>
              <strong>Pregled notifikacija</strong> – Sva obaveštenja i nepročitane poruke na jednom mestu.
            </li>
            <li>
              <strong>Paginacija i pretraga</strong> – Lakše snalaženje u dugim listama studenata i termina.
            </li>
          </ReleaseBlock>

          {/* ── v1.2.0 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.2.0" date="februar 2026.">
            <li>
              <strong>QR kod skeniranje</strong> – Brza evidencija prisustva jednostavnim skeniranjem.
            </li>
            <li>
              <strong>Studentski interfejs</strong> – Pregled prisustva po predmetima sa vizuelnim grafikonima.
            </li>
            <li>
              <strong>Statistike</strong> – Grafikoni prisustva, distribucije i trendova.
            </li>
            <li>
              <strong>Tamna tema</strong> – Podrška za svetli i tamni prikaz.
            </li>
            <li>Filteri po datumu i tipu sesije na stranici prisustava.</li>
          </ReleaseBlock>

          {/* ── v1.1.0 ─────────────────────────────────────────────── */}
          <ReleaseBlock version="v1.1.0" date="januar 2026.">
            <li>
              <strong>Prva stabilna verzija</strong> – Zvanično pokretanje aplikacije Tapiz.
            </li>
            <li>
              <strong>Prijava i registracija</strong> – Podrška za studente i asistente.
            </li>
            <li>
              <strong>Upravljanje predmetima</strong> – Kreiranje, uređivanje i arhiviranje.
            </li>
            <li>
              <strong>Evidencija prisustva</strong> – Termini i praćenje prisustva.
            </li>
            <li>
              <strong>Izveštaji</strong> – Izvoz izveštaja o prisustvu u PDF.
            </li>
            <li>
              <strong>Responsivan dizajn</strong> – Prilagođen prikaz na računarima, tabletima i telefonima.
            </li>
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
        <span className="text-[11px] text-gray-500 ml-auto">{date}</span>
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