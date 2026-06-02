// Generates LinguaPlay-Security-Model.docx from linguaplay-security-model.json
// Usage: node generate-security-docx.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ShadingType,
  PageBreak,
  TabStopType,
  TabStopPosition,
  LevelFormat,
  convertInchesToTwip,
} from 'docx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JSON_PATH = path.join(__dirname, 'linguaplay-security-model.json');
const OUT_PATH = path.join(__dirname, 'LinguaPlay-Security-Model.docx');

const raw = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const sm = raw.SecurityModel;

// Color palette (Tailwind-ish slate / indigo)
const COLOR = {
  primary: '1F3A8A',     // indigo-900
  accent: '3B82F6',      // blue-500
  headerBg: '1F3A8A',
  headerText: 'FFFFFF',
  zebra: 'F1F5F9',       // slate-100
  border: 'CBD5E1',      // slate-300
  subtle: '475569',      // slate-600
  body: '0F172A',        // slate-900
  callout: 'EFF6FF',     // blue-50
};

// ---- helpers ---------------------------------------------------------------

const t = (text, opts = {}) =>
  new TextRun({
    text: String(text ?? ''),
    font: 'Calibri',
    color: opts.color ?? COLOR.body,
    bold: opts.bold ?? false,
    italics: opts.italics ?? false,
    size: opts.size ?? 22, // 11pt
    break: opts.break,
  });

const p = (children, opts = {}) =>
  new Paragraph({
    spacing: { before: opts.before ?? 60, after: opts.after ?? 80, line: 300 },
    alignment: opts.alignment ?? AlignmentType.LEFT,
    indent: opts.indent,
    children: Array.isArray(children) ? children : [children],
  });

const para = (text, opts = {}) => p([t(text, opts)], opts);

const h1 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 320, after: 160 },
    children: [new TextRun({ text, bold: true, size: 36, color: COLOR.primary, font: 'Calibri' })],
    border: {
      bottom: { color: COLOR.accent, space: 4, style: BorderStyle.SINGLE, size: 12 },
    },
  });

const h2 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 100 },
    children: [new TextRun({ text, bold: true, size: 28, color: COLOR.primary, font: 'Calibri' })],
  });

const h3 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 180, after: 80 },
    children: [new TextRun({ text, bold: true, size: 24, color: COLOR.subtle, font: 'Calibri' })],
  });

const bullet = (text, opts = {}) =>
  new Paragraph({
    spacing: { before: 20, after: 40, line: 280 },
    bullet: { level: opts.level ?? 0 },
    children: Array.isArray(text) ? text : [t(text)],
  });

const labeledBullet = (label, value) =>
  new Paragraph({
    spacing: { before: 20, after: 40, line: 280 },
    bullet: { level: 0 },
    children: [t(`${label}: `, { bold: true, color: COLOR.primary }), t(value)],
  });

// Build a fully-bordered table with a styled header row
function makeTable(headers, rows, opts = {}) {
  const colWidths = opts.colWidths ?? headers.map(() => Math.floor(9000 / headers.length));

  const border = { style: BorderStyle.SINGLE, size: 4, color: COLOR.border };
  const allBorders = {
    top: border,
    bottom: border,
    left: border,
    right: border,
    insideHorizontal: border,
    insideVertical: border,
  };

  const headerCells = headers.map(
    (h, i) =>
      new TableCell({
        width: { size: colWidths[i], type: WidthType.DXA },
        shading: { type: ShadingType.SOLID, color: COLOR.headerBg, fill: COLOR.headerBg },
        margins: { top: 100, bottom: 100, left: 120, right: 120 },
        children: [
          new Paragraph({
            children: [new TextRun({ text: h, bold: true, color: COLOR.headerText, size: 22, font: 'Calibri' })],
          }),
        ],
      }),
  );

  const bodyRows = rows.map((row, rowIdx) => {
    const fill = rowIdx % 2 === 1 ? COLOR.zebra : 'FFFFFF';
    return new TableRow({
      children: row.map(
        (cellText, colIdx) =>
          new TableCell({
            width: { size: colWidths[colIdx], type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill },
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: cellTextToParagraphs(cellText),
          }),
      ),
    });
  });

  return new Table({
    width: { size: 9000, type: WidthType.DXA },
    borders: allBorders,
    rows: [new TableRow({ tableHeader: true, children: headerCells }), ...bodyRows],
  });
}

