/* Live parser for the official /index.html CV source. */
(function (global) {
  'use strict';

  function cleanText(str) {
    return (str || '').replace(/\s+/g, ' ').trim();
  }

  function escapeHtml(str) {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function splitElementByBr(el) {
    if (!el) return [];
    var lines = [];
    var currentNodes = [];

    function flush() {
      var wrapper = document.createElement('div');
      currentNodes.forEach(function (node) {
        wrapper.appendChild(node.cloneNode(true));
      });
      var text = cleanText(wrapper.textContent);
      if (text) {
        lines.push({
          text: text,
          html: wrapper.innerHTML.trim(),
          el: wrapper,
        });
      }
      currentNodes = [];
    }

    function walk(parent) {
      Array.prototype.forEach.call(parent.childNodes, function (node) {
        if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'BR') {
          flush();
        } else if (
          node.nodeType === Node.ELEMENT_NODE &&
          node.classList &&
          node.classList.contains('tab')
        ) {
          flush();
          walk(node);
          flush();
        } else {
          currentNodes.push(node);
        }
      });
    }

    walk(el);
    flush();
    return lines;
  }

  function sanitizeInlineHtml(container) {
    var out = [];
    Array.prototype.forEach.call(container.childNodes, function (node) {
      if (node.nodeType === Node.TEXT_NODE) {
        out.push(escapeHtml(node.textContent));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === 'A') {
          var href = node.getAttribute('href') || '#';
          var label = cleanText(node.textContent);
          out.push(
            '<a href="' +
              escapeHtml(href) +
              '" target="_blank" rel="noopener noreferrer">' +
              escapeHtml(label) +
              '</a>'
          );
        } else if (node.tagName === 'B' || node.tagName === 'STRONG') {
          out.push('<strong>' + escapeHtml(cleanText(node.textContent)) + '</strong>');
        } else {
          out.push(escapeHtml(node.textContent));
        }
      }
    });
    return out
      .join('')
      .replace(/\s+/g, ' ')
      .replace(/^\s*[-+*]\s+/, '')
      .trim();
  }

  function inferSocialType(href, label) {
    var hay = (href + ' ' + label).toLowerCase();
    if (hay.indexOf('linkedin.com') !== -1) return 'linkedin';
    if (hay.indexOf('github.com') !== -1) return 'github';
    if (hay.indexOf('yellowbox.') !== -1) return 'yellowbox';
    if (hay.indexOf('tools.') !== -1) return 'tools';
    if (hay.indexOf('itblognote.com') !== -1) return 'blog';
    return 'other';
  }

  function parseProfile(doc) {
    var name = cleanText((doc.querySelector('#home .home__title') || {}).textContent);
    var profession = cleanText((doc.querySelector('#home .home__profession') || {}).textContent);
    var imgEl = doc.querySelector('#home .home__img-photo');
    var rawSrc = imgEl ? imgEl.getAttribute('src') || '' : 'assets/img/avatar-3x4.jpg';
    var avatar = rawSrc.indexOf('http') === 0 || rawSrc.indexOf('../') === 0 ? rawSrc : '../' + rawSrc;
    var summaryText = cleanText(
      (doc.querySelector('#profile .profile__description') || {}).textContent
    );
    return {
      name: name || 'DANG THANH PHAT',
      profession: profession || 'SENIOR DEVOPS | CLOUD | SRE ENGINEER',
      avatar: avatar,
      summaryText: summaryText,
    };
  }

  function parseSocials(doc) {
    return Array.prototype.map
      .call(doc.querySelectorAll('#socials .social__link'), function (a) {
        var href = a.getAttribute('href') || '';
        var label = cleanText(a.textContent);
        return {
          label: label,
          href: href,
          type: inferSocialType(href, label),
        };
      })
      .filter(function (item) {
        return Boolean(item.href);
      });
  }

  function parseEducation(doc) {
    return Array.prototype.map.call(doc.querySelectorAll('#education .education__content'), function (item) {
      var school = cleanText((item.querySelector('.education__title') || {}).textContent);
      var year = cleanText((item.querySelector('.education__year') || {}).textContent);
      var studiesEl = item.querySelector('.education__studies');
      var studies = splitElementByBr(studiesEl).map(function (line) {
        return line.text;
      });
      return { school: school, studies: studies, year: year };
    });
  }

  function parseKnowledge(doc) {
    var descEl = doc.querySelector('#knowledge .knowledge__description');
    var lines = splitElementByBr(descEl);
    var categories = [];
    var currentCategory = null;

    lines.forEach(function (line) {
      var raw = line.text;
      if (raw.indexOf('+') === 0 && currentCategory) {
        var subClean = raw.replace(/^\+\s*/, '');
        var colonIdx = subClean.indexOf(':');
        if (colonIdx !== -1) {
          currentCategory.subItems.push({
            label: subClean.slice(0, colonIdx).trim(),
            value: subClean.slice(colonIdx + 1).trim(),
          });
        } else {
          currentCategory.subItems.push({ label: '', value: subClean });
        }
        return;
      }

      var cleanLine = raw.replace(/^[-*]\s*/, '');
      var idx = cleanLine.indexOf(':');
      var catName = idx !== -1 ? cleanLine.slice(0, idx).trim() : cleanLine;
      var catValue = idx !== -1 ? cleanLine.slice(idx + 1).trim() : '';

      currentCategory = {
        category: catName,
        value: catValue,
        subItems: [],
      };
      categories.push(currentCategory);
    });

    return categories;
  }

  function parseExperience(doc) {
    return Array.prototype.map.call(doc.querySelectorAll('#experience .experience__content'), function (item) {
      var compEl = item.querySelector('.experience__company');
      var timeEl = compEl ? compEl.querySelector('.experience__company_time') : null;
      var period = timeEl ? cleanText(timeEl.textContent) : '';
      var company = '';
      if (compEl) {
        var clone = compEl.cloneNode(true);
        var timeClone = clone.querySelector('.experience__company_time');
        if (timeClone) timeClone.remove();
        company = cleanText(clone.textContent);
      }

      var role = cleanText((item.querySelector('.experience__title') || {}).textContent);
      var descEl = item.querySelector('.experience__description');
      var lines = splitElementByBr(descEl);

      var projects = [];
      var bullets = [];
      var activeProject = null;

      lines.forEach(function (line) {
        var hasBoldStar = /^\*\s*/.test(line.text) && Boolean(line.el.querySelector('b, strong'));
        if (hasBoldStar) {
          var projName = line.text.replace(/^\*\s*/, '').replace(/:$/, '').trim();
          activeProject = { name: projName, bullets: [] };
          projects.push(activeProject);
          return;
        }

        var cleanPlain = line.text.replace(/^[-*]\s*/, '').trim();
        var cleanHtml = sanitizeInlineHtml(line.el);
        var bulletObj = { text: cleanPlain, html: cleanHtml || escapeHtml(cleanPlain) };

        if (activeProject) {
          activeProject.bullets.push(bulletObj);
        } else {
          bullets.push(bulletObj);
        }
      });

      return {
        company: company,
        period: period,
        role: role,
        projects: projects,
        bullets: bullets,
      };
    });
  }

  function parseCertificates(doc) {
    return Array.prototype.map.call(doc.querySelectorAll('#certificates .certificate__content'), function (item) {
      var rawTitle = cleanText((item.querySelector('.certificate__title') || {}).textContent);
      var parts = rawTitle.split('|');
      var title = cleanText(parts[0]);
      var year = parts.length > 1 ? cleanText(parts[1]) : '';
      var descEl = item.querySelector('.certificate__description');
      var items = splitElementByBr(descEl).map(function (line) {
        var anchor = line.el.querySelector('a');
        return {
          text: line.text.replace(/^\+\s*/, '').trim(),
          href: anchor ? anchor.getAttribute('href') : '',
        };
      });
      return { title: title, year: year, items: items };
    });
  }

  function parseFreelance(doc) {
    return Array.prototype.map.call(doc.querySelectorAll('#freelancers .freelancer__content'), function (item) {
      var titleEl = item.querySelector('.freelancer__title');
      var timeEl = titleEl ? titleEl.querySelector('.experience__company_time') : null;
      var period = timeEl ? cleanText(timeEl.textContent) : '';
      var title = '';
      if (titleEl) {
        var clone = titleEl.cloneNode(true);
        var timeClone = clone.querySelector('.experience__company_time');
        if (timeClone) timeClone.remove();
        title = cleanText(clone.textContent);
      }
      var descEl = item.querySelector('.freelancer__description');
      var lines = splitElementByBr(descEl).map(function (line) {
        return line.text.replace(/^[-*]\s*/, '').trim();
      });
      return {
        title: title,
        period: period,
        lines: lines,
        isSMPSoft: /smpsoft/i.test(title),
      };
    });
  }

  function computeYearsOfExperience(experiences) {
    var currentYear = new Date().getFullYear();
    var earliest = currentYear;
    experiences.forEach(function (exp) {
      var matches = (exp.period || '').match(/\b(20\d{2})\b/g);
      if (matches) {
        matches.forEach(function (y) {
          var num = parseInt(y, 10);
          if (num < earliest) earliest = num;
        });
      }
    });
    return Math.max(5, currentYear - earliest);
  }

  function parseFromHtml(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var profile = parseProfile(doc);
    var socials = parseSocials(doc);
    var education = parseEducation(doc);
    var knowledge = parseKnowledge(doc);
    var experience = parseExperience(doc);
    var certificates = parseCertificates(doc);
    var freelance = parseFreelance(doc);
    var yearsOfExperience = computeYearsOfExperience(experience);

    return {
      profile: profile,
      socials: socials,
      education: education,
      knowledge: knowledge,
      experience: experience,
      certificates: certificates,
      freelance: freelance,
      yearsOfExperience: yearsOfExperience,
      loadedAt: new Date().toISOString(),
    };
  }

  function loadFromIndex(url) {
    var target = url || '../index.html';
    return fetch(target, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) {
          throw new Error('HTTP ' + res.status + ' while loading ' + target);
        }
        return res.text();
      })
      .then(parseFromHtml);
  }

  global.CVParser = {
    loadFromIndex: loadFromIndex,
    parseFromHtml: parseFromHtml,
  };
})(window);
