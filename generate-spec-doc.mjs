import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, BorderStyle,
  AlignmentType, ShadingType, convertInchesToTwip
} from "docx";
import { readFileSync, writeFileSync } from "fs";

const spec = JSON.parse(readFileSync("./linguaplay-functional-specification.json", "utf8"));

// ── Helpers ──────────────────────────────────────────────────────────────────

function h1(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 300, after: 120 },
  });
}

function h2(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 80 },
  });
}

function h3(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 160, after: 60 },
  });
}

function body(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: 22 })],
    spacing: { before: 60, after: 60 },
  });
}

function bullet(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: 22 })],
    bullet: { level: 0 },
    spacing: { before: 40, after: 40 },
  });
}

function subbullet(label, value) {
  return new Paragraph({
    children: [
      new TextRun({ text: `${label}: `, bold: true, size: 22 }),
      new TextRun({ text: value, size: 22 }),
    ],
    bullet: { level: 1 },
    spacing: { before: 30, after: 30 },
  });
}

function labelValue(label, value) {
  return new Paragraph({
    children: [
      new TextRun({ text: `${label}: `, bold: true, size: 22 }),
      new TextRun({ text: value, size: 22 }),
    ],
    spacing: { before: 60, after: 60 },
  });
}

function spacer() {
  return new Paragraph({ text: "", spacing: { before: 60, after: 60 } });
}

function tableHeaderCell(text) {
  return new TableCell({
    children: [new Paragraph({
      children: [new TextRun({ text, bold: true, size: 20, color: "FFFFFF" })],
      alignment: AlignmentType.CENTER,
    })],
    shading: { type: ShadingType.CLEAR, fill: "2E75B6" },
  });
}

function tableCell(text) {
  return new TableCell({
    children: [new Paragraph({
      children: [new TextRun({ text: text ?? "", size: 20 })],
    })],
  });
}

// ── Cover / Header ───────────────────────────────────────────────────────────

const fs = spec.FunctionalSpecifications;
const cover = [
  new Paragraph({
    children: [new TextRun({ text: fs.Title, bold: true, size: 48, color: "2E75B6" })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 400, after: 200 },
  }),
  labelValue("Project Name", fs.ProjectName),
  labelValue("Team", fs.Team),
  labelValue("Authors", fs.Authors.join(", ")),
  labelValue("Status", fs.Status),
  labelValue("Last Updated", fs.LastUpdated),
  spacer(),
];

// ── Version History ───────────────────────────────────────────────────────────

const vhRows = [
  new TableRow({
    children: [
      tableHeaderCell("Version"),
      tableHeaderCell("Approved By"),
      tableHeaderCell("Revision Date"),
      tableHeaderCell("Description of Change"),
      tableHeaderCell("Author"),
    ],
    tableHeader: true,
  }),
  ...spec.VersionHistory.map(v =>
    new TableRow({
      children: [
        tableCell(v.Version),
        tableCell(v.ApprovedBy),
        tableCell(v.RevisionDate),
        tableCell(v.DescriptionOfChange),
        tableCell(v.Author),
      ],
    })
  ),
];

const versionHistory = [
  h1("VERSION HISTORY"),
  new Table({
    rows: vhRows,
    width: { size: 100, type: WidthType.PERCENTAGE },
  }),
  spacer(),
];

// ── Section 1: Introduction ──────────────────────────────────────────────────

const intro = spec.Section1Introduction;

const section1 = [
  h1("1. Introduction"),

  h2("1.1 Purpose"),
  body(intro["1.1Purpose"].Description),

  h2("1.2 Scope"),
  labelValue("System Boundary", intro["1.2Scope"].SystemBoundary),
  h3("In Scope"),
  ...intro["1.2Scope"].InScope.map(bullet),
  h3("Out of Scope"),
  ...intro["1.2Scope"].OutOfScope.map(bullet),

  h2("1.3 Intended Audience"),
  ...Object.entries(intro["1.3IntendedAudience"]).map(([k, v]) => subbullet(k, v)),

  h2("1.4 Definitions, Acronyms and Terms"),
  ...Object.entries(intro["1.4DefinitionsAcronymsAndTerms"]).map(([k, v]) => subbullet(k, v)),

  h2("1.5 Reference Documents"),
  ...intro["1.5ReferenceDocuments"].map(bullet),

  h2("1.6 Document Conventions"),
  h3("Requirement Keywords"),
  ...Object.entries(intro["1.6DocumentConventions"].RequirementKeywords).map(([k, v]) => subbullet(k, v)),
  h3("Identifier Conventions"),
  ...intro["1.6DocumentConventions"].IdentifierConventions.map(bullet),
  h3("Priority Scale"),
  ...intro["1.6DocumentConventions"].PriorityScale.map(bullet),
  body(`Formatting: ${intro["1.6DocumentConventions"].Formatting}`),

  spacer(),
];

// ── Section 2: Product Overview ──────────────────────────────────────────────

const s2 = spec.Section2ProductOverview;