function cellTextToParagraphs(value) {
  if (Array.isArray(value)) {
    // each element is a separate paragraph
    return value.map(
      (v) =>
        new Paragraph({
          spacing: { before: 0, after: 40, line: 260 },
          children: [t(v, { size: 20 })],
        }),
    );
  }
  return [
    new Paragraph({
      spacing: { before: 0, after: 0, line: 260 },
      children: [t(value ?? '', { size: 20 })],
    }),
  ];
}

// Risk badge color
function residualColor(level) {
  switch ((level || '').toLowerCase()) {
    case 'low':
      return '16A34A'; // green-600
    case 'medium':
      return 'D97706'; // amber-600
    case 'high':
      return 'DC2626'; // red-600
    default:
      return COLOR.subtle;
  }
}

// Callout / info box (single-cell table)
function calloutBox(title, lines) {
  const cell = new TableCell({
    width: { size: 9000, type: WidthType.DXA },
    shading: { type: ShadingType.SOLID, color: COLOR.callout, fill: COLOR.callout },
    margins: { top: 160, bottom: 160, left: 200, right: 200 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLOR.accent },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR.accent },
      left: { style: BorderStyle.SINGLE, size: 24, color: COLOR.accent },
      right: { style: BorderStyle.SINGLE, size: 4, color: COLOR.accent },
    },
    children: [
      new Paragraph({
        spacing: { after: 80 },
        children: [t(title, { bold: true, color: COLOR.primary, size: 24 })],
      }),
      ...lines.map(
        (line) =>
          new Paragraph({
            spacing: { after: 40 },
            children: [t(line, { size: 22 })],
          }),
      ),
    ],
  });
  return new Table({
    width: { size: 9000, type: WidthType.DXA },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [new TableRow({ children: [cell] })],
  });
}

// ---- content ---------------------------------------------------------------

const children = [];

// --- Title page -------------------------------------------------------------

children.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 1800, after: 200 },
    children: [t(sm.ProjectName.toUpperCase(), { bold: true, size: 56, color: COLOR.accent })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 600 },
    border: {
      bottom: { color: COLOR.accent, space: 6, style: BorderStyle.SINGLE, size: 18 },
    },
    children: [t(sm.DocumentTitle, { bold: true, size: 40, color: COLOR.primary })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 400, after: 100 },
    children: [t(`Team ${sm.TeamName}`, { bold: true, size: 28, color: COLOR.subtle })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 100 },
    children: [t(sm.TeamMembers.join(' • '), { size: 24, color: COLOR.body })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 600, after: 80 },
    children: [t(`Version ${sm.Version}`, { size: 22, color: COLOR.subtle })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
    children: [t(sm.Date, { size: 22, color: COLOR.subtle })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
    children: [t(sm.Status, { italics: true, size: 22, color: COLOR.subtle })],
  }),
  new Paragraph({ children: [new PageBreak()] }),
);

// --- Purpose / overview -----------------------------------------------------

children.push(h1('Purpose'));
children.push(para(sm.Purpose));

children.push(h2('Related Documents'));
sm.RelatedDocuments.forEach((d) => children.push(bullet(d)));

// ---- Section 1 -------------------------------------------------------------
const s1 = raw.Section1Scope;
children.push(h1(s1.Heading));
children.push(h2('System Under Evaluation'));
children.push(para(s1.SystemUnderEvaluation));

children.push(h2('Assets to Protect'));
children.push(
  makeTable(
    ['Asset', 'Sensitivity', 'Location'],
    s1.AssetsToProtect.map((a) => [a.Asset, a.Sensitivity, a.Location]),
    { colWidths: [3600, 1600, 3800] },
  ),
);

children.push(h2('Actors and Roles'));
children.push(
  makeTable(
    ['Actor', 'Trust', 'Capabilities'],
    s1.ActorsAndRoles.map((a) => [a.Actor, a.Trust, a.Capabilities]),
    { colWidths: [2600, 1800, 4600] },
  ),
);

// ---- Section 2 -------------------------------------------------------------
const s2 = raw.Section2DataFlowDiagram;
children.push(h1(s2.Heading));
children.push(para(s2.Notation, { italics: true, color: COLOR.subtle }));

children.push(h2('Trust Zones'));
s2.TrustZones.forEach((z) => {
  children.push(
    p([
      t(`${z.Id} — ${z.Name}: `, { bold: true, color: COLOR.primary }),
      t(`Members: ${z.Members.join(', ')}. `),
      t(z.Notes, { italics: true, color: COLOR.subtle }),
    ]),
  );
});

