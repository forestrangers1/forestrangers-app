/* ══════════════════════════════════════════════════════════════
   FOREST RANGERS — CARTE MÉTÉO (v3.17, migration v74)
   Météo du jour (par créneau de sortie) et des 3 jours suivants pour
   Kopstal, lue dans meteo_previsions (remplie toutes les heures par la
   fonction Edge fr-meteo, source MET Norway). Rappel des vigilances
   MeteoLux en cours (meteo_avertissements, v73).
   Icônes au trait (pas d'emoji), couleur du texte courant.

   FR_METEO.carte(db, element, { compact: true|false, lienAlertes: fn })
     compact : téléphone (créneaux et jours en colonnes)
   FR_METEO.pastille(db, bouton) / pastilleAuto(db, bouton) — v3.18 :
     pastille de la barre du haut (admin, espace client), clic → fenêtre
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var CIEL = {
    'soleil':       ['Ensoleillé', '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'],
    'eclaircies':   ['Éclaircies', '<line x1="8" y1="1.5" x2="8" y2="3"/><line x1="2.7" y1="3.7" x2="3.8" y2="4.8"/><line x1="1" y1="9" x2="2.5" y2="9"/><line x1="13.3" y1="3.7" x2="12.2" y2="4.8"/><path d="M4.6 11.5A4 4 0 0 1 11.6 6.6"/><path d="M18 11h-1.1A6 6 0 1 0 11 20h7a4.5 4.5 0 0 0 0-9z"/>'],
    'nuageux':      ['Nuageux', '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>'],
    'brouillard':   ['Brouillard', '<path d="M7 9a5 5 0 0 1 10 0"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="5" y1="16" x2="19" y2="16"/><line x1="3" y1="20" x2="21" y2="20"/>'],
    'pluie-faible': ['Pluie faible', '<line x1="8" y1="19" x2="8" y2="21"/><line x1="8" y1="13" x2="8" y2="15"/><line x1="16" y1="19" x2="16" y2="21"/><line x1="16" y1="13" x2="16" y2="15"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="12" y1="15" x2="12" y2="17"/><path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/>'],
    'pluie':        ['Pluie', '<line x1="16" y1="13" x2="16" y2="21"/><line x1="8" y1="13" x2="8" y2="21"/><line x1="12" y1="15" x2="12" y2="23"/><path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/>'],
    'neige-fondue': ['Neige fondue', '<path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"/><line x1="8" y1="15" x2="8" y2="19"/><line x1="12" y1="18" x2="12.01" y2="18"/><line x1="12" y1="22" x2="12.01" y2="22"/><line x1="16" y1="15" x2="16" y2="19"/>'],
    'neige':        ['Neige', '<path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="8" y1="20" x2="8.01" y2="20"/><line x1="12" y1="18" x2="12.01" y2="18"/><line x1="12" y1="22" x2="12.01" y2="22"/><line x1="16" y1="16" x2="16.01" y2="16"/><line x1="16" y1="20" x2="16.01" y2="20"/>'],
    'orage':        ['Orages', '<path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9"/><polyline points="13 11 9 17 15 17 11 23"/>']
  };
  var CRENEAUX = [['matin', 'Matin', '8–12 h'], ['midi', 'Midi', '12–14 h'], ['apresmidi', 'Après-midi', '14–18 h']];
  var JOURS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];

  function icone(c, taille) {
    var x = CIEL[c] || CIEL.nuageux;
    return '<svg width="' + taille + '" height="' + taille + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;">' + x[1] + '</svg>';
  }
  function nom(c) { return (CIEL[c] || ['—'])[0]; }
  function deg(v) { return v == null ? '—' : Math.round(v) + '°'; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pluie(mm) { return mm > 0.05 ? (Math.round(mm * 10) / 10).toString().replace('.', ',') + ' mm' : 'sec'; }
  function vent(kmh) {
    if (kmh == null) return '';
    var fort = kmh >= 50;
    return '<span style="' + (fort ? 'color:#f0b429;font-weight:700;' : '') + '">rafales ' + Math.round(kmh) + ' km/h</span>';
  }
  var DOUX = 'opacity:.62;';
  var FOND = 'background:rgba(127,127,127,.09);border-radius:10px;';
  // Case (créneau ou jour) : en ligne sur grand écran, en colonne sur téléphone (compact)
  function caseHtml(compact, titre, info, ic, l1, l2) {
    var st = compact ? 'flex-direction:column;align-items:center;text-align:center;gap:3px;padding:8px 4px;' : 'align-items:center;gap:8px;padding:8px 10px;';
    return '<div style="' + FOND + 'display:flex;' + st + 'min-width:0;"' + (info ? ' title="' + esc(info) + '"' : '') + '>' + ic
      + '<div style="min-width:0;"><div style="font-size:10.5px;' + DOUX + '">' + titre + '</div>'
      + '<div style="font-size:12.5px;font-weight:700;white-space:nowrap;">' + l1 + '</div>'
      + '<div style="font-size:11px;">' + l2 + '</div></div></div>';
  }

  async function carte(db, el, opt) {
    opt = opt || {};
    if (!el || !db) return;
    var auj = iso(new Date());
    try {
      var r = await db.from('meteo_previsions').select('jour,donnees,maj').gte('jour', auj).order('jour').limit(4);
      if (r.error) throw r.error;
      var L = (r.data || []).map(function (x) { var d = x.donnees || {}; d.jour = x.jour; d._maj = x.maj; return d; });
      if (!L.length) { el.innerHTML = '<div style="font-size:12px;' + DOUX + 'padding:6px 0;">Météo pas encore disponible — elle est lue toutes les heures (fonction fr-meteo).</div>'; return; }
      var vig = '';
      try {
        var maintenant = new Date().toISOString();
        var a = await db.from('meteo_avertissements').select('titre,couleur,fin,jour,source,statut').eq('source', 'meteolux').neq('statut', 'ecarte').gte('jour', iso(new Date(Date.now() - 2 * 864e5))).limit(10);
        var av = (a.data || []).filter(function (x) { return !x.fin || x.fin >= maintenant; });
        if (av.length) {
          var pire = av.sort(function (x, y) { var o = { rouge: 3, orange: 2, jaune: 1 }; return (o[y.couleur] || 0) - (o[x.couleur] || 0); })[0];
          var coul = pire.couleur === 'rouge' ? '#e05a5a' : pire.couleur === 'orange' ? '#ff5f1f' : '#f0b429';
          vig = '<div style="margin-top:10px;padding:7px 10px;border-radius:8px;border:1px solid ' + coul + ';color:' + coul + ';font-size:12px;font-weight:600;' + (opt.lienAlertes ? 'cursor:pointer;' : '') + '"' + (opt.lienAlertes ? ' data-meteo-alertes="1"' : '') + '>'
            + esc(pire.titre) + (av.length > 1 ? ' · +' + (av.length - 1) + ' autre' + (av.length > 2 ? 's' : '') : '') + (opt.lienAlertes ? ' — voir les alertes' : '') + '</div>';
        }
      } catch (e) { /* v73 absente : pas de rappel */ }

      var j0 = L[0].jour === auj ? L[0] : null, suite = L.filter(function (d) { return d.jour > auj; }).slice(0, 3);
      var h = '';
      if (j0) {
        var now = j0.maintenant || {};
        h += '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">'
          + '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' + icone(j0.ciel, opt.compact ? 34 : 42)
          + '<div><div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;' + DOUX + '">Aujourd\'hui · ' + esc(nom(j0.ciel)) + '</div>'
          + '<div style="font-family:FRDisplay,Oswald,\'Arial Narrow\',sans-serif;font-size:' + (opt.compact ? 22 : 26) + 'px;font-weight:800;line-height:1.1;">' + deg(j0.tmin) + ' / ' + deg(j0.tmax) + '</div></div></div>'
          + '<div style="font-size:12px;line-height:1.6;">'
          + (now.t != null ? '<div>Maintenant <strong>' + String(now.t).replace('.', ',') + '°</strong></div>' : '')
          + '<div>' + pluie(j0.pluie) + (j0.rafale != null ? ' · ' + vent(j0.rafale) : '') + '</div></div></div>';
        var cr = j0.creneaux || {};
        var cases = CRENEAUX.filter(function (c) { return cr[c[0]]; }).map(function (c) {
          var x = cr[c[0]];
          return caseHtml(opt.compact, opt.compact ? c[1] : c[1] + ' · ' + c[2], c[1] + ' ' + c[2] + ' — ' + nom(x.ciel), icone(x.ciel, 20),
            deg(x.tmin) + (x.tmax !== x.tmin ? (opt.compact ? '–' : ' à ') + deg(x.tmax) : ''),
            '<span style="' + (x.pluie > 0.05 ? 'color:#5a9ae0;font-weight:600;' : DOUX) + '">' + pluie(x.pluie) + '</span>');
        });
        if (cases.length) h += '<div style="display:grid;grid-template-columns:repeat(' + cases.length + ',minmax(0,1fr));gap:8px;margin-top:12px;">' + cases.join('') + '</div>';
        else h += '<div style="font-size:11px;margin-top:8px;' + DOUX + '">Créneaux de la journée passés.</div>';
      }
      if (suite.length) {
        h += '<div style="display:grid;grid-template-columns:repeat(' + suite.length + ',minmax(0,1fr));gap:8px;margin-top:10px;">' + suite.map(function (d) {
          var dt = new Date(d.jour + 'T12:00:00');
          return caseHtml(opt.compact, JOURS[dt.getDay()] + ' ' + dt.getDate(), nom(d.ciel), icone(d.ciel, 20), deg(d.tmin) + ' / ' + deg(d.tmax),
            '<span style="' + (d.pluie > 0.05 ? 'color:#5a9ae0;font-weight:600;' : DOUX) + '">' + pluie(d.pluie) + '</span>'
            + (d.rafale >= 50 ? (opt.compact ? '<br>' : ' · ') + '<span style="color:#f0b429;font-weight:700;">' + Math.round(d.rafale) + ' km/h</span>' : ''));
        }).join('') + '</div>';
      }
      var maj = L[0]._maj ? new Date(L[0]._maj) : null;
      h += vig + '<div style="font-size:10px;margin-top:8px;' + DOUX + '">Kopstal · prévision MET Norway (met.no, CC BY 4.0)' + (maj ? ' · mise à jour ' + String(maj.getHours()).padStart(2, '0') + ':' + String(maj.getMinutes()).padStart(2, '0') : '') + '</div>';
      el.innerHTML = h;
      var lien = el.querySelector('[data-meteo-alertes]');
      if (lien && opt.lienAlertes) lien.onclick = opt.lienAlertes;
    } catch (e) {
      el.innerHTML = '<div style="font-size:12px;' + DOUX + 'padding:6px 0;">Météo indisponible' + (/meteo_previsions|relation|schema/.test(String(e && e.message)) ? ' (migration v74 à exécuter)' : '') + '.</div>';
    }
  }

  // ── v3.18 : pastille de la barre du haut (admin) ──────────────
  // Icône + mini/maxi du jour ; couleur et « ! » selon la vigilance
  // MeteoLux du jour ; goutte bleue s'il pleut pendant un créneau.
  // Clic → fenêtre avec la carte complète.
  var GOUTTE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#5a9ae0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z"/></svg>';
  async function pastille(db, el) {
    if (!el || !db) return;
    var auj = iso(new Date());
    try {
      var r = await db.from('meteo_previsions').select('jour,donnees').eq('jour', auj).limit(1);
      if (r.error) throw r.error;
      var d = r.data && r.data[0] ? r.data[0].donnees || {} : null;
      if (!d) { el.style.display = 'none'; return; }
      var niveau = '', titre = '';
      try {
        var maintenant = new Date().toISOString();
        var a = await db.from('meteo_avertissements').select('titre,couleur,fin,jour,debut,statut,source').eq('source', 'meteolux').neq('statut', 'ecarte').limit(20);
        var o = { jaune: 1, orange: 2, rouge: 3 };
        (a.data || []).filter(function (x) {
          var deb = x.debut ? iso(new Date(x.debut)) : x.jour;
          return (!x.fin || x.fin >= maintenant) && (!deb || deb <= auj);
        }).forEach(function (x) { if ((o[x.couleur] || 0) > (o[niveau] || 0)) { niveau = x.couleur; titre = x.titre; } });
      } catch (e) {}
      var cr = d.creneaux || {}, pluieSortie = Object.keys(cr).some(function (k) { return cr[k] && cr[k].pluie > 0.2; });
      var C = { jaune: '#f0b429', orange: '#ff5f1f', rouge: '#e05a5a' }[niveau];
      el.style.cssText = 'display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 11px;border-radius:9px;cursor:pointer;font:700 13px/1 inherit;white-space:nowrap;'
        + 'border:1px solid ' + (C || 'var(--border, rgba(127,127,127,.35))') + ';background:' + (C ? C + '22' : 'transparent') + ';color:' + (C || 'inherit') + ';';
      el.title = (titre ? titre + ' — ' : '') + nom(d.ciel) + ' · ' + deg(d.tmin) + ' / ' + deg(d.tmax) + (pluieSortie ? ' · pluie pendant les sorties' : '') + ' — cliquer pour la prévision';
      el.innerHTML = icone(d.ciel, 18) + '<span>' + deg(d.tmin) + ' / ' + deg(d.tmax) + '</span>' + (pluieSortie ? GOUTTE : '')
        + (niveau ? '<span style="display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:50%;background:' + C + ';color:#fff;font-size:12px;font-weight:900;">!</span>' : '');
      el.onclick = function () { fenetre(db); };
    } catch (e) { el.style.display = 'none'; }
  }
  function fenetre(db) {
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(12,14,8,.55);display:flex;align-items:flex-start;justify-content:center;padding:' + (window.innerWidth < 640 ? '56px 10px 10px' : '70px 16px 16px') + ';';
    var bg = getComputedStyle(document.body).getPropertyValue('--surface').trim() || '#252a1a';
    ov.innerHTML = '<div style="width:100%;max-width:720px;background:' + bg + ';color:var(--text, #eceee6);border:1px solid var(--border, rgba(255,255,255,.12));border-radius:16px;padding:16px 18px;box-shadow:0 24px 60px rgba(0,0,0,.4);">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><span style="font-family:FRDisplay,Oswald,\'Arial Narrow\',sans-serif;font-weight:800;font-size:15px;letter-spacing:.04em;">MÉTÉO — KOPSTAL</span>'
      + '<button data-fermer style="background:none;border:none;color:inherit;font-size:20px;cursor:pointer;opacity:.6;">✕</button></div><div data-corps></div></div>';
    document.body.appendChild(ov);
    function fermer() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    ov.addEventListener('click', function (e) { if (e.target === ov) fermer(); });
    ov.querySelector('[data-fermer]').onclick = fermer;
    carte(db, ov.querySelector('[data-corps]'), { compact: window.innerWidth < 640 });
  }
  // Pastille rafraîchie toutes les 15 minutes (la météo est relue chaque heure)
  function pastilleAuto(db, el) {
    pastille(db, el);
    if (el && !el._frMeteoAuto) el._frMeteoAuto = setInterval(function () { pastille(db, el); }, 15 * 60 * 1000);
  }
  window.FR_METEO = { carte: carte, pastille: pastille, pastilleAuto: pastilleAuto, fenetre: fenetre, icone: icone, nom: nom };
})();
