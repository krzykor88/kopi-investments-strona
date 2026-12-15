// Wspólny skrypt strony KOPI: pasek, pojawianie się sekcji, galeria z powiększeniem (jeśli jest na stronie).
(() => {
  const nav = document.querySelector('.nav');
  if (nav) addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 8), {passive: true});

  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), {threshold: .12});
    els.forEach(el => io.observe(el));
  } else {
    els.forEach(el => el.classList.add('in'));
  }

  formularze();

  const linki = [...document.querySelectorAll('.gallery a')];
  if (!linki.length) return;
  const lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Powiększone zdjęcie');
  lb.innerHTML = '<img alt=""><p></p><button class="x" aria-label="Zamknij">&times;</button>' +
    '<button class="prev" aria-label="Poprzednie">&#8249;</button><button class="next" aria-label="Następne">&#8250;</button>';
  document.body.appendChild(lb);
  const img = lb.querySelector('img'), opis = lb.querySelector('p');
  let i = 0;
  const pokaz = n => {
    i = (n + linki.length) % linki.length;
    const a = linki[i], mini = a.querySelector('img');
    img.src = a.href; img.alt = mini.alt;
    opis.textContent = a.textContent.trim() + '  ·  ' + (i + 1) + ' / ' + linki.length;
  };
  const otworz = n => { pokaz(n); lb.classList.add('open'); document.body.style.overflow = 'hidden'; };
  const zamknij = () => { lb.classList.remove('open'); document.body.style.overflow = ''; linki[i].focus(); };
  linki.forEach((a, n) => a.addEventListener('click', e => { e.preventDefault(); otworz(n); }));
  lb.querySelector('.x').onclick = zamknij;
  lb.querySelector('.prev').onclick = () => pokaz(i - 1);
  lb.querySelector('.next').onclick = () => pokaz(i + 1);
  lb.addEventListener('click', e => { if (e.target === lb) zamknij(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') zamknij();
    if (e.key === 'ArrowLeft') pokaz(i - 1);
    if (e.key === 'ArrowRight') pokaz(i + 1);
  });
  let x0 = null;
  lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive: true});
  lb.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) pokaz(i + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();

// Formularze → Apps Script /exec (projekt „Strona — zgłoszenia właścicieli”), POST bez tokenu.
//   #formularz-wyceny   (dla właścicieli) fn=zgloszenie — reguły jak sprawdzZgloszenie_()
//   #formularz-lokatora (dla lokatorów)   fn=lokator    — reguły jak sprawdzZgloszenieLokatora_()
// Serwer sprawdza wszystko jeszcze raz; tu tylko podpowiedź dla człowieka.
// ⚠ Same deklaracje FUNKCJI poniżej: wołamy je z IIFE na górze pliku, zanim wykona się reszta —
//   `const` na poziomie pliku byłby wtedy w martwej strefie (ReferenceError i padłaby też galeria).
function opisyPol() {
  return {
    adres: 'podaj adres mieszkania', dzielnica: 'podaj dzielnicę', metraz: 'podaj metraż (w m²)',
    pokoje: 'podaj liczbę pokoi', szuka: 'wybierz, czego szukasz', osoby: 'podaj liczbę osób (1–10)',
    email: 'sprawdź adres e-mail',
    telefon: 'sprawdź numer telefonu (9 cyfr, a numer spoza Polski z kierunkowym, np. +380…)',
    kontakt: 'podaj e-mail lub telefon', zgoda: 'zaznacz zgodę na kontakt'
  };
}

// Kopia telefonPoprawny_() z kod/strona_formularz/Kod.js (1.4.0) — zmieniać RAZEM.
function telefonPoprawny(tel) {
  let s = String(tel || '').trim();
  if (!s || !/^[0-9 +()\-.]+$/.test(s)) return false;
  s = s.replace(/[\s()\-.]/g, '');
  if (/^00/.test(s)) s = '+' + s.slice(2);
  if (/^\+/.test(s.slice(1))) return false;
  let krajowy;
  if (/^\+48/.test(s)) krajowy = s.slice(3);
  else if (/^\+380/.test(s)) { krajowy = s.slice(4); if (!/^\d{9}$/.test(krajowy)) return false; }
  else if (/^\+/.test(s)) { if (!/^\+\d{8,15}$/.test(s)) return false; krajowy = s.slice(1); }
  else if (/^48\d{9}$/.test(s)) krajowy = s.slice(2);
  else krajowy = s;
  if (!/^\+/.test(s) || /^\+48/.test(s)) {
    if (!/^[1-9]\d{8}$/.test(krajowy)) return false;
  }
  if (/^(\d)\1+$/.test(krajowy)) return false;
  if ('0123456789012345678'.indexOf(krajowy) !== -1 || '9876543210987654321'.indexOf(krajowy) !== -1) return false;
  return true;
}

function bledyKontaktu(f, v) {
  const bledy = [];
  const mail = v('email'), tel = v('telefon');
  if (mail && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(mail)) bledy.push('email');
  if (tel && !telefonPoprawny(tel)) bledy.push('telefon');
  if (!mail && !tel) bledy.push('kontakt');
  if (!f.zgoda.checked) bledy.push('zgoda');
  return bledy;
}

function formularze() {
  const wycena = document.getElementById('formularz-wyceny');
  if (wycena) obsluzFormularz(wycena, (f, v) => {
    const bledy = [];
    if (v('adres').length < 3) bledy.push('adres');
    if (v('dzielnica').length < 2) bledy.push('dzielnica');
    const m = Number(v('metraz').replace(',', '.'));
    if (!(m >= 8 && m <= 1000)) bledy.push('metraz');
    const k = Number(v('pokoje'));
    if (!(k >= 1 && k <= 20 && Number.isInteger(k))) bledy.push('pokoje');
    return bledy.concat(bledyKontaktu(f, v));
  }, 'Dziękujemy! Zgłoszenie dotarło — odezwiemy się ze wstępną wyceną.');

  const lokator = document.getElementById('formularz-lokatora');
  if (lokator) obsluzFormularz(lokator, (f, v) => {
    const bledy = [];
    if (!v('szuka')) bledy.push('szuka');
    const o = v('osoby');
    if (o && !(Number(o) >= 1 && Number(o) <= 10 && Number.isInteger(Number(o)))) bledy.push('osoby');
    return bledy.concat(bledyKontaktu(f, v));
  }, 'Dziękujemy! Jesteś na naszej liście — odezwiemy się, gdy tylko zwolni się pokój.');
}

function obsluzFormularz(f, sprawdzPola, podziekowanie) {
  // Czas wypełniania liczymy zegarem przeglądarki, który nie zależy od godziny ustawionej w urządzeniu.
  const otwarto = performance.now();
  f.t0.value = String(Date.now());
  const msg = f.querySelector('.form-msg');
  const btn = f.querySelector('button[type=submit]');
  const OPISY = opisyPol();
  const sprawdz = () => sprawdzPola(f, n => (f[n] && f[n].value || '').trim());
  const pokaz = (tekst, klasa) => { msg.textContent = tekst; msg.className = 'form-msg ' + (klasa || ''); };
  const oznacz = pola => {
    f.querySelectorAll('.bad').forEach(el => el.classList.remove('bad'));
    pola.forEach(p => {
      if (p === 'kontakt') { f.email.classList.add('bad'); f.telefon.classList.add('bad'); }
      else if (p === 'zgoda') f.querySelector('.consent').classList.add('bad');
      else if (f[p]) f[p].classList.add('bad');
    });
  };
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const bledy = sprawdz();
    oznacz(bledy);
    if (bledy.length) { pokaz('Uzupełnij: ' + bledy.map(b => OPISY[b]).join(', ') + '.', 'err'); return; }
    btn.disabled = true;
    pokaz('Wysyłam…');
    try {
      // Serwer odrzuca po cichu wysłane przed upływem 3 s (boty) — szybki człowiek z autouzupełnianiem chwilę poczeka.
      // Pętla, bo po uśpieniu telefonu jeden odczekany timer nie gwarantuje, że pomiar doszedł do progu.
      let ms;
      while ((ms = performance.now() - otwarto) < 3200) await new Promise(r => setTimeout(r, 3200 - ms));
      const tresc = new URLSearchParams(new FormData(f));
      tresc.append('ms', String(Math.round(ms)));
      const odp = await fetch(f.dataset.endpoint, { method: 'POST', body: tresc });
      const wynik = await odp.json();
      if (wynik.ok) {
        f.classList.add('sent');
        pokaz(podziekowanie, 'ok');
        return;
      }
      if (wynik.blad === 'DANE' && wynik.pola) {
        oznacz(wynik.pola);
        pokaz('Uzupełnij: ' + wynik.pola.map(b => OPISY[b] || b).join(', ') + '.', 'err');
      } else {
        pokaz('Nie udało się wysłać. Zadzwoń proszę: 516 567 845 albo napisz na kopi.investments@gmail.com.', 'err');
      }
    } catch (err) {
      pokaz('Nie udało się wysłać. Zadzwoń proszę: 516 567 845 albo napisz na kopi.investments@gmail.com.', 'err');
    }
    btn.disabled = false;
  });
}