children.push(h2('External Entities'));
children.push(
  makeTable(
    ['Id', 'Name', 'Trust Zone'],
    s2.ExternalEntities.map((e) => [e.Id, e.Name, e.TrustZone]),
    { colWidths: [800, 5400, 1800] },
  ),
);

children.push(h2('Processes'));
children.push(
  makeTable(
    ['Id', 'Name', 'Source', 'Trust Zone'],
    s2.Processes.map((e) => [e.Id, e.Name, e.Source, e.TrustZone]),
    { colWidths: [800, 2600, 4200, 1400] },
  ),
);

children.push(h2('Data Stores'));
children.push(
  makeTable(
    ['Id', 'Name', 'Holds', 'Trust Zone'],
    s2.DataStores.map((e) => [e.Id, e.Name, e.Holds, e.TrustZone]),
    { colWidths: [800, 2400, 4400, 1400] },
  ),
);

children.push(h2('Data Flows'));
children.push(
  makeTable(
    ['Id', 'From', 'To', 'Data', 'Crosses Trust Boundary'],
    s2.DataFlows.map((e) => [e.Id, e.From, e.To, e.Data, e.CrossesTrustBoundary]),
    { colWidths: [700, 900, 900, 4200, 2300] },
  ),
);

children.push(h2('ASCII Diagram'));
children.push(
  new Paragraph({
    spacing: { before: 80, after: 200 },
    shading: { type: ShadingType.SOLID, color: 'F8FAFC', fill: 'F8FAFC' },
    children: s2.DiagramAsciiFallback.flatMap((line, i) => [
      new TextRun({ text: line, font: 'Consolas', size: 18, color: COLOR.body }),
      ...(i < s2.DiagramAsciiFallback.length - 1 ? [new TextRun({ break: 1 })] : []),
    ]),
  }),
);

children.push(h2('Mermaid Source'));
children.push(para('The following Mermaid source can be rendered to a diagram:', { italics: true, color: COLOR.subtle }));
children.push(
  new Paragraph({
    spacing: { before: 80, after: 200 },
    shading: { type: ShadingType.SOLID, color: 'F8FAFC', fill: 'F8FAFC' },
    children: s2.DiagramMermaid.split('\n').flatMap((line, i, arr) => [
      new TextRun({ text: line || ' ', font: 'Consolas', size: 18, color: COLOR.body }),
      ...(i < arr.length - 1 ? [new TextRun({ break: 1 })] : []),
    ]),
  }),
);

children.push(h2('Trust Boundary Crossings'));
children.push(
  makeTable(
    ['Boundary', 'Flows', 'Primary Controls'],
    s2.TrustBoundaryCrossings.map((b) => [b.Boundary, b.Flows.join(', '), b.PrimaryControls]),
    { colWidths: [2400, 1400, 5200] },
  ),
);

// ---- Section 3 -------------------------------------------------------------
const s3 = raw.Section3StrideThreatAnalysis;
children.push(h1(s3.Heading));
children.push(para(s3.Methodology));
children.push(
  calloutBox('Risk Scale', [
    `Likelihood: ${s3.RiskScale.Likelihood.join(' / ')}`,
    `Impact: ${s3.RiskScale.Impact.join(' / ')}`,
    `Residual: ${s3.RiskScale.Residual}`,
  ]),
);

// Group threats by category for nicer reading
const categoryOrder = [
  'Spoofing',
  'Tampering',
  'Repudiation',
  'InformationDisclosure',
  'DenialOfService',
  'ElevationOfPrivilege',
];
const niceCategoryName = {
  Spoofing: 'Spoofing',
  Tampering: 'Tampering',
  Repudiation: 'Repudiation',
  InformationDisclosure: 'Information Disclosure',
  DenialOfService: 'Denial of Service',
  ElevationOfPrivilege: 'Elevation of Privilege',
};

const grouped = {};
for (const th of s3.Threats) {
  (grouped[th.Category] ||= []).push(th);
}

