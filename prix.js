// Tarifs publics HT par an, relus le 18 décembre 2026. Une seule source de calcul pour toutes les pages.
const PACKS = {
  dexyos: [[1, 60], [10, 359], [25, 786], [50, 989], [100, 1448], [250, 2387], [500, 2986], [1000, 3660]],
  dexyosGuichet: [[1, 4], [10, 38], [25, 75], [50, 140], [100, 200], [250, 450], [500, 500], [1000, 700]],
  dexyosRegistres: [[1, 59], [10, 590], [25, 1425], [50, 2750]],
  juriactes: [[50, 995], [100, 1575], [250, 2495], [500, 3295], [1500, 5285], [4000, 9895], [10000, 19990]],
};
const TARIFES = ['dexyos', 'express-juridique', 'juria', 'juriactes', 'lexis-polyacte'];
// Tailles proposées partout. 300 se lit « 300 et plus » : le montant est celui de 300 sociétés, précédé de « Dès ».
const TAILLES = [20, 50, 100, 200, 300];
const nombre = new Intl.NumberFormat('fr-FR');
const nb = (x) => nombre.format(x).replace(/\s/g, ' ');
const eur = (x) => nb(x) + ' €';
const pack = (table, n) => {
  const ligne = table.find(([taille]) => taille >= n);
  return ligne ? { taille: ligne[0], prix: ligne[1] } : null;
};

// Hypothèse par défaut pour les logiciels facturés par utilisateur : un utilisateur par tranche de 100 sociétés.
const utilisateursPour = (n) => Math.max(1, Math.ceil(n / 100));

// max : montant plafond ; plus : montant de départ ; texte : aucun montant calculable
function cout(id, n, complet, utilisateurs = utilisateursPour(n)) {
  const c = calcul(id, n, complet, utilisateurs);
  return c && c.prix && n >= 300 ? { ...c, plus: true } : c;
}
function calcul(id, n, complet, utilisateurs) {
  if (id === 'dexyos') {
    const actes = pack(PACKS.dexyos, n);
    if (!complet) return { prix: actes.prix, base: `Pack de ${nb(actes.taille)} sociétés. Formation obligatoire en plus la première année, 400 €` };
    const guichet = pack(PACKS.dexyosGuichet, n);
    const registres = pack(PACKS.dexyosRegistres, n);
    if (registres) {
      return {
        prix: actes.prix + guichet.prix + registres.prix,
        base: `Actes ${eur(actes.prix)}, registres ${eur(registres.prix)}, connexion au Guichet unique ${eur(guichet.prix)}`,
      };
    }
    return {
      prix: actes.prix + guichet.prix,
      plus: true,
      base: `Actes ${eur(actes.prix)}, connexion au Guichet unique ${eur(guichet.prix)}. Registres sur devis au-delà de 50 sociétés`,
    };
  }
  if (id === 'express-juridique') {
    const palier = n <= 100 ? 15 : n <= 200 ? 12 : 10;
    const base = `${palier} € par société` + (n >= 300 ? ' à 300, prix plus bas annoncé au-delà sans montant exact' : '');
    return { prix: palier * n, base: base + (complet ? '. Registres et dépôt inclus' : '') };
  }
  if (id === 'juria') {
    // 15 € par dossier, ou l'abonnement à dossiers illimités des conditions de vente : 250 € par mois, deux juristes compris
    const suite = complet ? '. Dépôt depuis le logiciel, registres non indiqués' : '';
    if (15 * n > 3000) return { prix: 3000, plus: complet, base: 'Abonnement à dossiers illimités, deux juristes compris, 50 € par mois pour chaque juriste en plus' + suite };
    return { prix: 15 * n, plus: complet, base: '15 € par dossier' + (15 * n === 3000 ? ', ou l’abonnement à dossiers illimités au même prix' : '') + suite };
  }
  if (id === 'juriactes') {
    const formule = pack(PACKS.juriactes, n);
    return {
      prix: formule.prix,
      plus: complet,
      base: `Abonnement ${nb(formule.taille)} dossiers` + (complet ? '. Registres par un service tiers, non chiffrés. Dépôt de 2,50 à 5 € l’unité' : ''),
    };
  }
  if (id === 'lexis-polyacte') {
    return {
      prix: 2260 * utilisateurs,
      plus: true,
      base: '2 260 € par utilisateur, tarif minimum. Formation en plus la première année, de 1 212 à 2 259 €' + (complet ? '. Registres et formalités en option, non chiffrés' : ''),
    };
  }
  return null;
}
const montant = (c) => (c.texte ? c.texte : (c.max ? 'Moins de ' : c.plus ? 'Dès ' : '') + eur(c.prix));

if (typeof module !== 'undefined') module.exports = { cout, montant, TARIFES, TAILLES, utilisateursPour };

