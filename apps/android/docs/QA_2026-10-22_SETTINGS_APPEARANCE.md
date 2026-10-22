# LMS Android — Postavke i neutralan fokus

Izdanje: 1.221026.9-a / versionCode 53, 2026-10-22, main.

## Izgled i ponašanje

Zajednički GlassTextField koristi neutralan primary (ink/white) za fokusni okvir,
kursor i ručice selekcije. Debljina i animacija fokusa ostaju vidljive, uz diskretno
neutralno obeležavanje teksta. Promena važi za prijavu i ostala zajednička polja,
bez promene validacije, password visibility ili IME Next/Done ponašanja.

Postavke su grupisane u mirne površine sa sekcijama i razdelnicima. Izgled/jezik su
direktno dostupni; gustina/kontrast i početna strana otvaraju kratke panele koji
prate sadržaj i ostaju u okviru zajedničkog limita od 80% ekrana. Donja navigacija
se skriva za vreme panela i vraća po zatvaranju/Back/disposal-u. Stanje panela i
pretrage ostaje sačuvano pri rekreaciji aktivnosti.

Profil/bezbednost, uređaji/prijave, obaveštenja, QR web prijava, PIN/biometrija,
asistentska licenca i informacije o aplikaciji ostaju povezani sa postojećim
akcijama. Pretraga naloga sada prikazuje samo odgovarajuće redove umesto celog
bloka svih opcija. Standalone profilni redovi zadržavaju raniju geometriju.

## Lokalna verifikacija

Funkcionalne provere koriste http://127.0.0.1:3101/api/, lokalni Docker MySQL
127.0.0.1:13306 i samo DEMO naloge/predmete. Produkcija nije korišćena za testiranje.
Novi testovi menjaju samo postavke `.local` aplikacije i vraćaju prethodne vrednosti.

- Stvarni login ekran: fokus Email i Lozinka u SR/light i SR/dark. Pixel check
  zahteva pun neutralan okvir, a ne samo kursor; provereno i IME Next prebacivanje.
- Studentske Postavke: pregled, gustina/kontrast, početna strana, rekreacija panela,
  Back, filtriranje PIN sekcije, prazan rezultat i sačuvana pretraga.
- Asistentske Postavke u EN/dark: pregled, licenca, uređaji, povratak i početna strana.
- Testovi proveravaju da zajednički bottom-scan/navigacija nisu prisutni dok je
  panel otvoren i da se vraćaju po zatvaranju, u obe uloge.
- Postojeći account/device i notification testovi proveravaju stvarne akcije,
  uz stabilno centriranje ciljnog reda u novom grupisanom rasporedu.

Trajni izveštaji i snimci:
`/Users/danijel/Desktop/tapiz/_local/artifacts/android-releases/lms/1.221026.9-a/qa/`.

## Rezultati

- `:app:testDebugUnitTest`: 107/107, bez grešaka i preskočenih testova.
- Lokalni API/UI paket na Android 16 emulatoru: 57/57, bez grešaka i preskočenih testova.
- Dodatni UI paket sa font scale 1.5: 13/13. Sistemski font je vraćen na 1.0.
- Posle završne korekcije redosleda Compose parametara ponovljen je novi
  SettingsAppearanceUiTest paket: 4/4.
- `:app:lintRelease`: 0 grešaka, 37 postojećih upozorenja i 7 hintova.
  ID/severity/message multiset odgovara prethodnom izdanju; nema novih nalaza.
- Završni Kotlin compile: bez upozorenja.
- `:app:bundleRelease`: uspešan, potpis proveren (`jarsigner`), sertifikat odgovara
  prethodno verifikovanom LMS sertifikatu i arhiviranom paketu.
- Release koristi produkcione API/web URL-ove, `LOCAL_TEST_MODE = false` i nema
  debug test ulazne tačke, test fixture klase niti DEMO lozinku u DEX-u.

Potpisani AAB: `/Users/danijel/Desktop/tapiz-lms-1.221026.9-a.aab`.
SHA-256: `d44ddb0df5ccb13a3edeb5593876ff7ac8cc6af5c3d43e455660beb10301b0b9`.
Desktop sadrži samo ovaj Tapiz AAB; istorijski QA izveštaji ostaju u arhivi.
Pregled stvarnih ekrana u obe teme je `qa/preview.jpg`.