for (const cat of categoryOrder) {
  if (!grouped[cat]) continue;
  children.push(h2(niceCategoryName[cat]));

  for (const th of grouped[cat]) {
    children.push(
      new Paragraph({
        spacing: { before: 200, after: 60 },
        children: [
          t(`${th.Id}  `, { bold: true, color: COLOR.accent, size: 24 }),
          t(th.Threat, { bold: true, size: 24 }),
        ],
      }),
    );
    children.push(labeledBullet('DFD Element', th.DFDElement));
    children.push(labeledBullet('Asset', th.Asset));
    children.push(labeledBullet('Mitigation', th.Mitigation));
    children.push(
      new Paragraph({
        spacing: { before: 20, after: 80, line: 280 },
        bullet: { level: 0 },
        children: [
          t('Likelihood: ', { bold: true, color: COLOR.primary }),
          t(`${th.Likelihood}    `),
          t('Impact: ', { bold: true, color: COLOR.primary }),
          t(`${th.Impact}    `),
          t('Residual: ', { bold: true, color: COLOR.primary }),
          t(th.Residual, { bold: true, color: residualColor(th.Residual) }),
        ],
      }),
    );
  }
}

// Summary table of all threats
children.push(h2('Threat Summary'));
children.push(
  makeTable(
    ['Id', 'Category', 'DFD Element', 'Likelihood', 'Impact', 'Residual'],
    s3.Threats.map((th) => [
      th.Id,
      niceCategoryName[th.Category] ?? th.Category,
      th.DFDElement,
      th.Likelihood,
      th.Impact,
      th.Residual,
    ]),
    { colWidths: [800, 2000, 2800, 1100, 1100, 1200] },
  ),
);

// ---- Section 4 -------------------------------------------------------------
const s4 = raw.Section4SecurityControlsSummary;
children.push(h1(s4.Heading));

children.push(h2('Transport'));
children.push(labeledBullet('HTTPS', s4.Transport.HTTPS));
children.push(labeledBullet('CSP', s4.Transport.CSP));
children.push(p([t('Other Headers:', { bold: true, color: COLOR.primary })]));
s4.Transport.OtherHeaders.forEach((hh) => children.push(bullet(hh, { level: 1 })));
children.push(p([t('Delivery Files:', { bold: true, color: COLOR.primary })]));
s4.Transport.DeliveryFiles.forEach((f) => children.push(bullet(f, { level: 1 })));

children.push(h2('Input Validation'));
Object.entries(s4.InputValidation).forEach(([k, v]) =>
  children.push(labeledBullet(k.replace(/([A-Z])/g, ' $1').trim(), v)),
);

children.push(h2('Storage'));
Object.entries(s4.Storage).forEach(([k, v]) =>
  children.push(labeledBullet(k.replace(/([A-Z])/g, ' $1').trim(), v)),
);

children.push(h2('Auth'));
Object.entries(s4.Auth).forEach(([k, v]) =>
  children.push(labeledBullet(k.replace(/([A-Z])/g, ' $1').trim(), v)),
);

// ---- Section 5 -------------------------------------------------------------
const s5 = raw.Section5ResidualRisksAndFutureWork;
children.push(h1(s5.Heading));

children.push(h2('Residual Risks'));
s5.Residual.forEach((r) => children.push(bullet(r)));

children.push(h2('Planned Hardening'));
children.push(
  makeTable(
    ['Item', 'Priority'],
    s5.PlannedHardening.map((h) => [h.Item, h.Priority]),
    { colWidths: [6800, 2200] },
  ),
);

// ---- Section 6 -------------------------------------------------------------
const s6 = raw.Section6References;
children.push(h1(s6.Heading));

children.push(h2('Internal'));
s6.Internal.forEach((r) => children.push(bullet(r)));

children.push(h2('External'));
s6.External.forEach((r) => children.push(bullet(r)));

// ---- Document --------------------------------------------------------------

const doc = new Document({
  creator: sm.TeamName,
  title: sm.DocumentTitle,
  description: sm.Purpose,
  styles: {
    default: {
      document: {
        run: { font: 'Calibri', size: 22, color: COLOR.body },
        paragraph: { spacing: { line: 300 } },
      },
    },
  },
  sections: [
    {
      properties: {
        page: {
          margin: {
            top: convertInchesToTwip(0.9),
            bottom: convertInchesToTwip(0.9),
            left: convertInchesToTwip(0.9),
            right: convertInchesToTwip(0.9),
          },
        },
      },
      children,
    },
  ],
});

const buf = await Packer.toBuffer(doc);
fs.writeFileSync(OUT_PATH, buf);
console.log(`Wrote ${OUT_PATH} (${buf.length.toLocaleString()} bytes)`);