const section2 = [
  h1("2. Product Overview"),

  h2("2.1 Product Context"),
  body(s2["2.1ProductContext"].Summary),
  h3("Industry / Market"),
  ...s2["2.1ProductContext"].IndustryOrMarket.map(bullet),
  h3("Existing Systems and Technologies"),
  ...s2["2.1ProductContext"].ExistingSystemsAndTechnologies.map(bullet),
  body(`Background: ${s2["2.1ProductContext"].Background}`),

  h2("2.2 User Classes and Characteristics"),
  ...s2["2.2UserClassesAndCharacteristics"].UserClasses.flatMap(uc => [
    h3(uc.Class),
    body(uc.Description),
    h3("Needs"),
    ...uc.Needs.map(bullet),
    h3("Expectations"),
    ...uc.Expectations.map(bullet),
  ]),

  h2("2.3 Overview of Functional Requirements"),
  body(s2["2.3OverviewOfFunctionalRequirements"].Summary),
  ...s2["2.3OverviewOfFunctionalRequirements"].KeyFunctionalAreas.map(bullet),
  body(s2["2.3OverviewOfFunctionalRequirements"].Reference),

  h2("2.4 Overview of Data Requirements"),
  body(s2["2.4OverviewOfDataRequirements"].Summary),
  h3("Data Domains"),
  ...s2["2.4OverviewOfDataRequirements"].DataDomains.map(bullet),
  h3("Collected"),
  ...s2["2.4OverviewOfDataRequirements"].DataHandled.Collected.map(bullet),
  h3("Stored"),
  ...s2["2.4OverviewOfDataRequirements"].DataHandled.Stored.map(bullet),
  h3("Processed"),
  ...s2["2.4OverviewOfDataRequirements"].DataHandled.Processed.map(bullet),
  h3("Transmitted"),
  ...s2["2.4OverviewOfDataRequirements"].DataHandled.Transmitted.map(bullet),

  h2("2.5 Operating Environment"),
  h3("Platforms"),
  ...s2["2.5OperatingEnvironment"].Platforms.map(bullet),
  h3("Hardware"),
  ...s2["2.5OperatingEnvironment"].Hardware.map(bullet),
  h3("Software Dependencies"),
  ...s2["2.5OperatingEnvironment"].SoftwareDependencies.map(bullet),
  h3("Network"),
  ...s2["2.5OperatingEnvironment"].Network.map(bullet),
  body(`Deployment Profile: ${s2["2.5OperatingEnvironment"].DeploymentProfile}`),

  h2("2.6 General Constraints, Assumptions, Dependencies & Guidelines"),
  h3("Constraints"),
  ...s2["2.6GeneralConstraintsAssumptionsDependenciesGuidelines"].Constraints.map(bullet),
  h3("Assumptions"),
  ...s2["2.6GeneralConstraintsAssumptionsDependenciesGuidelines"].Assumptions.map(bullet),
  h3("Dependencies"),
  ...s2["2.6GeneralConstraintsAssumptionsDependenciesGuidelines"].Dependencies.map(bullet),
  h3("Guidelines"),
  ...s2["2.6GeneralConstraintsAssumptionsDependenciesGuidelines"].Guidelines.map(bullet),

  h2("2.7 Design and Implementation Constraints"),
  h3("Technical Constraints"),
  ...s2["2.7DesignAndImplementationConstraints"].TechnicalConstraints.map(bullet),
  h3("Compatibility Constraints"),
  ...s2["2.7DesignAndImplementationConstraints"].CompatibilityConstraints.map(bullet),
  h3("Architectural Constraints"),
  ...s2["2.7DesignAndImplementationConstraints"].ArchitecturalConstraints.map(bullet),

  h2("2.8 User Documentation"),
  h3("Planned Documentation"),
  ...s2["2.8UserDocumentation"].PlannedDocumentation.map(bullet),
  h3("Delivery Formats"),
  ...s2["2.8UserDocumentation"].DeliveryFormats.map(bullet),
  body(`Maintenance: ${s2["2.8UserDocumentation"].Maintenance}`),

  spacer(),
];

// ── Section 3: Specific Requirements ─────────────────────────────────────────

const s3 = spec.Section3SpecificRequirements;

