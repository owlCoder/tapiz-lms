package rs.tapizlabs.lms.admin.ui.onboarding

/**
 * Terms-of-service copy shared by the Tapiz Android apps, sourced from the web
 * UI's landing i18n (`tapiz-lms/apps/web src/i18n/locales/{sr,en}/landing.json`
 * → `footer.termsSections`). Regenerate with
 * `node tapiz-lms/apps/web/gen-terms.cjs` when the web copy changes.
 */
data class TermsSection(val title: String, val text: String)

data class TermsDocument(
    val title: String,
    val intro: String,
    val lastUpdated: String,
    val sections: List<TermsSection>,
)

internal val SrTerms = TermsDocument(
    title = "Uslovi korišćenja",
    intro = "Ovi dokumenti opisuju kako Tapiz LMS obrađuje podatke, kako se koristi platforma i koje obaveze važe za korisnike, nastavni tim i instituciju.",
    lastUpdated = "Poslednja izmena: 8. jun 2026.",
    sections = listOf(
        TermsSection(
            "1. Prihvatanje uslova",
            "Korišćenjem Tapiz LMS platforme, kreiranjem naloga, prijavom u sistem ili pristupom funkcionalnostima preko institucije prihvatate ove Uslove korišćenja. Ako ne prihvatate uslove, ne treba da koristite platformu.\n\nOvi uslovi se primenjuju na javni sajt, aplikaciju, administratorske panele, QR evidenciju, bodovne tabele, izveštaje, Tapiz Forms, Tapiz Docs i druge povezane servise koje Tapiz Labs stavlja na raspolaganje.",
        ),
        TermsSection(
            "2. Korisničke uloge i odgovornosti",
            "Tapiz podržava više uloga, uključujući studente, asistente, nastavnike i administratore institucije. Svaka uloga ima različite dozvole, a korisnik je dužan da platformu koristi samo u okviru ovlašćenja koja su mu dodeljena.\n\nInstitucija je odgovorna za pravilno dodeljivanje uloga, proveru identiteta korisnika, tačnost akademskih podataka koje unosi i interne odluke koje donosi na osnovu podataka iz sistema.",
        ),
        TermsSection(
            "3. Nalozi, autentikacija i sigurnost",
            "Korisnik je odgovoran za čuvanje pristupnih podataka, korišćenje jake lozinke i aktiviranje dodatnih sigurnosnih mera kada su dostupne. Deljenje naloga, pozajmljivanje pristupa ili omogućavanje trećim licima da koriste vaš nalog nije dozvoljeno.\n\nTapiz može privremeno blokirati pristup ako postoji sumnja na zloupotrebu, neovlašćen pristup, pokušaj zaobilaženja sistema, narušavanje bezbednosti ili kršenje ovih uslova.",
        ),
        TermsSection(
            "4. Dozvoljena upotreba platforme",
            "Platforma se sme koristiti za zakonite obrazovne, administrativne i institucionalne svrhe: evidenciju prisustva, bodovanje, komunikaciju vezanu za nastavu, organizaciju materijala, izvoz izveštaja i analitiku.\n\nZabranjeno je korišćenje platforme za napade na sistem, neovlašćeno preuzimanje podataka, ometanje rada drugih korisnika, ubacivanje zlonamernog koda, pokušaj zaobilaženja dozvola, lažno predstavljanje ili bilo koju aktivnost koja može ugroziti integritet akademske evidencije.",
        ),
        TermsSection(
            "5. Akademski integritet",
            "Tapiz je napravljen da olakša tačnu i proverljivu evidenciju. Lažno evidentiranje prisustva, deljenje QR kodova, pokušaj manipulacije bodovima, neovlašćeni unos rezultata ili izmena podataka su zabranjeni.\n\nPosledice akademskih nepravilnosti određuje institucija u skladu sa svojim pravilnicima. Tapiz Labs može dostaviti tehničke zapise instituciji kada je to potrebno za proveru događaja, sigurnosnu analizu ili rešavanje incidenta.",
        ),
        TermsSection(
            "6. Sadržaj korisnika i institucije",
            "Korisnici i institucije zadržavaju prava na nastavne materijale, dokumente, forme, odgovore, komentare i druge podatke koje unesu u platformu. Tapiz Labs ne stiče vlasništvo nad tim sadržajem.\n\nDajete Tapiz Labs-u ograničeno pravo da obrađuje taj sadržaj isključivo radi pružanja usluge, prikaza podataka u aplikaciji, izrade izveštaja, čuvanja sigurnosnih kopija, podrške i tehničkog održavanja.",
        ),
        TermsSection(
            "7. Dostupnost i održavanje servisa",
            "Tapiz Labs nastoji da platforma bude stabilna, brza i dostupna. Ipak, moguće su planirane intervencije, privremeni prekidi, problemi sa mrežom, zavisnosti od eksternih provajdera ili drugi događaji koji mogu uticati na dostupnost.\n\nPlanirana održavanja se, kada je to moguće, najavljuju unapred kroz status stranicu, aplikaciju ili drugi odgovarajući kanal. Za institucije sa posebnim SLA obavezama primenjuju se uslovi iz posebnog ugovora.",
        ),
        TermsSection(
            "8. Pretplate, planovi i plaćanje",
            "Određene funkcionalnosti mogu biti dostupne samo u okviru plaćenih planova ili institucionalnih ugovora. Planovi, ograničenja, cene, trajanje probnog perioda i uslovi otkazivanja prikazuju se u aplikaciji, ponudi ili ugovoru sa institucijom.\n\nAko institucija ili korisnik ne izmiri dospela plaćanja, Tapiz Labs može ograničiti pristup plaćenim funkcionalnostima, obustaviti obnovu plana ili preći na režim čitanja dok se obaveze ne izmire.",
        ),
        TermsSection(
            "9. Integracije i servisi trećih strana",
            "Tapiz može podržati integracije kao što su SSO, SAML, API veze, izvoz u PDF/CSV/Excel ili povezivanje sa institucionalnim sistemima. Korišćenje takvih integracija može zavisiti od podešavanja institucije i pravila trećih strana.\n\nTapiz Labs nije odgovoran za dostupnost, bezbednost ili promene servisa trećih strana koje ne kontroliše, ali će nastojati da integracije održava stabilnim i jasno dokumentovanim.",
        ),
        TermsSection(
            "10. Intelektualna svojina",
            "Softver, dizajn, korisnički interfejs, vizuelni identitet, dokumentacija, logotipi i tehnička rešenja platforme Tapiz vlasništvo su Tapiz Labs-a ili njegovih davalaca licenci. Nije dozvoljeno kopiranje, dekompajliranje, preprodaja ili izrada konkurentskog proizvoda na osnovu neovlašćenog pristupa platformi.\n\nOvi uslovi vam daju ograničeno, opozivo i neprenosivo pravo korišćenja platforme u skladu sa vašom ulogom, planom i ugovorom institucije.",
        ),
        TermsSection(
            "11. Ograničenje odgovornosti",
            "Tapiz se pruža kao tehnička platforma za upravljanje nastavnim procesima. Institucija ostaje odgovorna za akademske odluke, tačnost pravilnika, konačno tumačenje bodova, odluke o prisustvu i komunikaciju sa studentima.\n\nU meri dozvoljenoj zakonom, Tapiz Labs ne odgovara za indirektnu štetu, izgubljenu dobit, gubitak podataka nastao usled pogrešnog korišćenja, odluke institucije ili događaje van razumne kontrole platforme.",
        ),
        TermsSection(
            "12. Izmene uslova, raskid i kontakt",
            "Tapiz Labs može ažurirati ove uslove kada se promeni proizvod, uvedu nove funkcionalnosti, promene propisi ili unaprede sigurnosne procedure. Značajne izmene biće objavljene kroz aplikaciju, email ili javnu objavu.\n\nKorisnik ili institucija može prestati da koristi platformu u skladu sa planom, ugovorom i pravilima izvoza podataka. Za pitanja o ovim uslovima, nalogu ili institucionalnom ugovoru obratite se zvaničnom Tapiz Labs kanalu podrške.",
        ),
    ),
)

