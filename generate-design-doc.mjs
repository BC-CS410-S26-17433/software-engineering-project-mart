import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, BorderStyle,
  AlignmentType, ShadingType, convertInchesToTwip, PageBreak
} from "docx";
import { readFileSync, writeFileSync } from "fs";

const design = JSON.parse(readFileSync("./linguaplay-design-document.json", "utf8"));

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

function bullet(text, level = 0) {
  return new Paragraph({
    children: [new TextRun({ text, size: 22 })],
    bullet: { level },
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

function codeBlock(text) {
  return text.split("\n").map(line => new Paragraph({
    children: [new TextRun({ text: line, size: 18, font: "Courier New" })],
    spacing: { before: 0, after: 0 },
  }));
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

const doc_meta = design.DesignDocument;
const cover = [
  new Paragraph({
    children: [new TextRun({ text: doc_meta.DocumentTitle, bold: true, size: 48, color: "2E75B6" })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 400, after: 200 },
  }),
  labelValue("Project Name", doc_meta.ProjectName),
  labelValue("Team", doc_meta.TeamName),
  labelValue("Team Members", doc_meta.TeamMembers.join(", ")),
  labelValue("Date", doc_meta.Date),
  labelValue("Version", doc_meta.Version),
  labelValue("Status", doc_meta.Status),
  spacer(),
  body(doc_meta.Purpose),
  spacer(),
];

// ── Section 1: Introduction ──────────────────────────────────────────────────

const s1 = design.Section1Introduction;

const section1 = [
  h1("1. Introduction"),
  
  h2("1.1 Overview"),
  body(s1.Overview),
  
  h2("1.2 Purpose"),
  body(s1.Purpose),
  
  h2("1.3 Scope"),
  body(s1.Scope),
  
  h2("1.4 Out of Scope and Future Considerations"),
  h3("Out of Scope for MVP"),
  ...s1.OutOfScopeAndFutureConsiderations.OutOfScopeMVP.map(item => bullet(item)),
  
  h3("Future Enhancement Opportunities"),
  ...s1.OutOfScopeAndFutureConsiderations.FutureEnhancementOpportunities.map(item => bullet(item)),
  
  h2("1.5 Target Learner Context"),
  body(s1.TargetLearnerContext),
  
  h2("1.6 Intended Audience"),
  ...s1.IntendedAudience.map(audience => bullet(audience)),
  
  spacer(),
];

// ── Section 2: System Overview ───────────────────────────────────────────────

const s2 = design.Section2SystemOverviewArchitecturalDesign;

const section2 = [
  h1("2. System Overview (Architectural Design)"),
  
  h2("2.1 Architecture Style"),
  body(s2.ArchitectureStyle),
  
  h2("2.2 Technology Direction"),
  ...Object.entries(s2.TechnologyDirection).map(([k, v]) => labelValue(k, v)),
  
  h2("2.3 High-Level Description"),
  body(s2.HighLevelDescription),
  
  h2("2.4 Major Components"),
  ...s2.MajorComponents.flatMap(comp => [
    h3(comp.Name),
    ...comp.Responsibilities.map(resp => bullet(resp)),
  ]),
  
  h2("2.5 Project Structure"),
  h3("Root Folders"),
  ...s2.ProjectStructure.RootFolders.map(folder => bullet(folder)),
  
  h3("Suggested Core Files"),
  ...s2.ProjectStructure.SuggestedCoreFiles.map(file => bullet(file)),
  
  h2("2.6 Build and Run Overview"),
  h3("Prerequisites"),
  ...s2.BuildAndRunOverview.Prerequisites.map(prereq => bullet(prereq)),
  
  h3("Developer Workflow"),
  ...s2.BuildAndRunOverview.DeveloperWorkflow.map(step => bullet(step)),
  
  h2("2.7 Technology Selection and Tradeoffs"),
  body(`Chosen Stack: ${s2.TechnologySelectionAndTradeoffs.ChosenStack}`),
  
  h3("Selection Rationale"),
  ...s2.TechnologySelectionAndTradeoffs.SelectionRationale.map(reason => bullet(reason)),
  
  h3("Evaluated Alternatives"),
  ...s2.TechnologySelectionAndTradeoffs.EvaluatedAlternatives.flatMap(alt => [
    h3(alt.Option),
    h3("Pros"),
    ...alt.Pros.map(pro => bullet(pro, 1)),
    h3("Cons"),
    ...alt.Cons.map(con => bullet(con, 1)),
    body(`Decision: ${alt.Decision}`),
  ]),
  
  h3("Risks and Mitigation"),
  ...s2.TechnologySelectionAndTradeoffs.RisksAndMitigation.map(risk => bullet(risk)),
  
  spacer(),
];

// ── Section 3: Stakeholders ──────────────────────────────────────────────────

const s3 = design.Section3StakeholdersArchitecturalDesign;

const section3 = [
  h1("3. Stakeholders (Architectural Design)"),
  
  ...s3.Stakeholders.flatMap(stakeholder => [
    h2(stakeholder.Stakeholder),
    h3("Concerns"),
    ...stakeholder.Concerns.map(concern => bullet(concern)),
  ]),
  
  spacer(),
];

// ── Section 4: Quality Attributes ────────────────────────────────────────────

const s4 = design.Section4QualityAttributesArchitecturalDesign;

const section4 = [
  h1("4. Quality Attributes (Architectural Design)"),
  
  ...s4.Attributes.flatMap(attr => [
    h2(attr.Name),
    body(attr.DesignResponse),
  ]),
  
  spacer(),
];

// ── Section 5: Detailed Component Designs ────────────────────────────────────

const s5 = design.Section5DetailedComponentDesignsDetailedDesign;

const section5 = [
  h1("5. Detailed Component Designs (Detailed Design)"),
  
  // UI Layer
  h2("5.1 UI Layer"),
  body(s5["5.1UILayer"].Overview),
  h3("Design Considerations"),
  ...s5["5.1UILayer"].DesignConsiderations.map(item => bullet(item)),
  body(s5["5.1UILayer"].ClassDiagramDescription),
  body(s5["5.1UILayer"].SequenceDiagramDescription),
  
  // Gameplay Engine
  h2("5.2 Gameplay Engine"),
  body(s5["5.2GameplayEngine"].Overview),
  h3("Design Considerations"),
  ...s5["5.2GameplayEngine"].DesignConsiderations.map(item => bullet(item)),
  body(s5["5.2GameplayEngine"].ClassDiagramDescription),
  
  h3("Gameplay Rules Specification"),
  h3("Difficulty Profiles"),
  new Table({
    rows: [
      new TableRow({
        children: [
          tableHeaderCell("Difficulty"),
          tableHeaderCell("Rounds"),
          tableHeaderCell("Time/Round"),
          tableHeaderCell("Choices"),
          tableHeaderCell("Focus"),
        ],
        tableHeader: true,
      }),
      ...s5["5.2GameplayEngine"].GameplayRulesSpecification.DifficultyProfiles.map(dp =>
        new TableRow({
          children: [
            tableCell(dp.Difficulty),
            tableCell(dp.RoundCount.toString()),
            tableCell(dp.TimePerRoundSeconds.toString()),
            tableCell(dp.AnswerChoiceCount.toString()),
            tableCell(dp.DeckFocus),
          ],
        })
      ),
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
  }),
  spacer(),
  
  h3("Scoring Rules"),
  labelValue("Correct Answer Base Points", s5["5.2GameplayEngine"].GameplayRulesSpecification.ScoringRules.CorrectBasePoints.toString()),
  labelValue("Speed Bonus", s5["5.2GameplayEngine"].GameplayRulesSpecification.ScoringRules.SpeedBonus),
  labelValue("Wrong Answer Penalty", s5["5.2GameplayEngine"].GameplayRulesSpecification.ScoringRules.WrongAnswerPenalty.toString()),
  labelValue("Timeout Penalty", s5["5.2GameplayEngine"].GameplayRulesSpecification.ScoringRules.TimeoutPenalty.toString()),
  labelValue("Streak Bonus", s5["5.2GameplayEngine"].GameplayRulesSpecification.ScoringRules.StreakBonus),
  
  h3("Round Resolution Rules"),
  ...s5["5.2GameplayEngine"].GameplayRulesSpecification.RoundResolutionRules.map(rule => bullet(rule)),
  
  h3("Mastery Rules"),
  ...s5["5.2GameplayEngine"].GameplayRulesSpecification.MasteryRules.map(rule => bullet(rule)),
  
  // Deck Repository
  h2("5.3 Deck Repository"),
  body(s5["5.3DeckRepository"].Overview),
  h3("Design Considerations"),
  ...s5["5.3DeckRepository"].DesignConsiderations.map(item => bullet(item)),
  
  h3("Content Authoring Standard"),
  h3("Language Decks"),
  ...s5["5.3DeckRepository"].ContentAuthoringStandard.LanguageDecks.map(item => bullet(item)),
  
  h3("Required Card Fields"),
  ...s5["5.3DeckRepository"].ContentAuthoringStandard.RequiredCardFields.map(field => bullet(field)),
  
  h3("Optional Card Fields"),
  ...s5["5.3DeckRepository"].ContentAuthoringStandard.OptionalCardFields.map(field => bullet(field)),
  
  h3("Language-Specific Rules"),
  ...s5["5.3DeckRepository"].ContentAuthoringStandard.LanguageSpecificRules.map(rule => bullet(rule)),
  
  h3("Image Standards"),
  labelValue("Formats", s5["5.3DeckRepository"].ContentAuthoringStandard.ImageStandards.Formats.join(", ")),
  labelValue("Target Aspect Ratio", s5["5.3DeckRepository"].ContentAuthoringStandard.ImageStandards.TargetAspectRatio),
  labelValue("Recommended Minimum Size", s5["5.3DeckRepository"].ContentAuthoringStandard.ImageStandards.RecommendedMinimumSize),
  labelValue("Naming Convention", s5["5.3DeckRepository"].ContentAuthoringStandard.ImageStandards.NamingConvention),
  labelValue("Fallback Behavior", s5["5.3DeckRepository"].ContentAuthoringStandard.ImageStandards.FallbackBehavior),
  
  // Progress Service
  h2("5.4 Progress Service"),
  body(s5["5.4ProgressService"].Overview),
  h3("Design Considerations"),
  ...s5["5.4ProgressService"].DesignConsiderations.map(item => bullet(item)),
  
  h3("Storage Schema"),
  labelValue("Storage Version", s5["5.4ProgressService"].StorageSchema.StorageVersion),
  h3("Storage Keys"),
  ...s5["5.4ProgressService"].StorageSchema.StorageKeys.map(key => bullet(key)),
  
  h3("Failure Handling"),
  ...s5["5.4ProgressService"].StorageSchema.FailureHandling.map(item => bullet(item)),
  
  spacer(),
];

// ── Section 6: Data Model ────────────────────────────────────────────────────

const s6 = design.Section6DataModelDetailedDesign;

const section6 = [
  h1("6. Data Model (Detailed Design)"),
  
  h2("6.1 Entities"),
  ...s6.Entities.flatMap(entity => [
    h3(entity.Entity),
    body(entity.Description),
    h3("Attributes"),
    ...entity.Attributes.map(attr => bullet(attr)),
  ]),
  
  h2("6.2 Relationships"),
  ...s6.Relationships.map(rel => bullet(rel)),
  
  h2("6.3 Constraints"),
  ...s6.Constraints.map(constraint => bullet(constraint)),
  
  h2("6.4 Sample Deck Data"),
  body(`Deck ID: ${s6.SampleDeckData.deckId}`),
  new Table({
    rows: [
      new TableRow({
        children: [
          tableHeaderCell("ID"),
          tableHeaderCell("Word"),
          tableHeaderCell("Translation"),
          tableHeaderCell("Difficulty"),
          tableHeaderCell("Topic"),
        ],
        tableHeader: true,
      }),
      ...s6.SampleDeckData.cards.map(card =>
        new TableRow({
          children: [
            tableCell(card.id),
            tableCell(card.targetWord),
            tableCell(card.translation),
            tableCell(card.difficulty),
            tableCell(card.topic),
          ],
        })
      ),
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
  }),
  
  spacer(),
];

// ── Section 7: User Interface Design ─────────────────────────────────────────

const s7 = design.Section7UserInterfaceDesignDetailedDesign;

const section7 = [
  h1("7. User Interface Design (Detailed Design)"),
  
  h2("7.1 Interaction Rules"),
  h3("Feedback Timing"),
  labelValue("Correct", `${s7.InteractionRules.FeedbackTiming.CorrectMs}ms`),
  labelValue("Incorrect", `${s7.InteractionRules.FeedbackTiming.IncorrectMs}ms`),
  labelValue("Timeout", `${s7.InteractionRules.FeedbackTiming.TimeoutMs}ms`),
  
  h3("Input Behavior"),
  ...s7.InteractionRules.InputBehavior.map(behavior => bullet(behavior)),
  
  h3("Loading and Empty States"),
  ...s7.InteractionRules.LoadingAndEmptyStates.map(state => bullet(state)),
  
  h2("7.2 Screens"),
  ...s7.Screens.flatMap(screen => [
    h3(screen.Screen),
    labelValue("Purpose", screen.Purpose),
    h3("Elements"),
    ...screen.Elements.map(elem => bullet(elem)),
    h3("Primary Actions"),
    ...screen.PrimaryActions.map(action => bullet(action)),
  ]),
  
  h2("7.3 Usability Notes"),
  ...s7.UsabilityNotes.map(note => bullet(note)),
  
  h2("7.4 Localization for American Learners"),
  h3("Spanish Card Standards"),
  ...s7.LocalizationForAmericanLearners.SpanishCardStandards.map(std => bullet(std)),
  
  h3("UI Language and Instructions"),
  ...s7.LocalizationForAmericanLearners.UILanguageAndInstructions.map(item => bullet(item)),
  
  spacer(),
];

// ── Section 8: Error Handling ────────────────────────────────────────────────

const s8 = design.Section8ErrorHandlingAndExceptionManagementDetailedDesign;

const section8 = [
  h1("8. Error Handling and Exception Management (Detailed Design)"),
  
  h2("8.1 Error Handling Strategies"),
  ...s8.ErrorHandlingStrategies.map(strategy => bullet(strategy)),
  
  h2("8.2 Common Errors"),
  new Table({
    rows: [
      new TableRow({
        children: [tableHeaderCell("Code"), tableHeaderCell("Meaning")],
        tableHeader: true,
      }),
      ...s8.CommonErrors.map(err =>
        new TableRow({
          children: [tableCell(err.Code), tableCell(err.Meaning)],
        })
      ),
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
  }),
  spacer(),
  
  h2("8.3 User-Facing Error Messages"),
  ...s8.UserFacingErrorMessages.map(msg => bullet(msg)),
  
  spacer(),
];

// ── Section 9: Security Design ───────────────────────────────────────────────

const s9 = design.Section9SecurityDesignDetailedDesign;

const section9 = [
  h1("9. Security Design (Detailed Design)"),
  
  h2("9.1 Security Approach"),
  ...s9.SecurityApproach.map(approach => bullet(approach)),
  
  h2("9.2 Authentication"),
  body(s9.Authentication),
  
  h2("9.3 Authorization"),
  body(s9.Authorization),
  
  h2("9.4 Auditing"),
  body(s9.Auditing),
  
  spacer(),
];

// ── Section 10: Performance Optimization ─────────────────────────────────────

const s10 = design.Section10PerformanceOptimizationDetailedDesign;

const section10 = [
  h1("10. Performance Optimization (Detailed Design)"),
  
  h2("10.1 Optimization Strategies"),
  ...s10.OptimizationStrategies.map(strategy => bullet(strategy)),
  
  h2("10.2 Performance Targets"),
  ...s10.PerformanceTargets.map(target => bullet(target)),
  
  spacer(),
];

// ── Section 11: Deployment Architecture ──────────────────────────────────────

const s11 = design.Section11DeploymentArchitectureDetailedDesign;

const section11 = [
  h1("11. Deployment Architecture (Detailed Design)"),
  
  h2("11.1 Deployment Model"),
  body(s11.DeploymentModel),
  
  h2("11.2 Deployment Description"),
  body(s11.DeploymentDescription),
  
  h2("11.3 Deployment Elements"),
  ...s11.DeploymentElements.map(elem => bullet(elem)),
  
  h2("11.4 Environment Configuration"),
  h3("Development"),
  body(s11.EnvironmentConfiguration.Development),
  h3("Staging"),
  body(s11.EnvironmentConfiguration.Staging),
  h3("Production"),
  body(s11.EnvironmentConfiguration.Production),
  
  h2("11.5 Release Process"),
  ...s11.ReleaseProcess.map(step => bullet(step)),
  
  h2("11.6 Future Expansion"),
  body(s11.FutureExpansion),
  
  spacer(),
];

// ── Section 12: Integration and Interfaces ───────────────────────────────────

const s12 = design.Section12IntegrationAndInterfacesDetailedDesign;

const section12 = [
  h1("12. Integration and Interfaces (Detailed Design)"),
  
  h2("12.1 Interfaces"),
  ...s12.Interfaces.flatMap(intf => [
    h3(intf.Interface),
    labelValue("Type", intf.Type),
    labelValue("Format", intf.Format),
    labelValue("Purpose", intf.Purpose),
    labelValue("Input", intf.Contract.Input),
    labelValue("Output", intf.Contract.Output),
  ]),
  
  h2("12.2 Future Integrations"),
  ...s12.FutureIntegrations.map(future => bullet(future)),
  
  spacer(),
];

// ── Section 13: Testing Strategy ─────────────────────────────────────────────

const s13 = design.Section13TestingStrategyDetailedDesign;

const section13 = [
  h1("13. Testing Strategy (Detailed Design)"),
  
  h2("13.1 Testing Approach"),
  h3("Unit Testing"),
  ...s13.TestingApproach.UnitTesting.map(test => bullet(test)),
  
  h3("Integration Testing"),
  ...s13.TestingApproach.IntegrationTesting.map(test => bullet(test)),
  
  h3("System Testing"),
  ...s13.TestingApproach.SystemTesting.map(test => bullet(test)),
  
  h3("Acceptance Testing"),
  ...s13.TestingApproach.AcceptanceTesting.map(test => bullet(test)),
  
  h2("13.2 Suggested Tools"),
  ...s13.SuggestedTools.map(tool => bullet(tool)),
  
  h2("13.3 Acceptance Criteria Checklist"),
  ...s13.AcceptanceCriteriaChecklist.map(item => bullet(item)),
  
  h2("13.4 Risk-Based Testing Strategy"),
  ...s13.RiskBasedTestingStrategy.HighestRiskAreas.flatMap(risk => [
    h3(risk.RiskArea),
    labelValue("Impact", risk.Impact),
    labelValue("Test Coverage", risk.TestCoverage),
    labelValue("Test Count", risk.TestCount),
  ]),
  
  spacer(),
];

// ── Section 14: Maintenance and Support ──────────────────────────────────────

const s14 = design.Section14MaintenanceAndSupportDetailedDesign;

const section14 = [
  h1("14. Maintenance and Support (Detailed Design)"),
  
  h2("14.1 Maintenance Practices"),
  ...s14.MaintenancePractices.map(practice => bullet(practice)),
  
  h2("14.2 Support Plan"),
  body(s14.SupportPlan),
  
  h2("14.3 Team Workflow and Collaboration"),
  h3("Component Ownership"),
  ...s14.TeamWorkflowAndCollaboration.ComponentOwnership.map(owner => bullet(owner)),
  
  h3("Git Workflow"),
  ...s14.TeamWorkflowAndCollaboration.GitWorkflow.map(item => bullet(item)),
  
  h3("Code Review Criteria"),
  ...s14.TeamWorkflowAndCollaboration.CodeReviewCriteria.map(criterion => bullet(criterion)),
  
  h3("Meeting Cadence"),
  ...s14.TeamWorkflowAndCollaboration.MeetingCadence.map(meeting => bullet(meeting)),
  
  h2("14.4 Debugging and Observability Strategy"),
  h3("Development Logging"),
  ...s14.DebuggingAndObservabilityStrategy.DevelopmentLogging.map(log => bullet(log)),
  
  h3("Error Handling"),
  ...s14.DebuggingAndObservabilityStrategy.ErrorHandling.map(item => bullet(item)),
  
  h3("Local Storage Diagnostics"),
  ...s14.DebuggingAndObservabilityStrategy.LocalStorageDiagnostics.map(item => bullet(item)),
  
  h2("14.5 Assumptions and Constraints"),
  h3("Key Assumptions"),
  ...s14.AssumptionsAndConstraints.KeyAssumptions.map(assumption => bullet(assumption)),
  
  h3("Constraints and Limitations"),
  ...s14.AssumptionsAndConstraints.ConstraintsAndLimitations.map(constraint => bullet(constraint)),
  
  h3("Success Criteria"),
  ...s14.AssumptionsAndConstraints.SuccessCriteria.map(criterion => bullet(criterion)),
  
  h2("14.6 Post-MVP Enhancements"),
  h3("Future Features"),
  ...s14.PostMVPEnhancements.FutureFeatures.map(feature => bullet(feature)),
  
  h2("14.7 Build and Run Commands"),
  labelValue("Install", s14.BuildAndRunCommands.Install),
  labelValue("Develop", s14.BuildAndRunCommands.Develop),
  labelValue("Build", s14.BuildAndRunCommands.Build),
  labelValue("Preview", s14.BuildAndRunCommands.Preview),
  
  spacer(),
];

// ── Section 15: Glossary ─────────────────────────────────────────────────────

const s15 = design.Section15Glossary;

const section15 = [
  h1("15. Glossary"),
  
  new Table({
    rows: [
      new TableRow({
        children: [tableHeaderCell("Term"), tableHeaderCell("Definition")],
        tableHeader: true,
      }),
      ...s15.Terms.map(term =>
        new TableRow({
          children: [tableCell(term.Term), tableCell(term.Definition)],
        })
      ),
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
  }),
  
  spacer(),
];

// ── Section 16: References ───────────────────────────────────────────────────

const s16 = design.Section16References;

const section16 = [
  h1("16. References"),
  ...s16.References.map(ref => bullet(ref)),
];

// ── Section 17: Detailed Design Addendum ────────────────────────────────────

const add = design.DetailedDesignAddendum;

const section17 = [
  new Paragraph({ children: [new PageBreak()] }),
  h1("17. Detailed Design Addendum"),
  body(add.Purpose),

  h2("17.1 Answer Authority Recommendation"),
  labelValue("Question", add.A9AnswerAuthorityRecommendation.Question),
  body(add.A9AnswerAuthorityRecommendation.Recommendation),
  h3("Rationale"),
  ...add.A9AnswerAuthorityRecommendation.Rationale.map(item => bullet(item)),
  h3("Implementation Decision"),
  ...Object.entries(add.A9AnswerAuthorityRecommendation.ImplementationDecision).map(([key, value]) => labelValue(key, value)),
  h3("Tradeoffs"),
  ...add.A9AnswerAuthorityRecommendation.Tradeoffs.map(item => bullet(item)),
  body(add.A9AnswerAuthorityRecommendation.SuggestedDesignDocWording),

  h2("17.2 Component Props and State Specification"),
  body(add.A1ComponentPropsAndState.Overview),
  h3("Custom Hooks"),
  ...add.A1ComponentPropsAndState.CustomHooks.flatMap(hook => [
    h3(hook.Hook),
    body(hook.Purpose),
    ...hook.Returns.map(item => bullet(item)),
  ]),
  h3("Components"),
  ...add.A1ComponentPropsAndState.Components.flatMap(component => [
    h3(component.Component),
    body(`Props: ${Array.isArray(component.Props) ? component.Props.join("; ") : component.Props}`),
    body(`State: ${Array.isArray(component.State) ? component.State.join("; ") : component.State}`),
    body(component.Responsibilities),
  ]),

  h2("17.3 Exact Scoring Algorithm"),
  body(add.A2ScoringAlgorithm.Overview),
  ...Object.entries(add.A2ScoringAlgorithm.Formulas).map(([key, value]) => labelValue(key, value)),
  h3("Points Awarded By Outcome"),
  ...Object.entries(add.A2ScoringAlgorithm.PointsAwardedByOutcome).map(([key, value]) => labelValue(key, value)),
  h3("Examples"),
  ...add.A2ScoringAlgorithm.Examples.map(example => bullet(`${example.Scenario} - ${example.Calculation}`)),
  h3("Streak Tracking"),
  ...add.A2ScoringAlgorithm.StreakTracking.map(item => bullet(item)),

  h2("17.4 Round Selection and Distractor Algorithm"),
  body(add.A3RoundSelectionAndDistractorAlgorithm.Overview),
  h3("Session Card Selection"),
  labelValue("Shuffle Algorithm", add.A3RoundSelectionAndDistractorAlgorithm.SessionCardSelection.ShuffleAlgorithm),
  labelValue("Review Word Priority", add.A3RoundSelectionAndDistractorAlgorithm.SessionCardSelection.ReviewWordPriority),
  ...add.A3RoundSelectionAndDistractorAlgorithm.SessionCardSelection.Steps.map(step => bullet(step)),
  h3("Distractor Selection"),
  labelValue("Answer Position Randomization", add.A3RoundSelectionAndDistractorAlgorithm.DistractorSelection.AnswerPositionRandomization),
  ...add.A3RoundSelectionAndDistractorAlgorithm.DistractorSelection.Steps.map(step => bullet(step)),

  h2("17.5 Detailed Sequence Diagrams"),
  h3("Session Init Sequence"),
  body(add.A4SequenceDiagrams.SessionInitSequence.Description),
  ...codeBlock(add.A4SequenceDiagrams.SessionInitSequence.MermaidSequenceDiagram),
  h3("Round Play Sequence"),
  body(add.A4SequenceDiagrams.RoundPlaySequence.Description),
  ...codeBlock(add.A4SequenceDiagrams.RoundPlaySequence.MermaidSequenceDiagram),
  h3("Timeout Sequence"),
  body(add.A4SequenceDiagrams.TimeoutSequence.Description),
  ...codeBlock(add.A4SequenceDiagrams.TimeoutSequence.MermaidSequenceDiagram),

  h2("17.6 Full Sample Spanish Deck"),
  body(add.A5SampleSpanishDeck.Overview),
  h3("Deck Metadata"),
  ...Object.entries(add.A5SampleSpanishDeck.DeckMetadata).map(([key, value]) => Array.isArray(value) ? labelValue(key, value.join(", ")) : labelValue(key, value)),
  new Table({
    rows: [
      new TableRow({
        children: [
          tableHeaderCell("ID"),
          tableHeaderCell("Word"),
          tableHeaderCell("Translation"),
          tableHeaderCell("Difficulty"),
          tableHeaderCell("Topic"),
        ],
        tableHeader: true,
      }),
      ...add.A5SampleSpanishDeck.Cards.map(card => new TableRow({
        children: [
          tableCell(card.id),
          tableCell(card.targetWord),
          tableCell(card.translation),
          tableCell(card.difficulty),
          tableCell(card.topic),
        ],
      })),
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
  }),

  h2("17.7 Detailed Test Case Table"),
  body(add.A6TestCaseTable.Overview),
  new Table({
    rows: [
      new TableRow({
        children: [
          tableHeaderCell("Test ID"),
          tableHeaderCell("FR"),
          tableHeaderCell("Description"),
          tableHeaderCell("Input"),
          tableHeaderCell("Expected Output"),
          tableHeaderCell("Priority"),
        ],
        tableHeader: true,
      }),
      ...add.A6TestCaseTable.TestCases.map(test => new TableRow({
        children: [
          tableCell(test.TestID),
          tableCell(test.FR),
          tableCell(test.Description),
          tableCell(test.Input),
          tableCell(test.ExpectedOutput),
          tableCell(test.Priority),
        ],
      })),
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
  }),

  h2("17.8 CSS Design Tokens and Visual Specification"),
  body(add.A7VisualDesignTokens.Overview),
  h3("Color Palette"),
  ...Object.entries(add.A7VisualDesignTokens.ColorPalette).map(([key, value]) => labelValue(key, value)),
  h3("Contrast Requirements"),
  ...add.A7VisualDesignTokens.ContrastRequirements.map(item => bullet(item)),
  h3("Typography"),
  ...Object.entries(add.A7VisualDesignTokens.Typography).map(([key, value]) => labelValue(key, value)),
  h3("Spacing"),
  ...Object.entries(add.A7VisualDesignTokens.Spacing).map(([key, value]) => labelValue(key, value)),
  h3("Breakpoints"),
  ...Object.entries(add.A7VisualDesignTokens.Breakpoints).map(([key, value]) => labelValue(key, value)),
  h3("Layout Notes"),
  ...add.A7VisualDesignTokens.LayoutNotes.map(item => bullet(item)),

  h2("17.9 Accessibility Specification"),
  labelValue("Compliance Target", add.A8AccessibilitySpecification.ComplianceTarget),
  h3("Keyboard Navigation Map"),
  ...add.A8AccessibilitySpecification.KeyboardNavigationMap.map(item => bullet(`${item.Context} - ${item.Key}: ${item.Action}`)),
  h3("ARIA Requirements"),
  ...add.A8AccessibilitySpecification.ARIARequirements.map(item => bullet(item)),
  h3("Color and Feedback Rules"),
  ...add.A8AccessibilitySpecification.ColorAndFeedbackRules.map(item => bullet(item)),
  h3("Motion and Animation"),
  ...add.A8AccessibilitySpecification.MotionAndAnimation.map(item => bullet(item)),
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
        ...section1,
        ...section2,
        ...section3,
        ...section4,
        ...section5,
        ...section6,
        ...section7,
        ...section8,
        ...section9,
        ...section10,
        ...section11,
        ...section12,
        ...section13,
        ...section14,
        ...section15,
        ...section16,
        ...section17,
      ],
    },
  ],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync("linguaplay-design-document-v2.docx", buffer);
console.log("✅ Generated: linguaplay-design-document-v2.docx");