const section3 = [
  h1("3. Specific Requirements"),

  h2("3.1 External Interface Requirements"),

  h3("3.1.1 User Interfaces"),
  body(s3["3.1ExternalInterfaceRequirements"]["3.1.1UserInterfaces"].Description),
  h3("Screens"),
  ...s3["3.1ExternalInterfaceRequirements"]["3.1.1UserInterfaces"].Screens.flatMap(screen => [
    subbullet("Screen", screen.ScreenName),
    subbullet("Purpose", screen.Purpose),
    ...screen.DisplayedElements.map(item => subbullet("Displayed Element", item)),
    ...screen.UserActions.map(item => subbullet("User Action", item)),
    ...screen.NavigationBehavior.map(item => subbullet("Navigation", item)),
  ]),
  h3("Input Methods"),
  ...s3["3.1ExternalInterfaceRequirements"]["3.1.1UserInterfaces"].InputMethods.map(bullet),
  h3("General Interface Requirements"),
  ...s3["3.1ExternalInterfaceRequirements"]["3.1.1UserInterfaces"].GeneralInterfaceRequirements.map(bullet),

  h3("3.1.2 Hardware Interfaces"),
  body(s3["3.1ExternalInterfaceRequirements"]["3.1.2HardwareInterfaces"].Description),
  h3("Supported Devices"),
  ...s3["3.1ExternalInterfaceRequirements"]["3.1.2HardwareInterfaces"].SupportedDevices.map(bullet),
  h3("Not Required for MVP"),
  ...s3["3.1ExternalInterfaceRequirements"]["3.1.2HardwareInterfaces"].NotRequiredForMVP.map(bullet),

  h3("3.1.3 Software Interfaces"),
  body(s3["3.1ExternalInterfaceRequirements"]["3.1.3SoftwareInterfaces"].Description),
  ...s3["3.1ExternalInterfaceRequirements"]["3.1.3SoftwareInterfaces"].DataFormats.map(bullet),
  ...s3["3.1ExternalInterfaceRequirements"]["3.1.3SoftwareInterfaces"].PersistenceInterfaces.map(bullet),

  h3("3.1.4 Communications Interfaces"),
  body(s3["3.1ExternalInterfaceRequirements"]["3.1.4CommunicationsInterfaces"].Description),
  ...s3["3.1ExternalInterfaceRequirements"]["3.1.4CommunicationsInterfaces"].Protocols.map(bullet),
  labelValue("API Style", s3["3.1ExternalInterfaceRequirements"]["3.1.4CommunicationsInterfaces"].ApiStyle),

  h2("3.2 Functional Requirements"),
  body("The following template structure applies to each functional requirement: Purpose/Description, Inputs, Processing, Outputs."),
  h3("Example"),
  labelValue("Requirement ID", s3["3.2FunctionalRequirements"]["3.2.1TemplateForFunctionalRequirements"].Example.RequirementId),
  labelValue("Purpose", s3["3.2FunctionalRequirements"]["3.2.1TemplateForFunctionalRequirements"].Example.PurposeOrDescription),
  h3("Inputs"),
  ...s3["3.2FunctionalRequirements"]["3.2.1TemplateForFunctionalRequirements"].Example.Inputs.map(bullet),
  h3("Processing"),
  ...s3["3.2FunctionalRequirements"]["3.2.1TemplateForFunctionalRequirements"].Example.Processing.map(bullet),
  h3("Outputs"),
  ...s3["3.2FunctionalRequirements"]["3.2.1TemplateForFunctionalRequirements"].Example.Outputs.map(bullet),

  h2("3.3 Performance Requirements"),
  new Table({
    rows: [
      new TableRow({
        children: [tableHeaderCell("ID"), tableHeaderCell("Requirement"), tableHeaderCell("Metric")],
        tableHeader: true,
      }),
      ...s3["3.3PerformanceRequirements"].Requirements.map(r =>
        new TableRow({ children: [tableCell(r.Id), tableCell(r.Requirement), tableCell(r.Metric)] })
      ),
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
  }),

  spacer(),

  h2("3.4 Security"),
  ...s3["3.4Security"].Requirements.map(bullet),

  h2("3.5 Usability"),
  ...s3["3.5Usability"].Requirements.map(bullet),

  h2("3.6 Other Requirements"),
  ...s3["3.6OtherRequirements"].Requirements.map(bullet),
];

// ── Assemble & Write ─────────────────────────────────────────────────────────

const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: "Calibri", size: 22 },
      },
    },
    paragraphStyles: [
      {
        id: "Heading1",
        name: "Heading 1",
        basedOn: "Normal",
        next: "Normal",
        run: { bold: true, size: 32, color: "2E75B6" },
        paragraph: {
          spacing: { before: 240, after: 120 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "2E75B6" } },
        },
      },
      {
        id: "Heading2",
        name: "Heading 2",
        basedOn: "Normal",
        next: "Normal",
        run: { bold: true, size: 26, color: "2E75B6" },
        paragraph: { spacing: { before: 200, after: 80 } },
      },
      {
        id: "Heading3",
        name: "Heading 3",
        basedOn: "Normal",
        next: "Normal",
        run: { bold: true, size: 22, color: "404040" },
        paragraph: { spacing: { before: 140, after: 60 } },
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          margin: {
            top: convertInchesToTwip(1),
            right: convertInchesToTwip(1),
            bottom: convertInchesToTwip(1),
            left: convertInchesToTwip(1),
          },
        },
      },
      children: [
        ...cover,
        ...versionHistory,
        ...section1,
        ...section2,
        ...section3,
      ],
    },
  ],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync("linguaplay-functional-specification.docx", buffer);
console.log("✅ Generated: linguaplay-functional-specification.docx");
