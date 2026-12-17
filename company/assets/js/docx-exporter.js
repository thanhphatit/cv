/* Zero-dependency browser & Node OOXML (.docx) generator synced with CVParser + CVI18n. */
(function (global) {
  'use strict';

  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function utf8Bytes(str) {
    return new TextEncoder().encode(String(str));
  }

  function u16(val) {
    return [val & 0xff, (val >>> 8) & 0xff];
  }

  function u32(val) {
    return [val & 0xff, (val >>> 8) & 0xff, (val >>> 16) & 0xff, (val >>> 24) & 0xff];
  }

  function buildZip(entries) {
    var localParts = [];
    var centralParts = [];
    var offset = 0;

    entries.forEach(function (entry) {
      var nameBytes = utf8Bytes(entry.name);
      var dataBytes =
        entry.data instanceof Uint8Array ? entry.data : utf8Bytes(entry.data || '');
      var crc = crc32(dataBytes);
      var size = dataBytes.length;

      var localHeader = new Uint8Array(
        [
          0x50, 0x4b, 0x03, 0x04, // local file header signature
          0x14, 0x00, // version needed (2.0)
          0x00, 0x08, // UTF-8 filename flag (bit 11)
          0x00, 0x00, // compression: STORE (0)
          0x00, 0x00, 0x21, 0x54, // mod time/date
        ]
          .concat(u32(crc))
          .concat(u32(size))
          .concat(u32(size))
          .concat(u16(nameBytes.length))
          .concat(u16(0))
      );

      localParts.push(localHeader, nameBytes, dataBytes);

      var centralHeader = new Uint8Array(
        [
          0x50, 0x4b, 0x01, 0x02, // central directory header
          0x14, 0x00, // version made by
          0x14, 0x00, // version needed
          0x00, 0x08, // UTF-8 flag
          0x00, 0x00, // STORE
          0x00, 0x00, 0x21, 0x54, // mod time/date
        ]
          .concat(u32(crc))
          .concat(u32(size))
          .concat(u32(size))
          .concat(u16(nameBytes.length))
          .concat(u16(0), u16(0), u16(0), u16(0))
          .concat(u32(0))
          .concat(u32(offset))
      );

      centralParts.push(centralHeader, nameBytes);
      offset += localHeader.length + nameBytes.length + size;
    });

    var centralSize = centralParts.reduce(function (sum, arr) {
      return sum + arr.length;
    }, 0);

    var eocd = new Uint8Array(
      [
        0x50, 0x4b, 0x05, 0x06,
        0x00, 0x00, 0x00, 0x00,
      ]
        .concat(u16(entries.length))
        .concat(u16(entries.length))
        .concat(u32(centralSize))
        .concat(u32(offset))
        .concat(u16(0))
    );

    var totalLen = offset + centralSize + eocd.length;
    var out = new Uint8Array(totalLen);
    var pos = 0;

    localParts.concat(centralParts, [eocd]).forEach(function (part) {
      out.set(part, pos);
      pos += part.length;
    });

    return out;
  }

  function xmlEscape(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function readImageDimensions(bytes, ext) {
    if (!bytes || bytes.length < 24) return { width: 117, height: 80 };
    if (ext === 'png' && bytes[0] === 0x89 && bytes[1] === 0x50) {
      var pw = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
      var ph = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
      if (pw > 0 && ph > 0) return { width: pw, height: ph };
    }
    if ((ext === 'jpg' || ext === 'jpeg') && bytes[0] === 0xff && bytes[1] === 0xd8) {
      var i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xff) break;
        var marker = bytes[i + 1];
        var len = (bytes[i + 2] << 8) | bytes[i + 3];
        if (marker === 0xc0 || marker === 0xc2) {
          var jh = (bytes[i + 5] << 8) | bytes[i + 6];
          var jw = (bytes[i + 7] << 8) | bytes[i + 8];
          if (jw > 0 && jh > 0) return { width: jw, height: jh };
          break;
        }
        if (len < 2) break;
        i += 2 + len;
      }
    }
    return { width: 117, height: 80 };
  }

  function fontForLang(lang) {
    return lang === 'ja' ? 'Yu Gothic' : 'Tahoma';
  }

  function wRun(text, opts) {
    var o = opts || {};
    var font = o.font || 'Tahoma';
    var sz = o.sz || '20';
    var color = o.color || '1E293B';
    var rpr = [
      '<w:rFonts w:ascii="' + xmlEscape(font) + '" w:hAnsi="' + xmlEscape(font) + '" w:eastAsia="' + xmlEscape(font) + '" w:cs="' + xmlEscape(font) + '"/>',
    ];
    if (o.bold) rpr.push('<w:b/><w:bCs/>');
    if (o.italic) rpr.push('<w:i/><w:iCs/>');
    rpr.push('<w:color w:val="' + xmlEscape(color) + '"/>');
    rpr.push('<w:sz w:val="' + xmlEscape(sz) + '"/><w:szCs w:val="' + xmlEscape(sz) + '"/>');
    if (o.underline) rpr.push('<w:u w:val="single"/>');
    return '<w:r><w:rPr>' + rpr.join('') + '</w:rPr><w:t xml:space="preserve">' + xmlEscape(text) + '</w:t></w:r>';
  }

  function wLink(rid, text, font) {
    return (
      '<w:hyperlink r:id="' +
      xmlEscape(rid) +
      '">' +
      wRun(text, { font: font, color: '0072BC', underline: true }) +
      '</w:hyperlink>'
    );
  }

  function wPara(runsXml, pprXml) {
    return '<w:p>' + (pprXml ? '<w:pPr>' + pprXml + '</w:pPr>' : '') + runsXml + '</w:p>';
  }

  function buildLogoParagraph(rid, dims) {
    var maxH = 540000; // ~57px
    var ratio = dims.width / Math.max(1, dims.height);
    var cy = maxH;
    var cx = Math.round(cy * ratio);
    return (
      '<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="80"/></w:pPr>' +
      '<w:r><w:drawing>' +
      '<wp:inline distT="0" distB="0" distL="0" distR="0">' +
      '<wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
      '<wp:docPr id="1" name="CompanyLogo"/>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
      '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="1" name="logo"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + xmlEscape(rid) + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
      '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
    );
  }

  function buildDocxBytes(data, state, logoAsset) {
    var I = global.CVI18n;
    var lang = state.lang || 'en';
    var L = I.LABELS[lang] || I.LABELS.en;
    var font = fontForLang(lang);

    var rels = [
      { id: 'rId1', type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles', target: 'styles.xml' },
      { id: 'rId2', type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering', target: 'numbering.xml' },
    ];
    var nextRid = 3;
    var logoRid = null;
    if (logoAsset && logoAsset.bytes && logoAsset.bytes.length > 0) {
      logoRid = 'rId' + nextRid++;
      rels.push({
        id: logoRid,
        type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
        target: 'media/logo.' + logoAsset.ext,
      });
    }

    var linkMap = {};
    function allocLink(url) {
      if (!linkMap[url]) {
        var rid = 'rId' + nextRid++;
        linkMap[url] = rid;
        rels.push({
          id: rid,
          type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',
          target: url,
          external: true,
        });
      }
      return linkMap[url];
    }

    function sectionTitle(title) {
      var ppr =
        '<w:keepNext/>' +
        '<w:pBdr>' +
        '<w:left w:val="single" w:sz="18" w:space="6" w:color="16325C"/>' +
        '<w:bottom w:val="single" w:sz="4" w:space="2" w:color="CBD5E1"/>' +
        '</w:pBdr>' +
        '<w:shd w:val="clear" w:color="auto" w:fill="F5F7FA"/>' +
        '<w:spacing w:before="220" w:after="100" w:line="240" w:lineRule="auto"/>';
      return wPara(wRun(title, { font: font, sz: '21', bold: true, color: '16325C' }), ppr);
    }

    var jcVal = lang === 'ja' ? 'left' : 'both';

    function bulletPara(runsXml, numId, leftIndent) {
      var ppr =
        '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="' + numId + '"/></w:numPr>' +
        '<w:ind w:left="' + leftIndent + '" w:hanging="270"/>' +
        '<w:spacing w:before="0" w:after="40" w:line="260" w:lineRule="auto"/>' +
        '<w:jc w:val="' + jcVal + '"/>';
      return wPara(runsXml, ppr);
    }

    function renderBulletRuns(bulletObj) {
      var plain = I.translateBulletPlain(bulletObj, lang);
      var parts = [];
      // Preserve clickable hyperlinks for smtp4dev, Kafka-UI, and Sutrix across all languages
      var tokens = [
        { label: 'smtp4dev', url: 'https://github.com/rnwood/smtp4dev' },
        { label: 'Kafka-UI', url: 'https://docs.kafka-ui.provectus.io' },
        { label: 'Sutrix', url: 'https://sutrixgroup.com' },
      ];
      var remaining = plain;
      while (remaining.length > 0) {
        var earliestIdx = -1;
        var matchedToken = null;
        tokens.forEach(function (tk) {
          var idx = remaining.indexOf(tk.label);
          if (idx !== -1 && (earliestIdx === -1 || idx < earliestIdx)) {
            earliestIdx = idx;
            matchedToken = tk;
          }
        });
        if (!matchedToken) {
          parts.push(wRun(remaining, { font: font }));
          break;
        }
        if (earliestIdx > 0) {
          parts.push(wRun(remaining.slice(0, earliestIdx), { font: font }));
        }
        parts.push(wLink(allocLink(matchedToken.url), matchedToken.label, font));
        remaining = remaining.slice(earliestIdx + matchedToken.label.length);
      }
      return parts.join('');
    }

    var body = [];

    // Header
    if (logoRid) {
      var dims = readImageDimensions(logoAsset.bytes, logoAsset.ext);
      body.push(buildLogoParagraph(logoRid, dims));
    }

    var displayName = lang === 'ja' ? L.candidate.nameDisplay : data.profile.name;
    var displayRole = L.candidate.roleDisplay;
    var yearsBadge = L.candidate.yearsBadge.replace('{years}', String(data.yearsOfExperience));

    body.push(
      wPara(
        wRun(displayName, { font: font, sz: '34', bold: true, color: '16325C' }),
        '<w:jc w:val="center"/><w:spacing w:before="20" w:after="30"/>'
      )
    );
    body.push(
      wPara(
        wRun(displayRole + '  |  ' + yearsBadge, { font: font, sz: '22', color: '0072BC' }),
        '<w:jc w:val="center"/><w:spacing w:before="0" w:after="140"/>'
      )
    );

    // 1. PROFILE
    body.push(sectionTitle(L.sections.profile));
    I.translateProfile(data.profile.summaryText, data.yearsOfExperience, lang).forEach(function (para) {
      body.push(
        wPara(
          wRun(para, { font: font }),
          '<w:spacing w:before="0" w:after="60" w:line="260" w:lineRule="auto"/><w:jc w:val="' + jcVal + '"/>'
        )
      );
    });

    // 2. TECHNICAL KNOWLEDGE
    body.push(sectionTitle(L.sections.knowledge));
    data.knowledge.forEach(function (cat) {
      var catTitle = I.translateCategory(cat.category, lang);
      if (cat.subItems && cat.subItems.length > 0) {
        body.push(bulletPara(wRun(catTitle + ':', { font: font, bold: true, color: '16325C' }), '1', 540));
        cat.subItems.forEach(function (sub) {
          var subLabel = I.translateSubLabel(sub.label, lang);
          var runs = subLabel
            ? wRun(subLabel + ': ', { font: font, bold: true }) + wRun(sub.value, { font: font })
            : wRun(sub.value, { font: font });
          body.push(bulletPara(runs, '2', 900));
        });
      } else {
        body.push(
          bulletPara(
            wRun(catTitle + ': ', { font: font, bold: true, color: '16325C' }) +
              wRun(cat.value, { font: font }),
            '1',
            540
          )
        );
      }
    });

    // 3. WORK EXPERIENCE
    body.push(sectionTitle(L.sections.experience));
    data.experience.forEach(function (exp) {
      var isFpt = /FPT/i.test(exp.company);
      var companyName = isFpt
        ? exp.company
        : I.maskClientName(exp.company, lang, state.maskClients);
      var period = I.formatPeriod(exp.period, lang);
      var role = I.translateRole(exp.role, lang);

      body.push(
        wPara(
          wRun(companyName, { font: font, sz: '21', bold: true, color: '16325C' }) +
            wRun('   (' + period + ')', { font: font, sz: '19', color: '475569' }),
          '<w:keepNext/><w:spacing w:before="120" w:after="20"/>'
        )
      );
      body.push(
        wPara(
          wRun(role, { font: font, bold: true, color: '0072BC' }),
          '<w:keepNext/><w:spacing w:before="0" w:after="50"/>'
        )
      );

      if (exp.projects && exp.projects.length > 0) {
        exp.projects.forEach(function (proj) {
          var projTitle = I.maskClientName(proj.name, lang, state.maskClients);
          body.push(
            wPara(
              wRun('■ ' + projTitle, { font: font, bold: true, color: '16325C' }),
              '<w:keepNext/><w:ind w:left="360"/><w:spacing w:before="60" w:after="20"/>'
            )
          );
          proj.bullets.forEach(function (b) {
            body.push(
              wPara(
                wRun('- ', { font: font }) + renderBulletRuns(b),
                '<w:ind w:left="720" w:hanging="220"/><w:spacing w:before="0" w:after="35" w:line="250" w:lineRule="auto"/><w:jc w:val="' + jcVal + '"/>'
              )
            );
          });
        });
      }

      if (exp.bullets && exp.bullets.length > 0) {
        exp.bullets.forEach(function (b) {
          body.push(bulletPara(renderBulletRuns(b), '1', 540));
        });
      }
    });

    // 4. EDUCATION
    body.push(sectionTitle(L.sections.education));
    data.education
      .slice()
      .reverse()
      .forEach(function (rawEdu) {
        var edu = I.translateEducation(rawEdu, lang);
        var suffix = ' – ' + edu.studies.join(' / ') + (edu.year ? ' (' + edu.year + ')' : '');
        body.push(
          bulletPara(
            wRun(edu.school, { font: font, bold: true, color: '16325C' }) +
              wRun(suffix, { font: font }),
            '1',
            540
          )
        );
      });

    // 5. CERTIFICATES
    body.push(sectionTitle(L.sections.certificates));
    data.certificates.forEach(function (rawCert) {
      var cert = I.translateCertificate(rawCert, lang);
      body.push(
        bulletPara(
          wRun(cert.title, { font: font, bold: true, color: '16325C' }) +
            (cert.year ? wRun(' (' + cert.year + ')', { font: font }) : ''),
          '1',
          540
        )
      );
      cert.items.forEach(function (item) {
        body.push(bulletPara(wRun(item.text, { font: font }), '3', 900));
      });
    });

    // 6. FREELANCE
    var companyFreelance = (data.freelance || []).filter(function (f) {
      return !f.isSMPSoft;
    });
    if (state.showFreelance && companyFreelance.length > 0) {
      body.push(sectionTitle(L.sections.freelance));
      companyFreelance.forEach(function (f) {
        var title = I.translateFreelanceTitle(f.title, lang);
        var period = I.formatPeriod(f.period, lang);
        body.push(
          wPara(
            wRun(title, { font: font, bold: true, color: '16325C' }) +
              wRun('   (' + period + ')', { font: font, sz: '19', color: '475569' }),
            '<w:keepNext/><w:spacing w:before="80" w:after="20"/>'
          )
        );
        body.push(
          wPara(
            wRun(L.freelanceRole, { font: font, bold: true, color: '0072BC' }),
            '<w:keepNext/><w:spacing w:before="0" w:after="40"/>'
          )
        );
        f.lines.forEach(function (line) {
          body.push(bulletPara(wRun(line, { font: font }), '1', 540));
        });
      });
    }

    // 7. PUBLIC LINKS (Blog, YellowBox, Tools only)
    var allowedTypes = { blog: 'Blog', yellowbox: 'YellowBox', tools: 'Tools' };
    var publicUrls = (data.socials || []).filter(function (s) {
      return Boolean(allowedTypes[s.type]);
    });
    if (publicUrls.length > 0) {
      body.push(sectionTitle(L.sections.links));
      publicUrls.forEach(function (s) {
        var rid = allocLink(s.href);
        body.push(
          bulletPara(
            wRun(allowedTypes[s.type] + ': ', { font: font, bold: true }) + wLink(rid, s.href, font),
            '1',
            540
          )
        );
      });
    }

    var documentXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
      'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">' +
      '<w:body>' +
      body.join('') +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1008" w:right="1008" w:bottom="1008" w:left="1152"/></w:sectPr>' +
      '</w:body></w:document>';

    var relsXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      rels
        .map(function (r) {
          return (
            '<Relationship Id="' +
            xmlEscape(r.id) +
            '" Type="' +
            xmlEscape(r.type) +
            '" Target="' +
            xmlEscape(r.target) +
            '"' +
            (r.external ? ' TargetMode="External"' : '') +
            '/>'
          );
        })
        .join('') +
      '</Relationships>';

    var stylesXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal">' +
      '<w:name w:val="Normal"/>' +
      '<w:rPr><w:rFonts w:ascii="' + xmlEscape(font) + '" w:hAnsi="' + xmlEscape(font) + '" w:eastAsia="' + xmlEscape(font) + '"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>' +
      '</w:style></w:styles>';

    var numberingXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="●"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="540" w:hanging="270"/></w:pPr></w:lvl></w:abstractNum>' +
      '<w:abstractNum w:abstractNumId="2"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="★"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="900" w:hanging="270"/></w:pPr></w:lvl></w:abstractNum>' +
      '<w:abstractNum w:abstractNumId="3"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="✔"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="900" w:hanging="270"/></w:pPr></w:lvl></w:abstractNum>' +
      '<w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num>' +
      '<w:num w:numId="2"><w:abstractNumId w:val="2"/></w:num>' +
      '<w:num w:numId="3"><w:abstractNumId w:val="3"/></w:num>' +
      '</w:numbering>';

    var contentTypesXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Default Extension="jpeg" ContentType="image/jpeg"/>' +
      '<Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
      '</Types>';

    var rootRelsXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>';

    var entries = [
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'word/document.xml', data: documentXml },
      { name: 'word/_rels/document.xml.rels', data: relsXml },
      { name: 'word/styles.xml', data: stylesXml },
      { name: 'word/numbering.xml', data: numberingXml },
    ];
    if (logoRid && logoAsset) {
      entries.push({ name: 'word/media/logo.' + logoAsset.ext, data: logoAsset.bytes });
    }

    return buildZip(entries);
  }

  function decodeDataUrl(dataUrl) {
    var m = /^data:image\/(png|jpeg|jpg);base64,(.+)$/i.exec(dataUrl || '');
    if (!m) return null;
    var ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
    var bin = atob(m[2]);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return { ext: ext, bytes: bytes };
  }

  function resolveLogoAsset(state) {
    if (state.logoMode === 'none') {
      return Promise.resolve(null);
    }
    if (state.logoMode === 'custom' && state.customLogoDataUrl) {
      return Promise.resolve(decodeDataUrl(state.customLogoDataUrl));
    }
    return fetch('assets/logos/fpt-logo.jpg', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) return null;
        return res.arrayBuffer().then(function (buf) {
          return { ext: 'jpg', bytes: new Uint8Array(buf) };
        });
      })
      .catch(function () {
        return null;
      });
  }

  function exportDocx(data, state) {
    return resolveLogoAsset(state).then(function (logoAsset) {
      var zipBytes = buildDocxBytes(data, state, logoAsset);
      var blob = new Blob([zipBytes], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      var langTag = (state.lang || 'en').toUpperCase();
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'FPT-CV-DangThanhPhat-' + langTag + '.docx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 2000);
    });
  }

  global.CVDocxExporter = {
    buildDocxBytes: buildDocxBytes,
    exportDocx: exportDocx,
  };
})(window);