internal val EnTerms = TermsDocument(
    title = "Terms of Service",
    intro = "These documents explain how Tapiz LMS processes data, how the platform may be used and which obligations apply to users, teaching teams and institutions.",
    lastUpdated = "Last updated: June 8, 2026.",
    sections = listOf(
        TermsSection(
            "1. Acceptance of terms",
            "By using Tapiz LMS, creating an account, signing in or accessing features through an institution, you accept these Terms of Service. If you do not accept them, you should not use the platform.\n\nThese terms apply to the public website, application, administration panels, QR attendance, score sheets, reports, Tapiz Forms, Tapiz Docs and other related services made available by Tapiz Labs.",
        ),
        TermsSection(
            "2. User roles and responsibilities",
            "Tapiz supports multiple roles, including students, assistants, instructors and institutional administrators. Each role has different permissions, and users must use the platform only within the authority assigned to them.\n\nThe institution is responsible for assigning roles correctly, verifying user identity, ensuring the accuracy of academic data it enters and making internal decisions based on information from the system.",
        ),
        TermsSection(
            "3. Accounts, authentication and security",
            "Users are responsible for protecting credentials, using a strong password and enabling additional security measures where available. Account sharing, lending access or allowing third parties to use your account is not permitted.\n\nTapiz may temporarily restrict access if there is suspected misuse, unauthorized access, attempted circumvention, security risk or violation of these terms.",
        ),
        TermsSection(
            "4. Permitted use",
            "The platform may be used for lawful educational, administrative and institutional purposes: attendance records, scoring, teaching-related communication, materials organization, report exports and analytics.\n\nYou may not use the platform to attack systems, extract data without authorization, disrupt other users, introduce malicious code, bypass permissions, impersonate another person or compromise the integrity of academic records.",
        ),
        TermsSection(
            "5. Academic integrity",
            "Tapiz is designed to support accurate and verifiable records. False attendance, sharing QR codes, manipulating scores, unauthorized result entry or unauthorized data changes are prohibited.\n\nConsequences for academic misconduct are determined by the institution under its own policies. Tapiz Labs may provide technical logs to the institution when needed for event verification, security analysis or incident resolution.",
        ),
        TermsSection(
            "6. User and institution content",
            "Users and institutions retain rights to learning materials, documents, forms, responses, comments and other data they add to the platform. Tapiz Labs does not take ownership of that content.\n\nYou grant Tapiz Labs a limited right to process that content only to provide the service, display it in the application, generate reports, maintain backups, provide support and perform technical maintenance.",
        ),
        TermsSection(
            "7. Service availability and maintenance",
            "Tapiz Labs aims to keep the platform stable, fast and available. However, planned work, temporary downtime, network issues, third-party dependencies or other events may affect availability.\n\nPlanned maintenance will be announced in advance where practical through the status page, application or another appropriate channel. Separate SLA commitments apply only where agreed with an institution.",
        ),
        TermsSection(
            "8. Subscriptions, plans and payment",
            "Some features may be available only through paid plans or institutional agreements. Plans, limits, prices, trial periods and cancellation rules are shown in the application, commercial offer or institution agreement.\n\nIf payment obligations are not met, Tapiz Labs may limit access to paid features, pause renewal or move the workspace to read-only mode until obligations are settled.",
        ),
        TermsSection(
            "9. Integrations and third-party services",
            "Tapiz may support integrations such as SSO, SAML, API connections, PDF/CSV/Excel export or links to institutional systems. Use of integrations may depend on institution settings and third-party rules.\n\nTapiz Labs is not responsible for the availability, security or changes of third-party services it does not control, but will aim to keep integrations stable and clearly documented.",
        ),
        TermsSection(
            "10. Intellectual property",
            "The software, design, user interface, brand assets, documentation, logos and technical solutions of Tapiz are owned by Tapiz Labs or its licensors. Copying, decompiling, reselling or creating a competing product from unauthorized platform access is not permitted.\n\nThese terms grant a limited, revocable and non-transferable right to use the platform according to your role, plan and institutional agreement.",
        ),
        TermsSection(
            "11. Limitation of liability",
            "Tapiz is provided as a technical platform for teaching operations. The institution remains responsible for academic decisions, policy accuracy, final interpretation of scores, attendance decisions and communication with students.\n\nTo the extent permitted by law, Tapiz Labs is not liable for indirect damages, lost profit, data loss caused by misuse, institutional decisions or events outside the platform's reasonable control.",
        ),
        TermsSection(
            "12. Changes, termination and contact",
            "Tapiz Labs may update these terms when the product changes, new features are introduced, regulations change or security procedures are improved. Material changes will be announced through the application, email or public notice.\n\nA user or institution may stop using the platform according to the plan, agreement and data export rules. For questions about these terms, an account or an institutional agreement, contact the official Tapiz Labs support channel.",
        ),
    ),
)