if (typeof document !== 'undefined') {
  // Accueil : extrait pour trois tailles de portefeuille
  const extrait = document.querySelector('[data-extrait]');
  if (extrait) {
    const boutons = [...extrait.querySelectorAll('.tailles button')];
    const afficher = (n) => {
      boutons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.value) === n)));
      extrait.querySelectorAll('[data-id]').forEach((el) => {
        const c = cout(el.dataset.id, n, false);
        if (!c) return;
        el.textContent = montant(c);
        el.className = c.texte ? 'np' : 'm';
        el.closest('li').dataset.prix = c.prix || 1e8;
      });
      const u = utilisateursPour(n);
      const unite = extrait.querySelector('[data-utilisateurs]');
      if (unite) unite.textContent = `pour ${u} utilisateur${u > 1 ? 's' : ''}`;
      const liste = extrait.querySelector('.lignes');
      [...liste.children].sort((a, b) => (a.dataset.prix || 1e9) - (b.dataset.prix || 1e9)).forEach((li) => liste.append(li));
    };
    boutons.forEach((b) => b.addEventListener('click', () => afficher(Number(b.value))));
  }

  // Page de prix
  const outil = document.querySelector('[data-calcul]');
  if (outil) {
    const tailles = TAILLES;
    const libelle = (n) => nb(n) + ' sociétés' + (n === 300 ? ' et plus' : '');
    const liste = outil.querySelector('.calcul');
    const curseur = outil.querySelector('input[type=range]');
    const choix = [...outil.querySelectorAll('.bascule button')];
    const utilisateurs = outil.querySelector('select');
    let complet = false;
    let manuel = false; // le visiteur a choisi lui-même le nombre d'utilisateurs
    const afficher = () => {
      const n = tailles[Number(curseur.value)];
      if (!manuel) utilisateurs.value = String(Math.min(10, utilisateursPour(n)));
      outil.querySelector('.nb').textContent = libelle(n);
      curseur.setAttribute('aria-valuetext', libelle(n));
      const lignes = [...outil.querySelectorAll('.calcul li')].map((li) => [li, cout(li.dataset.id, n, complet, Number(utilisateurs.value))]);
      lignes.sort((a, b) => (a[1].prix || 1e9) - (b[1].prix || 1e9));
      lignes.forEach(([li]) => liste.append(li));
      const maximum = Math.max(...lignes.map(([, c]) => c.prix || 0));
      lignes.forEach(([li, c]) => {
        const trait = li.querySelector('.trait');
        trait.classList.toggle('ouvert', Boolean(c.max || c.plus));
        trait.firstElementChild.style.width = c.prix ? Math.max(1, (c.prix / maximum) * 100) + '%' : '0';
        li.querySelector('small').textContent = c.base;
        const parSociete = c.prix && !c.max ? (c.prix / n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
        li.querySelector('.total').textContent = montant(c);
        li.querySelector('.montant em').textContent = li.dataset.id === 'lexis-polyacte' ? `pour ${utilisateurs.value} utilisateur${utilisateurs.value > 1 ? 's' : ''}` : parSociete ? `soit ${parSociete} € par société` + (n === 300 ? ' à 300' : '') : '';
      });
    };
    curseur.addEventListener('input', afficher);
    utilisateurs.addEventListener('change', () => {
      manuel = true;
      afficher();
    });
    choix.forEach((b) => b.addEventListener('click', () => {
      complet = b.value === 'complet';
      choix.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      afficher();
    }));
    afficher();
  }

  // Page du temps par formalité
  const temps = document.querySelector('[data-temps]');
  if (temps) {
    const lire = (id) => Math.max(0, Number(temps.querySelector(id).value) || 0);
    const calculer = () => {
      const n = lire('#nombre');
      const minutes = lire('#minutes');
      const taux = lire('#cout');
      temps.querySelector('[data-heures]').textContent = nb(Math.round((n * minutes) / 60)) + ' h';
      temps.querySelector('[data-euros]').textContent = eur(Math.round(((n * minutes) / 60) * taux));
      temps.querySelector('[data-gain]').textContent = eur(Math.round(((n * Math.min(10, minutes)) / 60) * taux)) + ' par an';
    };
    temps.querySelectorAll('input').forEach((c) => c.addEventListener('input', calculer));
    calculer();
  }

  // Classement selon les critères cochés
  const bloc = document.querySelector('[data-classement]');
  if (bloc) {
    const cases = [...bloc.querySelectorAll('input[type=checkbox]')];
    const liste = bloc.querySelector('.classement');
    const criteres = cases.map((c) => c.parentElement.textContent.trim());
    const petit = (x) => x.toLowerCase().replace('inpi', 'INPI').replace('tup', 'TUP');
    const classer = () => {
      const choisis = cases.filter((c) => c.checked).map((c) => Number(c.value));
      const lignes = [...liste.children].map((li) => {
        const p = li.dataset.points.split(',').map(Number);
        return { li, p, total: choisis.reduce((s, k) => s + p[k], 0), prix: Number(li.dataset.prix), nom: li.querySelector('.nom').textContent };
      });
      lignes.sort((a, b) => b.total - a.total || a.prix - b.prix || a.nom.localeCompare(b.nom, 'fr'));
      lignes.forEach((l) => {
        const etats = l.li.dataset.etats.split('|');
        const morceaux = choisis.filter((k) => !['', 'non', 'hors'].includes(etats[k])).map((k) => `${criteres[k]} : ${etats[k]}.`);
        [['hors', 'Hors périmètre'], ['non', 'Non indiqué']].forEach(([cle, mot]) => {
          const noms = choisis.filter((k) => etats[k] === cle).map((k) => petit(criteres[k]));
          if (noms.length) morceaux.push(`${mot} : ${noms.join(', ')}.`);
        });
        l.li.querySelector('.rang').textContent = choisis.length ? 1 + lignes.filter((x) => x.total > l.total).length : '';
        l.li.querySelector('.note b').textContent = nombre.format(l.total);
        l.li.querySelector('.note span').textContent = 'sur ' + choisis.length;
        l.li.querySelector('small').textContent = morceaux.join(' ');
        liste.append(l.li);
      });
    };
    cases.forEach((c) => c.addEventListener('change', classer));
    const tous = (v) => () => {
      cases.forEach((c) => { c.checked = v; });
      classer();
    };
    bloc.querySelector('[data-tout]').addEventListener('click', tous(true));
    bloc.querySelector('[data-rien]').addEventListener('click', tous(false));
    classer();
  }
}
