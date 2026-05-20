# FitBud

## Opis projekta

FitBud je mobilna aplikacija za spremljanje telesne aktivnosti, razvita v React Native. Omogoča sledenje gibanja preko GPS, beleženje treningov ter priporočanje aktivnosti glede na vremenske razmere.

Uporabnik lahko:
- sledi teku ali hoji,
- pregleda svojo pot in statistiko,
- dobi priporočila za vadbo glede na vreme,
- spremlja napredek skozi čas.

---

## Cilji projekta

- spremljanje aktivnosti v realnem času
- analiza GPS podatkov (razdalja, tempo, pot)
- integracija vremenskih podatkov
- pametna priporočila vadbe (outdoor / indoor)
- motivacija za redno vadbo
- prikaz statistike napredka

---

## Podatki

### Uporabnikovi podatki
- osnovni profil (starost, spol, višina, teža)
- nivo telesne pripravljenosti
- zgodovina aktivnosti

**Namen:** personalizacija in izračun statistike (npr. kalorije, napredek)

---

### GPS podatki
- lokacija v realnem času
- pretečena/prehojena pot
- hitrost in razdalja
- trajanje aktivnosti

**Vir:** GPS senzor + React Native Location API

**Namen:** prikaz poti, analiza treningov

---

### Vremenski podatki
- temperatura
- padavine
- veter
- vlažnost

**Vir:** AccuWeather / OpenWeather API

**Namen:** priporočanje aktivnosti glede na pogoje (tek, hoja, indoor trening)

---

## Obdelava podatkov

Backend API bo:
- analiziral GPS sledi
- izračunal razdaljo, tempo in kalorije
- obdelal vremenske podatke
- generiral priporočila vadbe

Shranjevanje:
- MongoDB

---

## Rezultati

Uporabnik dobi:
- zemljevid treninga
- statistiko (razdalja, čas, tempo)
- porabljene kalorije
- zgodovino aktivnosti
- priporočila vadbe glede na vreme
- tedenski/mesečni napredek

---

## Tehnologije

**Frontend:**
- React Native (Expo ali CLI)

**Backend:**
- Node.js
- Express.js

**Baza:**
- Mongodb

**API-ji:**
- AccuWeather / OpenWeather
- Google Maps API

---

## Zagon strežnika MQTT
V korenu projekta zaženite ukaz:
docker-compose up -d

### Integracija MQTT
Za izpolnitev zahtev o zaznavanju aktivnih uporabnikov sta implementirana mehanizma **Heartbeat** in **Last Will (LWT)**. Vsa statusna sporočila se pošiljajo na isti spodnji topic.

* **Topic:** `fitbud/users/<user_id>/status`

#### 1. Heartbeat (Zaznavanje aktivnih naprav)
Mobilna aplikacija po uspešni povezavi vsakih 30 sekund pošlje "heartbeat" sporočilo, ki potrjuje, da je uporabnik še vedno aktiven.
* **Primer JSON sporočila:**
json
{
  "user_id": "user123",
  "status": "online",
  "timestamp": "2026-05-20T21:30:00Z",
  "message": "Device is active"
}

---

## Zaključek

FitBud združuje sledenje aktivnosti in pametna vremenska priporočila v eno mobilno aplikacijo. Cilj je enostavna uporaba, boljši pregled treningov in spodbujanje aktivnega življenjskega sloga.
