/* Company CV renderer and multi-format exporter (DOCX / PDF / PNG / Print). */
(function (global) {
  'use strict';

  var SVG_ICONS = {
    profile:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    knowledge:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>',
    experience:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    education:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    certificates:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
    freelance:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    links:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    bullet:
      '<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="7" cy="8" r="2.8"/></svg>',
    star:
      '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>',
  };

  var state = {
    template: 'fpt-doc',
    lang: 'en',
    icons: 'svg',
    logoMode: 'fpt',
    customLogoDataUrl: null,
    maskClients: false,
    showFreelance: true,
    showAvatar: false,
    data: null,
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function svgSpan(key) {
    return '<span class="cv-svg-icon">' + (SVG_ICONS[key] || '') + '</span>';
  }

  function getLogoSrc() {
    if (state.logoMode === 'none') return '';
    if (state.logoMode === 'custom' && state.customLogoDataUrl) {
      return state.customLogoDataUrl;
    }
    return 'assets/logos/fpt-logo.jpg';
  }

  function marker(kind) {
    if (state.icons === 'svg') {
      return '<span class="bullet-marker">' + svgSpan(kind) + '</span>';
    }
    if (state.icons === 'minimal') {
      return '<span class="bullet-marker">' + (kind === 'bullet' ? '–' : '·') + '</span>';
    }
    var charMap = { bullet: '●', star: '★', check: '✔' };
    return '<span class="bullet-marker">' + (charMap[kind] || '●') + '</span>';
  }

  function sectionHead(iconKey, title) {
    var iconHtml = state.icons === 'svg' ? svgSpan(iconKey) : '';
    return '<h2 class="cv-sec__title">' + iconHtml + '<span>' + escapeHtml(title) + '</span></h2>';
  }

  function getAllowedPublicUrls(data) {
    var allowedTypes = { blog: 'Blog', yellowbox: 'YellowBox', tools: 'Tools' };
    return (data.socials || [])
      .filter(function (s) {
        return Boolean(allowedTypes[s.type]);
      })
      .map(function (s) {
        return { label: allowedTypes[s.type], href: s.href };
      });
  }

  function renderProfileSec(data, L) {
    var paras = global.CVI18n.translateProfile(
      data.profile.summaryText,
      data.yearsOfExperience,
      state.lang
    );
    return (
      '<section class="cv-sec">' +
      sectionHead('profile', L.sections.profile) +
      paras
        .map(function (p) {
          return '<p class="cv-profile-p">' + escapeHtml(p) + '</p>';
        })
        .join('') +
      '</section>'
    );
  }

  function renderKnowledgeSec(data, L) {
    var I = global.CVI18n;
    return (
      '<section class="cv-sec">' +
      sectionHead('knowledge', L.sections.knowledge) +
      '<ul class="cv-list">' +
      data.knowledge
        .map(function (cat) {
          var catTitle = I.translateCategory(cat.category, state.lang);
          if (cat.subItems && cat.subItems.length > 0) {
            var subs = cat.subItems
              .map(function (sub) {
                var subLabel = I.translateSubLabel(sub.label, state.lang);
                return (
                  '<li>' +
                  marker('star') +
                  (subLabel ? '<strong>' + escapeHtml(subLabel) + ':</strong> ' : '') +
                  escapeHtml(sub.value) +
                  '</li>'
                );
              })
              .join('');
            return (
              '<li>' +
              marker('bullet') +
              '<strong>' +
              escapeHtml(catTitle) +
              ':</strong>' +
              '<ul class="cv-sublist">' +
              subs +
              '</ul></li>'
            );
          }
          return (
            '<li>' +
            marker('bullet') +
            '<strong>' +
            escapeHtml(catTitle) +
            ':</strong> ' +
            escapeHtml(cat.value) +
            '</li>'
          );
        })
        .join('') +
      '</ul></section>'
    );
  }

  function renderExperienceSec(data, L) {
    var I = global.CVI18n;
    return (
      '<section class="cv-sec">' +
      sectionHead('experience', L.sections.experience) +
      data.experience
        .map(function (exp) {
          var isFpt = /FPT/i.test(exp.company);
          var companyName = isFpt
            ? exp.company
            : I.maskClientName(exp.company, state.lang, state.maskClients);
          var period = I.formatPeriod(exp.period, state.lang);
          var role = I.translateRole(exp.role, state.lang);

          var body = '';
          if (exp.projects && exp.projects.length > 0) {
            body += exp.projects
              .map(function (proj) {
                var projTitle = I.maskClientName(proj.name, state.lang, state.maskClients);
                var lis = proj.bullets
                  .map(function (b) {
                    return '<li>' + I.translateBulletHtml(b, state.lang) + '</li>';
                  })
                  .join('');
                return (
                  '<div class="cv-proj-block">' +
                  '<div class="cv-proj-title">' +
                  escapeHtml(projTitle) +
                  '</div>' +
                  '<ul class="cv-dash-list">' +
                  lis +
                  '</ul></div>'
                );
              })
              .join('');
          }

          if (exp.bullets && exp.bullets.length > 0) {
            body +=
              '<ul class="cv-list">' +
              exp.bullets
                .map(function (b) {
                  return '<li>' + marker('bullet') + I.translateBulletHtml(b, state.lang) + '</li>';
                })
                .join('') +
              '</ul>';
          }

          return (
            '<div class="cv-exp-item">' +
            '<div class="cv-exp-head">' +
            '<div class="cv-exp-top">' +
            '<span class="cv-exp-company">' +
            escapeHtml(companyName) +
            '</span>' +
            '<span class="cv-exp-period">' +
            escapeHtml(period) +
            '</span>' +
            '</div>' +
            '<div class="cv-exp-role">' +
            escapeHtml(role) +
            '</div>' +
            '</div>' +
            body +
            '</div>'
          );
        })
        .join('') +
      '</section>'
    );
  }

  function renderEducationSec(data, L) {
    var I = global.CVI18n;
    return (
      '<section class="cv-sec">' +
      sectionHead('education', L.sections.education) +
      data.education
        .slice()
        .reverse()
        .map(function (rawEdu) {
          var edu = I.translateEducation(rawEdu, state.lang);
          return (
            '<div class="cv-edu-item">' +
            marker('bullet') +
            '<div class="cv-edu-school">' +
            escapeHtml(edu.school) +
            '</div>' +
            '<div class="cv-edu-meta">' +
            escapeHtml(edu.studies.join(' / ')) +
            (edu.year ? ' (' + escapeHtml(edu.year) + ')' : '') +
            '</div></div>'
          );
        })
        .join('') +
      '</section>'
    );
  }

  function renderCertificatesSec(data, L) {
    var I = global.CVI18n;
    return (
      '<section class="cv-sec">' +
      sectionHead('certificates', L.sections.certificates) +
      data.certificates
        .map(function (rawCert) {
          var cert = I.translateCertificate(rawCert, state.lang);
          var lis = cert.items
            .map(function (c) {
              return '<li>' + marker('check') + escapeHtml(c.text) + '</li>';
            })
            .join('');
          return (
            '<div class="cv-cert-group">' +
            '<div class="cv-cert-title">' +
            escapeHtml(cert.title) +
            (cert.year ? ' (' + escapeHtml(cert.year) + ')' : '') +
            '</div>' +
            '<ul class="cv-sublist cv-sublist--check">' +
            lis +
            '</ul></div>'
          );
        })
        .join('') +
      '</section>'
    );
  }

  function renderFreelanceSec(data, L) {
    var I = global.CVI18n;
    var companyFreelance = (data.freelance || []).filter(function (f) {
      return !f.isSMPSoft;
    });
    if (!state.showFreelance || companyFreelance.length === 0) return '';

    return (
      '<section class="cv-sec">' +
      sectionHead('freelance', L.sections.freelance) +
      companyFreelance
        .map(function (f) {
          var title = I.translateFreelanceTitle(f.title, state.lang);
          var period = I.formatPeriod(f.period, state.lang);
          return (
            '<div class="cv-exp-item">' +
            '<div class="cv-exp-head">' +
            '<div class="cv-exp-top">' +
            '<span class="cv-exp-company">' +
            escapeHtml(title) +
            '</span>' +
            '<span class="cv-exp-period">' +
            escapeHtml(period) +
            '</span>' +
            '</div>' +
            '<div class="cv-exp-role">' +
            escapeHtml(L.freelanceRole) +
            '</div>' +
            '</div>' +
            '<ul class="cv-list">' +
            f.lines
              .map(function (line) {
                return '<li>' + marker('bullet') + escapeHtml(line) + '</li>';
              })
              .join('') +
            '</ul></div>'
          );
        })
        .join('') +
      '</section>'
    );
  }

  function renderLinksSec(data, L) {
    var publicUrls = getAllowedPublicUrls(data);
    if (publicUrls.length === 0) return '';
    return (
      '<section class="cv-sec">' +
      sectionHead('links', L.sections.links) +
      '<ul class="cv-list">' +
      publicUrls
        .map(function (u) {
          return (
            '<li>' +
            marker('bullet') +
            '<strong>' +
            escapeHtml(u.label) +
            ':</strong> ' +
            '<a href="' +
            escapeHtml(u.href) +
            '" target="_blank" rel="noopener noreferrer">' +
            escapeHtml(u.href) +
            '</a></li>'
          );
        })
        .join('') +
      '</ul></section>'
    );
  }

  function renderFptDoc(data) {
    var L = global.CVI18n.LABELS[state.lang] || global.CVI18n.LABELS.en;
    var logoSrc = getLogoSrc();
    var displayName = state.lang === 'ja' ? L.candidate.nameDisplay : data.profile.name;
    var yearsBadge = L.candidate.yearsBadge.replace('{years}', String(data.yearsOfExperience));

    var headerHtml =
      '<header class="doc-header">' +
      '<div class="doc-header__left">' +
      (state.showAvatar
        ? '<img class="doc-avatar" src="' + escapeHtml(data.profile.avatar) + '" alt="Avatar" />'
        : '') +
      '<div>' +
      '<h1 class="doc-name">' +
      escapeHtml(displayName) +
      '</h1>' +
      '<div class="doc-role-row">' +
      '<p class="doc-role">' +
      escapeHtml(L.candidate.roleDisplay) +
      '</p>' +
      '<span class="doc-exp-pill">' +
      escapeHtml(yearsBadge) +
      '</span>' +
      '</div>' +
      '</div>' +
      '</div>' +
      (logoSrc ? '<img class="doc-logo" src="' + escapeHtml(logoSrc) + '" alt="Logo" />' : '') +
      '</header>';

    return (
      '<article class="cv-sheet tpl-fpt-doc" id="cv-export-root" lang="' +
      escapeHtml(state.lang) +
      '">' +
      '<div class="fpt-accent-bar"></div>' +
      '<div class="doc-inner">' +
      headerHtml +
      renderProfileSec(data, L) +
      renderKnowledgeSec(data, L) +
      renderExperienceSec(data, L) +
      renderEducationSec(data, L) +
      renderCertificatesSec(data, L) +
      renderFreelanceSec(data, L) +
      renderLinksSec(data, L) +
      '</div></article>'
    );
  }

  function renderFptSlide(data) {
    var L = global.CVI18n.LABELS[state.lang] || global.CVI18n.LABELS.en;
    var logoSrc = getLogoSrc();
    var yearsBadge = L.candidate.yearsBadge.replace('{years}', String(data.yearsOfExperience));

    var bannerDecor =
      '<svg class="slide-banner__decor" viewBox="0 0 1180 82" preserveAspectRatio="none">' +
      '<path d="M780,0 Q870,41 820,82" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7"/>' +
      '<rect x="845" y="12" width="105" height="58" rx="14" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.55"/>' +
      '<circle cx="1025" cy="41" r="60" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.5"/>' +
      '</svg>';

    var bannerIcon = state.icons === 'svg' ? svgSpan('profile') : '';

    var leftIdentity =
      '<div class="slide-identity">' +
      (state.showAvatar
        ? '<img class="slide-photo" src="' + escapeHtml(data.profile.avatar) + '" alt="Avatar" />'
        : '') +
      '<h1 class="slide-name">' +
      escapeHtml(L.candidate.nameDisplay) +
      '</h1>' +
      '<p class="slide-role">' +
      escapeHtml(L.candidate.roleDisplay) +
      '</p>' +
      '<span class="slide-years-badge">' +
      escapeHtml(yearsBadge) +
      '</span>' +
      '</div>';

    return (
      '<article class="cv-sheet tpl-fpt-slide" id="cv-export-root" lang="' +
      escapeHtml(state.lang) +
      '">' +
      '<div class="fpt-accent-bar"></div>' +
      '<div class="slide-banner">' +
      bannerDecor +
      '<div class="slide-banner__title">' +
      bannerIcon +
      '<span>' +
      escapeHtml(L.candidate.bannerTitle) +
      '</span></div>' +
      (logoSrc ? '<img class="slide-banner__logo" src="' + escapeHtml(logoSrc) + '" alt="Logo" />' : '') +
      '</div>' +
      '<div class="slide-grid">' +
      '<aside class="slide-left">' +
      leftIdentity +
      renderProfileSec(data, L) +
      renderEducationSec(data, L) +
      renderCertificatesSec(data, L) +
      renderFreelanceSec(data, L) +
      renderLinksSec(data, L) +
      '</aside>' +
      '<div class="slide-right">' +
      renderKnowledgeSec(data, L) +
      renderExperienceSec(data, L) +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function render() {
    var stage = document.getElementById('cv-stage');
    if (!stage || !state.data) return;
    if (state.template === 'fpt-slide') {
      stage.innerHTML = renderFptSlide(state.data);
    } else {
      stage.innerHTML = renderFptDoc(state.data);
    }
  }

  function syncControlInputs() {
    var elTemplate = document.getElementById('ctrl-template');
    var elLang = document.getElementById('ctrl-lang');
    var elIcons = document.getElementById('ctrl-icons');
    var elLogo = document.getElementById('ctrl-logo');
    var elMask = document.getElementById('ctrl-mask');
    var elFreelance = document.getElementById('ctrl-freelance');
    var elAvatar = document.getElementById('ctrl-avatar');

    if (elTemplate) elTemplate.value = state.template;
    if (elLang) elLang.value = state.lang;
    if (elIcons) elIcons.value = state.icons;
    if (elLogo) elLogo.value = state.logoMode;
    if (elMask) elMask.checked = state.maskClients;
    if (elFreelance) elFreelance.checked = state.showFreelance;
    if (elAvatar) elAvatar.checked = state.showAvatar;
  }

  function loadData() {
    return global.CVParser.loadFromIndex('../index.html')
      .then(function (data) {
        state.data = data;
        render();
      })
      .catch(function (err) {
        var stage = document.getElementById('cv-stage');
        if (stage) {
          stage.innerHTML =
            '<div class="studio-error">' +
            '<strong>Cannot load <code>../index.html</code>.</strong><br/>' +
            'Start the local server with <code>./run-local.sh</code> and open <code>http://localhost:5500/company/</code>.<br/>' +
            '<small>Details: ' +
            escapeHtml(err.message) +
            '</small></div>';
        }
      });
  }

  function getExportOptions(target) {
    var langTag = state.lang.toUpperCase();
    if (state.template === 'fpt-slide') {
      var w = Math.max(1180, target.offsetWidth || 1180);
      var h = Math.max(686, target.scrollHeight || 686);
      return {
        margin: [0, 0, 0, 0],
        filename: 'FPT-CV-Landscape-DangThanhPhat-' + langTag + '.pdf',
        image: { type: 'jpeg', quality: 0.96 },
        html2canvas: { scale: 2, useCORS: true, scrollX: 0, scrollY: 0 },
        jsPDF: { unit: 'px', format: [w, h], orientation: 'landscape', hotfixes: ['px_scaling'] },
      };
    }
    return {
      margin: [8, 0, 8, 0],
      filename: 'FPT-CV-DangThanhPhat-' + langTag + '.pdf',
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, scrollX: 0, scrollY: 0 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: {
        mode: ['css', 'legacy'],
        avoid: ['.cv-exp-head', '.cv-proj-block', '.cv-edu-item'],
      },
    };
  }

  function setBusy(busy) {
    ['btn-export-docx', 'btn-export-pdf', 'btn-export-png'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.disabled = busy;
    });
  }

  function exportDocx() {
    if (!state.data || !global.CVDocxExporter) return;
    setBusy(true);
    global.CVDocxExporter.exportDocx(state.data, state)
      .then(function () {
        setBusy(false);
      })
      .catch(function (err) {
        setBusy(false);
        alert('DOCX export failed: ' + err.message);
      });
  }

  function exportPdf() {
    var target = document.getElementById('cv-export-root');
    if (!target || typeof global.html2pdf !== 'function') return;
    setBusy(true);
    global
      .html2pdf()
      .set(getExportOptions(target))
      .from(target)
      .save()
      .then(function () {
        setBusy(false);
      })
      .catch(function (err) {
        setBusy(false);
        alert('PDF export failed: ' + err.message);
      });
  }

  function exportPng() {
    var target = document.getElementById('cv-export-root');
    if (!target || typeof global.html2pdf !== 'function') return;
    setBusy(true);
    var opts = getExportOptions(target);
    var pngName = opts.filename.replace(/\.pdf$/i, '.png');
    global
      .html2pdf()
      .set(opts)
      .from(target)
      .toCanvas()
      .get('canvas')
      .then(function (canvas) {
        var link = document.createElement('a');
        link.download = pngName;
        link.href = canvas.toDataURL('image/png');
        link.click();
        setBusy(false);
      })
      .catch(function (err) {
        setBusy(false);
        alert('PNG export failed: ' + err.message);
      });
  }

  function printPage() {
    var styleEl = document.getElementById('studio-print-page');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'studio-print-page';
      document.head.appendChild(styleEl);
    }
    var target = document.getElementById('cv-export-root');
    if (state.template === 'fpt-slide' && target) {
      var w = Math.max(1180, target.offsetWidth || 1180);
      var h = Math.max(686, target.scrollHeight || 686);
      styleEl.textContent = '@page { size: ' + w + 'px ' + h + 'px; margin: 0; }';
    } else {
      styleEl.textContent = '@page { size: A4 portrait; margin: 8mm; }';
    }
    global.print();
  }

  function bindControls() {
    document.getElementById('ctrl-template').addEventListener('change', function (e) {
      state.template = e.target.value;
      state.showAvatar = state.template === 'fpt-slide';
      syncControlInputs();
      render();
    });

    document.getElementById('ctrl-lang').addEventListener('change', function (e) {
      state.lang = e.target.value;
      render();
    });

    document.getElementById('ctrl-icons').addEventListener('change', function (e) {
      state.icons = e.target.value;
      render();
    });

    var customLogoInput = document.getElementById('ctrl-logo-file');
    document.getElementById('ctrl-logo').addEventListener('change', function (e) {
      var val = e.target.value;
      if (val === 'custom') {
        customLogoInput.click();
      } else {
        state.logoMode = val;
        render();
      }
    });

    customLogoInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) {
        syncControlInputs();
        return;
      }
      var reader = new FileReader();
      reader.onload = function (ev) {
        state.customLogoDataUrl = ev.target.result;
        state.logoMode = 'custom';
        syncControlInputs();
        render();
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('ctrl-mask').addEventListener('change', function (e) {
      state.maskClients = e.target.checked;
      render();
    });

    document.getElementById('ctrl-freelance').addEventListener('change', function (e) {
      state.showFreelance = e.target.checked;
      render();
    });

    document.getElementById('ctrl-avatar').addEventListener('change', function (e) {
      state.showAvatar = e.target.checked;
      render();
    });

    document.getElementById('btn-reload').addEventListener('click', loadData);
    document.getElementById('btn-export-docx').addEventListener('click', exportDocx);
    document.getElementById('btn-export-pdf').addEventListener('click', exportPdf);
    document.getElementById('btn-export-png').addEventListener('click', exportPng);
    document.getElementById('btn-print').addEventListener('click', printPage);
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncControlInputs();
    bindControls();
    loadData();
  });
})(window);
