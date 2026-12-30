import { en as au } from './countries/australia';
import { en as nz } from './countries/new-zealand';
import { en as ca } from './countries/canada';
import { en as us } from './countries/united-states';
import { en as es } from './countries/spain';
import { en as gr } from './countries/greece';
import { en as ie } from './countries/ireland';
import { en as pt } from './countries/portugal';
import { en as jp } from './countries/japan';
import { en as de } from './countries/germany';
import { myEn as my } from './countries/malaysia';
import type { zhCN } from './zh-CN';
import { machineEn } from './machine';
import { currentLaw2026_11 } from '@uk-immigration/policy-data';

const hc791From =
  currentLaw2026_11.values.skilledWorkerEarnedSettlementFrom.value;
const islDeletedFrom =
  currentLaw2026_11.values.skilledWorkerIslDeletedFrom.value;
const pre2024Rules =
  currentLaw2026_11.values.skilledWorkerPre2024RulesBefore.value;
const islHc217From = currentLaw2026_11.values.skilledWorkerIslHc217From.value;

export const en: Record<keyof typeof zhCN, string> = {
  ...machineEn,
  'swChild.choose': 'Apply as the child of a settled Skilled Worker',
  'swChild.chooseHint':
    'Select this and add the parent’s details to check the UK-born child route, including if the child has never held Skilled Worker dependant permission.',
  'swChild.born': 'Was the child born in the UK?',
  'swChild.certificate':
    'Is a full UK birth certificate naming the Skilled Worker parent available to submit?',
  'swChild.dependent':
    'Is the child still dependent and not leading an independent life?',
  'swChild.care':
    'Are there lawful and suitable care and accommodation arrangements for the child in the UK?',
  'swChild.otherParent': 'Other parent’s status or exception',
  'swChild.parent.SETTLED_OR_BRITISH':
    'The other parent is settled or a British citizen',
  'swChild.parent.SETTLING_WITH_CHILD':
    'The other parent will be granted settlement at the same time as the child',
  'swChild.parent.SOLE_SURVIVING_OR_RESPONSIBILITY':
    'The principal is the sole surviving parent or has sole responsibility for the child’s upbringing',
  'swChild.parent.SERIOUS_AND_COMPELLING':
    'The decision maker would need to accept serious and compelling reasons',
  'swChild.parent.NONE': 'None of these circumstances applies',
  'swSettlement.filingDate':
    'Confirm these details for the settlement filing date of {date}.',
  'swSettlement.reviewDate':
    'Your earlier answers were for a different date. Confirm the details below for {date}, or leave them unknown if you cannot confirm them yet.',
  'swFiveYear.principal': 'Principal applicant’s settlement under HC 791',
  'swFiveYear.refused':
    'Has a Skilled Worker settlement application made on or after {from} been refused?',
  'swFiveYear.refusedAssumed':
    'The “No” selected here is an assumption from a comparison in the Scenario lab (What-if), not your answer. Change it if it is not right. ',
  'swFiveYear.refusedHint':
    'Applications from {from} are decided under Statement of Changes HC 791: generally {ten} years, with {five} years in cases such as a salary of at least £{salary}. Once any Skilled Worker settlement application made on or after {from} has been refused, a {five}-year application is no longer possible (SW 19.2(e)(i)).',
  'swFiveYear.appliedBefore':
    'Was any Skilled Worker permission in the last {five} years granted on an application made before {cutoff}?',
  'swFiveYear.appliedBeforeHint':
    'The transitional arrangement for care workers and Appendix Skilled Occupations Table 3a jobs needs the period to include a grant applied for before {cutoff} (SW 21.2(a)). Asked only when the permission start and Certificate of Sponsorship (CoS) dates do not settle it.',
  'swFiveYear.careEarnings':
    'In the {months} months to the filing date of {date} (if self-employed, in the last full financial year before it), did you earn at least £{earnings} from your sponsor? If you had unpaid absence or reduced pay, such as maternity or sick leave, first adjust for it as set out below.',
  'swFiveYear.laterDate':
    'With the answers above, the filing date checked moves to {date}. Confirm these details for that date, or leave them unknown if you cannot confirm them yet.',
  'swFiveYear.careEarningsHint':
    'Count earnings as in SW 23A.5–23A.7; if you have been self-employed, those of the last full financial year before the filing date. For unpaid absence or reduced pay in the {months} months for a reason in Part Suitability SUI 36.1, such as maternity or sick leave, the Home Office may adjust the requirement (SW 23A.7). To estimate: for up to {absenceLimit} months in all, take the other months pro rata, so with {absent} unpaid months, check whether you earned {worked}/{months} of £{earnings} (about £{share}) in the other {worked}; if any one absence was longer than {absenceLimit} months, check the {months} months ending on the day the first such absence started. The rules do not say how to adjust for more than {absenceLimit} months in all when no single absence was longer than that; you can leave this unanswered.',
  'swFiveYear.premise':
    'A {five}-year date on the result page depends on these being confirmed. Until you answer, the {five}-year route has no outcome.',
  'swRowE.principal': 'Principal applicant’s settlement salary',
  'swRowE.retainedApplication':
    'Was this permission granted on a Tier 2 (General) application made before the route closed?',
  'swRowE.retainedHint':
    'For the permission from {from} to {to}, check whether the application was actually submitted under the Tier 2 (General) rules before {time} UK time on {date} (HC 813). HC 813 sets no latest grant date, so check each permission in the qualifying period that started on or after that date, not just the first. A Certificate of Sponsorship (CoS) issued before closure does not by itself show that the earlier rules applied. You can leave this blank for a Skilled Worker grant.',
  'swRowE.principalRetainedHint':
    'For the principal applicant’s permission from {from} to {to}, check whether the application was actually submitted under the Tier 2 (General) rules before {time} UK time on {date} (HC 813). HC 813 sets no latest grant date, so check each of the principal applicant’s permissions in the qualifying period that started on or after that date, not just the first. A Certificate of Sponsorship (CoS) issued before closure does not by itself show that the earlier rules applied. You can leave this blank for a Skilled Worker grant.',
  'swRowE.qualifying':
    'Does the settlement qualifying period include sponsored Tier 2 (General) work in a listed occupation?',
  'swRowE.qualifyingHint':
    'For filing on {date}, check the occupation in the Tier 2 (General) sponsorship records for the five-year qualifying period. Use the historical SOC 2010 code. The listed codes are {codes}.',
  'swRowE.transition':
    'Last Tier 2 (General) occupation held continuously under sponsorship (SW 14.5(c))',
  'swRowE.transitionHint':
    'Select a code only if it applied at your last Tier 2 (General) application and sponsored work in that occupation or its equivalent, and Tier 2 (General) / Skilled Worker permission, have both been continuous since. Choose No if a condition is unmet.',
  'swRowE.weeklyHours': 'Sponsored weekly working hours',
  'swRowE.eligiblePay':
    'Eligible annual pay for this sponsored job (£, all sponsored hours)',
  'swRowE.payHint':
    'Use sponsor-confirmed gross basic pay and guaranteed payments with the same tax and contribution treatment, less applicable SW 14.2A deductions. Exclude additional allowances.',
  'swRowE.eligibleAllowances': 'Eligible additional annual allowances (£)',
  'swRowE.allowanceHint':
    'Enter zero if none qualify. Under SW 14.5(a), you must have held Tier 2 (General) permission followed by continuous Skilled Worker permission and be continuing with the same sponsor. The guaranteed allowances must be payable throughout your permission and available to a local settled worker in similar circumstances.',
  'swRowE.cappedPay':
    'Eligible annual pay for the general threshold after applying the hours cap (£)',
  'swRowE.cappedHint':
    'Use eligible pay including any allowances that qualify on the filing date. Apply SW 14.3–14.3A, including the irregular-hours exception. Usually, up to {hours} hours per week count.',
  'swRowE.sameSponsor':
    'Will you continue working for the sponsor from your most recent permission (Table 2a)?',
  'swRowE.nationalPayRate': 'Applicable national pay scale',
  'swRowE.nationalHint':
    'Select the nation, role and pay band in Tables 3–5 of Appendix Skilled Occupations.',
  'swRowE.nationalFte': 'Sponsored workload as a fraction of full time',
  'swRowE.fteHint':
    'Use the fraction confirmed by the sponsor for the applicable full-time pay scale.',
  'swRowE.payPeriods':
    'Does the pay meet the pay-period requirements of SW 14.3B?',
  'swRowE.payPeriodsHint':
    'Check hourly going rates for each pay period, pay over the applicable reference period and sponsor evidence for any uneven pay or deductions. If you are on a qualifying absence under SW 24.4(b), or returned from one in the month before applying, use the return-to-work pay confirmed by your sponsor. Account for reduced or nil pay in the PAYE records by checking the absence dates with your sponsor and checking earlier PAYE records if needed.',
  'game.actionUnavailable':
    'This cannot be done now. Check the time, place and what you have.',
  'game.abroad': 'Away from town',
  'game.abroadText':
    'The days pass while you are abroad. Read any messages before continuing your journey.',
  'game.continueJourney': 'Continue the journey',
  'game.returned': 'Welcome home',
  'game.returnedText':
    'Your journey has been added to your timeline. The town is waiting for you.',
  'game.promotion': 'Promotion!',
  'game.title': 'Immigration Life',
  'game.returnSimulator': '← Simulator',
  'game.places': 'Places',
  'game.fastShort': 'Fast fwd',
  'game.endDayShort': 'End day',
  'game.tapToReveal': 'Tap the dialogue to reveal the full line',
  'game.entry': 'Play a round · Immigration Life',
  'game.entryDesc':
    'Work, meet neighbours and see how everyday choices shape your immigration timeline in a pixel-art town.',
  'game.disclaimer':
    'Fictional characters and events for learning. This is not immigration advice.',
  'game.intro':
    'Make a home in a small town. Work, learn, meet people, and make the seasons your own.',
  'game.chooseCharacter': 'Who is moving to town?',
  'game.startAs': 'Start with {name}',
  'game.continue': 'Continue last game',
  'game.newGame': 'Start over',
  'game.date': 'Game date',
  'game.results': 'One life, two sets of rules',
  'game.ending': 'Your story in town',
  'game.lifeMemories': 'Little things that stayed with you',
  'game.memoryFriends': 'People you remember',
  'game.memoryHome': 'A home made your own',
  'game.memoryLunch': 'A photograph on the green',
  'game.memoryLunchText':
    'You joined your neighbours at the long table and took a photograph together.',
  'game.memoryGarden': 'Things you planted',
  'game.memoryDishes': 'Dishes you made',
  'game.memoryFlowerbed': 'The community flowerbed sign',
  'game.memoryFlowerbedText':
    'The flowerbed you tended with your neighbours now has its own little sign.',
  'game.collection': 'Collection',
  'game.collectionFish': 'Fish you caught',
  'game.collectionDishes': 'Dishes you made',
  'game.collectionHint':
    'Things you caught or cooked stay here, even after you eat or give them away.',
  'game.collectionFirst': 'First: Year {year} · {season}',
  'game.collectionMemory.pond':
    'You caught it at the park pond on a {weather} day.',
  'game.collectionMemory.home': 'You made it at home on a {weather} day.',
  'game.collectionWeather.sunny': 'sunny',
  'game.collectionWeather.cloudy': 'cloudy',
  'game.collectionWeather.rain': 'rainy',
  'game.collectionWeather.snow': 'snowy',
  'game.collectionUnknown': 'Not yet recorded',
  'game.collectionHarvests':
    'Harvest records: {count} harvest{count:s} across {kinds} crop{kinds:s}.',
  'game.lunchScene': 'Neighbourhood lunch · 12:00–16:00',
  'game.lunchTables': 'The tables and chairs you borrowed',
  'game.lunchFood': 'The food you brought is on the table',
  'game.openTimeline': 'Open this timeline in the simulator',
  'game.replay': 'Play again',
  'game.changeCharacter': 'Change character',
  'game.saved': 'Saved in this browser. Come back whenever you like.',
  'game.saveUnreadable':
    'Your last save could not be read, so it cannot be continued. Starting again will overwrite it.',
  'game.storageUnavailable':
    'Local storage is unavailable. You can keep playing, but progress may be lost when you refresh or close the page.',
  'game.yearQuarter': 'Year {year} · Quarter {quarter}',
  'game.actionsLeft': '{count} action points',
  'game.visaShort': '{count}m left',
  'game.visa': 'Permission: {count} month{count:s} left',
  'game.renewedThisSeason': 'You renewed this season.',
  'game.renewedThrough':
    'You renewed this season. The expiry date on that renewal was {date}.',
  'game.visaUrgent': 'Permission expiry approaching',
  'game.visaExpired': 'Permission expired',
  'game.visaExpiredShort': 'Expired',
  'game.visaPending': 'Application pending',
  'game.visaPendingShort': 'Pending',
  'game.money': 'Savings',
  'game.mood': 'Mood',
  'game.health': 'Health',
  'game.english': 'English',
  'game.career': 'Career',
  'game.season1': 'Winter',
  'game.season2': 'Spring',
  'game.season3': 'Summer',
  'game.season4': 'Autumn',
  'game.town': 'Town map',
  'game.controls':
    'Arrow keys / WASD to walk · Tap to walk · E / Space to interact',
  'game.touchControls': 'Tap the map to walk · Tap the prompt to interact',
  'game.nextHeart': 'Next heart: {count} / 100',
  'game.fullHearts': 'All hearts full',
  'game.destinations': 'Where to?',
  'game.endQuarter': 'End this quarter',
  'game.close': '✕ Close',
  'game.continuePlaying': 'Continue',
  'game.actionCost': '{count} action points',
  'game.noActions': 'No actions are available right now.',
  'game.effects': 'Expected changes',
  'game.timelineEffect': 'Updates the timeline',
  'game.endingConfirm':
    'This will end this game. Ready to bring this story to a close?',
  'game.endingEffect': 'Ends this story',
  'game.reformSettlement': 'Simulate submission under the reform assumptions',
  'game.reformSettlementConfirm':
    'Simulate submitting your settlement application under the reform assumptions and end this game?',
  'game.settlementAssessmentAtSubmission':
    'These settlement assessments use the details from when you submitted in the game.',
  'game.timelineChanged':
    'The timeline and both assessments have been updated.',
  'game.changes': 'What changed',
  'game.noChanges': 'No stat changes.',
  'game.event': 'News around town',
  'game.quarterSummary': 'This quarter in review',
  'game.quarterChanges':
    'Stat changes from actions, events and the end-of-quarter update',
  'game.wellbeingAtSettlement':
    'What made the biggest difference at the season’s end',
  'game.settlementSource.seasonWear': 'The season’s wear and tear',
  'game.settlementSource.overtimeWear': 'Extra wear from overtime',
  'game.settlementSource.brighterHome': 'A brighter home',
  'game.settlementSource.walkingClub': 'Hiking coaching',
  'game.settlementSource.furnishings': 'Home furnishings',
  'game.cropsCleared':
    'The season changed, and crops left in the ground were cleared from {count} of your plots.',
  'game.eventReview': 'What happened this quarter',
  'game.noEvents': 'A quiet quarter has its charms.',
  'game.progressChanges': 'Before → after the start of your new game year',
  'game.nextQuarter': 'Welcome the next season',
  'game.seeEnding': 'Read your story',
  'game.achievements': 'Keepsakes along the way',
  'game.noAchievements': 'The journey is a keepsake of its own.',
  'game.currentLaw': 'Current law',
  'game.reform': 'Announced reforms',
  'game.councilDetails': 'Visit the town hall for details',
  'game.progressHint':
    'Progress tracks time accumulated. Read the outcome and rules to understand eligibility.',
  'game.loading': 'Loading the town…',
  'game.netIncome': 'Net quarterly income after bills',
  'game.yearSummary': 'Year-end review',
  'game.earned': 'Earned',
  'game.unearned': 'Still to discover',
  'game.fee': 'Fee',
  'game.travelRecall':
    'Depart today; travel skips the remaining days of this season.',
  'game.visaReminderTitle': 'A new quarter: check your permission dates',
  'game.visaReminder':
    'Your current permission has {count} month{count:s} left, and no further permission is recorded from the date it expires. Visit the visa centre to see available actions and fees.',
  'game.fastVisaWarning':
    'Your permission runs continuously until {date}, with no further permission after that. Fast-forwarding runs past that date to the end of the quarter, so visit the visa centre first.',
  'game.fastVisaWarningNone':
    'No current permission is recorded. Fast-forwarding runs to the end of the quarter, so visit the visa centre first.',
  'game.missingRules': 'Still needed: {rules}',
  'game.visaVisit': 'Visit the visa centre',
  'game.musicOn': 'Music: on',
  'game.musicOff': 'Music: off',
  'game.musicUnavailable': 'Music could not be played.',
  'game.location.home': 'Home',
  'game.location.work': 'Work',
  'game.location.college': 'College',
  'game.location.gp': 'GP clinic',
  'game.location.pub': 'Pub & park',
  'game.location.council': 'Town hall',
  'game.location.visa': 'Visa centre',
  'game.location.station': 'Station',
  'site.about': 'About',
  'site.version': 'Version {version}',
  'error.title': 'Something went wrong on this page',
  'error.body':
    'The page hit an unexpected error. Drafts and game progress saved in this browser should still be available; unsaved changes may be lost on reload. Try again first; if it keeps happening, please report the error below.',
  'error.retry': 'Try again',
  'error.home': 'Back to the home page',
  'error.report': 'Report this on GitHub',
  'error.privacy':
    'The report is pre-filled with the page address, version and error type, never the error text or your inputs; you can review it before submitting.',
  'result.reportRule': 'Is this wrong?',
  'site.feedback': 'Feedback',
  'about.title': 'How this simulator works',
  'about.intro':
    'This is a reference and learning tool that models settlement pathways using published policy. Adjust scenarios and compare outcomes to explore how rules affect a timeline, with a light element of play.',
  'about.limits':
    'It does not determine your legal immigration status, guarantee an application outcome or replace regulated immigration advice. For advice on a real application, consult a suitably qualified professional who can consider your evidence and the applicable rules.',
  'about.link': 'Read about the method, scope and privacy',
  'about.columnsTitle': 'Understanding the two result columns',
  'about.currentLaw':
    'The current law column uses the current version of the Immigration Rules registered in this project to assess potentially relevant settlement conditions on the simulation date.',
  'about.currentLawScope':
    'The current law column models main applicants on Skilled Worker, Hong Kong BN(O), Global Talent, Appendix FM partner routes (5-year and 10-year), refugee routes (Appendix Settlement Protection), UK Ancestry, Innovator Founder and Private Life. It also assesses Long Residence. Dependant coverage includes Skilled Worker, Hong Kong BN(O) (partners, children and adult dependant relatives), Global Talent (partners and children), children of Appendix FM partners on the 10-year route, and children of Appendix FM partners on the 5-year route (paragraph 298 of Part 8 of the Immigration Rules). The separate settlement requirements of other routes and their dependants still show insufficient information. This does not mean that those routes have no settlement pathway.',
  'about.reforms':
    'The announced reforms column uses Earned Settlement policy and is labelled “Announced, not in force”. It assumes that the rule set applies on the simulation date. This does not mean the reforms have taken effect or will necessarily take this form.',
  'about.reformScope':
    'The reforms column covers core permission, high talent, British connection, family and private life, and protection routes, including family and transitional provisions. Routes that do not count towards settlement, such as Visit and Student, are subject to the corresponding restrictions. Routes outside the framework, such as Hong Kong BN(O), and protection route dependants are referred for professional review.',
  'about.informationGaps':
    'Unclassified routes (such as Other) or missing required inputs may still produce insufficient information. Unresolved policy may also leave a rule UNKNOWN. Read the outcome, rule details and assumptions together; unknown does not mean met or not met.',
  'about.sourcesTitle': 'Sources and policy check date',
  'about.sources':
    'Policy figures, rules and source references come from government documents and Immigration Rules registered in this project. The check date describes the material used by this model; it is not a live feed from government websites.',
  'about.policyLink': 'View rule sets, parameters and official sources',
  'about.pendingTitle': 'What pending details (PD-xxx) mean',
  'about.pending':
    'PD-xxx is a project reference for policy details that the government has not yet clarified, not a government document number. These markers identify assessments that depend on unresolved details. The rules list on the policy page includes the relevant references and official sources; gaps must not be filled with guesses.',
  'about.pendingLink': 'View pending details and sources in the rules list',
  'about.privacyTitle': 'How your inputs are stored',
  'about.localPrivacy':
    'Inputs are processed in your browser. Questionnaire drafts and saved scenarios are stored only in this browser’s localStorage and are not uploaded to this site’s server. Other people using a shared device may see them.',
  'about.sharePrivacy':
    'A share link contains all the inputs you entered, including principal applicant information. Anyone with the link can read and load those inputs, so share it only with people you trust.',
  'about.analyticsPrivacy':
    'The main site on Cloudflare Pages uses Cloudflare Web Analytics for visitor statistics; the GitHub Pages mirror has none. No cookies are used, and questionnaire inputs and simulation results are not sent. When a page fails, its path, the error type, the version and the browser type (plus the code location when available) are sent to an error log for this site on Cloudflare, kept for a few days and never including the error text or your inputs.',
  'about.feedbackTitle': 'Feedback',
  'about.feedbackIntro':
    'If you find a policy interpretation error, a figure that does not match its source or a page problem, please report it in a GitHub issue.',
  'about.feedbackLink': 'Give feedback on GitHub',
  'about.feedbackPrivacy':
    'GitHub issues are public. Do not post share links, personal information or document details.',
  'about.country.title': '{country}: how this simulator works',
  'about.country.description':
    'How the {country} simulator works: the result columns, sources and policy check date, what pending details mean, and how your inputs are stored.',
  'about.country.columnsTitle': 'Understanding the result columns',
  'about.country.columnTitle': 'Understanding the result column',
  'about.country.law':
    'This column uses the government documents registered in this project for this rule set to assess potentially relevant conditions on the simulation date.',
  'about.country.announced':
    'This column uses government documents that have been published but are not in force. This does not mean the provisions have taken effect or will necessarily take this form.',
  'about.country.informationGaps':
    'Missing required inputs may produce an undetermined result. Unresolved policy details may also leave a rule UNKNOWN. Read the outcome and rule details together; unknown does not mean met or not met.',
  'about.country.sources':
    'Policy figures, rules and source references come from government documents registered in this project for this country. The check date describes the material used by this model; it is not a live feed from government websites.',
  'about.country.resultRuleSets':
    'The result page shows the columns for the pathways you choose. If a rule set does not apply to the chosen pathway, its column is not shown.',
  'about.country.sharePrivacy':
    'A share link contains the inputs used in this assessment. Anyone with the link can read and load those inputs, so share it only with people you trust.',
  'result.print': 'Print or save as PDF',
  'scenarios.title': 'Saved scenarios on this device',
  'scenarios.privacy':
    'Scenarios stay in this browser and are not uploaded. Other people using this device may see them. Summaries are recalculated using the current policy.',
  'scenarios.defaultName': 'Scenario',
  'scenarios.name': 'Scenario name',
  'scenarios.save': 'Save this scenario',
  'scenarios.saved': 'Scenario saved on this device.',
  'scenarios.empty': 'No saved scenarios yet.',
  'scenarios.needsCorrection': 'Needs correction',
  'scenarios.beforeShare': 'Draft before opening a link',
  'scenarios.load': 'Load',
  'scenarios.continue': 'Continue filling in',
  'scenarios.unfinished':
    'Not finished yet. Continue from the step where you left off.',
  'scenarios.delete': 'Delete',
  'scenarios.confirmDelete': 'Delete scenario “{name}”?',
  'scenarios.unavailable':
    'Unable to read or save scenarios. Check that browser storage is available.',
  'scenarios.unreadable':
    'The scenarios saved on this device are damaged, so they cannot be read and new ones cannot be saved. The stored content is unchanged.',
  'scenarios.deleteUnreadable': 'Delete the damaged scenario list',
  'scenarios.confirmDeleteUnreadable':
    'Delete the damaged scenario list for this country? The whole list will be deleted, including any scenarios in it that are still intact, and cannot be recovered afterwards. Your draft on this device and the scenarios for other countries are not affected.',
  'step.principal': 'Principal applicant',
  'principal.banner': 'Entering details for: principal applicant',
  'principal.sharedDate': 'Shared simulation date:',
  'principal.hint':
    'To assess your settlement as a dependant, enter the principal applicant’s timeline and any details of settlement already granted.',
  'principal.laterHint':
    'You recorded permission as a dependant from {date}. Whether and when you can settle on it depends on the principal applicant, so their timeline is asked for here. The assessment on the simulation date does not need it: it is only used to project dates from {date}.',
  'principal.laterEmpty':
    'You can leave it for now and continue. Without it, no date can be projected for settling on that permission.',
  'principal.laterIncomplete':
    'The principal applicant’s timeline is not finished, so projections do not use it yet. You can finish it or continue.',
  'principal.laterStopped':
    'The principal applicant’s screening needs regulated advice, so projections do not use their timeline. You can continue.',
  'principal.start': 'Enter the principal applicant’s timeline',
  'principal.edit': 'Edit the principal applicant’s timeline',
  'principal.return': 'Return to the applicant questionnaire',
  'principal.finish': 'Finish and return to the applicant questionnaire',
  'principal.saved':
    'The principal applicant’s timeline is complete. Continue with the applicant questionnaire.',
  'principal.incomplete':
    'Complete the principal applicant’s timeline to continue.',
  'principal.required': 'Complete the principal applicant’s timeline first.',
  'principal.prefix': 'Principal applicant: ',
  'screening.settledWorkerPartner':
    'The principal applicant’s screening requires regulated review. Current Skilled Worker partner settlement is assessed on the partner’s own circumstances (SW 38.1 and 39.1(b)).',
  'principal.settled': 'Has the principal applicant already settled?',
  'principal.takenAsSettled':
    'These answers come from a comparison in the Scenario lab (What-if): the “Current law” column takes the principal applicant as having settled first, on {date}{by}, provided that application met the requirements. Changing the principal applicant’s timeline cancels this.',
  'principal.takenAsSettledUnrefused':
    'These answers come from a comparison in the Scenario lab (What-if): the “Current law” column takes the principal applicant as having settled first, on {date}{by}, provided that application met the requirements and none had been refused before. Any questions about that application are in the last step. Changing any other answer about the principal applicant cancels this.',
  'principal.takenAsSettledBy': ', under “{title}”',
  'principal.settledDate': 'Date settlement was granted',
  'principal.settledRoute':
    'Immigration route held when settlement was granted',
  'principal.settledRouteHint':
    'For an older visa, choose Skilled Worker for Tier 2 (General), Global Talent for Tier 1 (Exceptional Talent), and Innovator Founder for Innovator. Tier 1 (Entrepreneur, Investor or General) and Representative of an Overseas Business have options of their own.',
  'episodes.immigrationSalaryList':
    'Was the job on the Immigration Salary List for this grant?',
  'episodes.immigrationSalaryListHint': `The Immigration Salary List is a government list of occupations; jobs on it can use a lower salary threshold. Check your SOC code against the version in force when this CoS was issued, including any regional or job conditions in the entry; for a CoS issued before ${pre2024Rules}, that is the Appendix Shortage Occupation List then in force. Leave it blank if unsure: the simulator infers what it can from the SOC code and the list entry and marks the rest as to be confirmed. HC 791 deletes the list from ${islDeletedFrom}; for a settlement application made on or after that date, a "yes" or "no" is still checked under each reading of the rules and marked as to be confirmed where they may give different results.`,
  'episodes.immigrationSalaryListLink':
    'See Appendix Immigration Salary List (GOV.UK)',
  'episodes.immigrationSalaryListHc590Link':
    'See Appendix Immigration Salary List as HC 590 inserted it, in force on this CoS date (GOV.UK)',
  'episodes.immigrationSalaryListHc217Link': `See Appendix Immigration Salary List as HC 590 inserted it, in force on this CoS date (GOV.UK; from ${islHc217From} HC 217 only renamed two occupations)`,
  'episodes.dependantOf': 'Dependant relationship',
  'episodes.partnerDependant': 'Partner dependant (principal is your partner)',
  'episodes.childDependant': 'Child dependant (principal is your parent)',
  'episodes.relativeDependant':
    'Adult dependant relative (the principal applicant is my child, grandchild, sibling or parent; HK 59.1)',
  'result.principal': 'Principal applicant’s assessment',
  'site.navigation': 'Main navigation',
  'site.allCountries': 'All countries',
  'site.policy': 'Policy',
  'site.chinese': 'Chinese',
  'policyPage.pathways': 'Assessment pathways',
  'country.timeConditions': 'Time requirements',
  'country.check.requirement': 'Requirement',
  'country.check.factor': 'Assessment factor',
  'country.check.information': 'Procedural information',
  'country.check.time': 'Time requirement',
  'country.check.budget': 'Fee budget',
  'country.check.afterApproval': 'After approval',
  'country.check.alternative': 'Alternative ground (one is enough)',
  'country.fee': 'Fee',
  'country.reducedFee': 'Possible reduced fee',
  'policyPage.title': 'Policy basis',
  'policyPage.notDisplayed': 'Not shown on the results page',
  'policyPage.ruleSets': 'Rule sets',
  'policyPage.uncheckedSites':
    'Official sites that could not be checked automatically on that date',
  'policyPage.lastChecked': 'last checked',
  'policyPage.parameters': 'Parameters',
  'policyPage.name': 'Name',
  'policyPage.value': 'Value',
  'policyPage.rules': 'Rules',
  'policyPage.changelog': 'Policy changelog',
  'policyPage.sources': 'Source register',
  'policyPage.bestYears': '{required} of {window} years',
  'policyPage.applicationsFrom': 'for applications from',
  'site.chineseShort': 'ZH',
  'site.shortName': 'Path Sim',
  'uk.name': 'United Kingdom',
  'site.name': 'Immigration Path Simulator',
  'hub.title': 'Choose a country to explore immigration pathways',
  'hub.intro':
    'Use your visa, residence and travel history to see the earliest dates and open questions for permanent residence, settlement or citizenship. Each country’s calculator checks the statutory requirements for the pathways it covers. You can also try the pixel-town life simulation.',
  'hub.badge.rules': 'Statutory requirement checks',
  'hub.badge.whatif': 'What-if scenario comparison',
  'hub.badge.sources': 'Traceable official sources',
  'hub.badge.game': 'Pixel-town life simulation',
  'hub.badge.local': 'Processed locally in browser',
  'hub.countriesTitle': 'Destination countries',
  'hub.calculate': 'Start calculator',
  'hub.playGame': 'Life game',
  'hub.calculateAria': '{country}: Start calculator',
  'hub.playGameAria': '{country}: Life game',
  'hub.countryNotesTitle': 'Policy and method notes by country',
  'hub.policyAria': '{country}: Policy',
  'hub.aboutAria': '{country}: About',
  'hub.beforeTitle': 'Before you start',
  'hub.prepare':
    'Have your visa or residence permit dates and travel record ready, along with any income, language, contribution or test details relevant to the country. Only items marked as optional in the questionnaire may be left blank. All other items are required.',
  'hub.privacy':
    'No account is needed. Calculations run in your browser, and questionnaire inputs are never uploaded. Questionnaire drafts and saved scenarios for every country are stored in this browser, and so is game progress for the countries that offer the life game. Others using a shared device may see them.',
  'hub.disclaimerTitle': 'About this simulator',
  'hub.disclaimer':
    'This site provides general policy information, statutory requirement checks and hypothetical scenario modelling. It does not determine your legal immigration status, is not immigration or legal advice, and does not guarantee the outcome of any application. Check the immigration authority’s official guidance or consult a qualified professional before applying.',
  'hub.disclaimerEnglish':
    'This site provides general policy information, statutory requirement checks and hypothetical scenario modelling. It does not determine your legal immigration status, is not immigration or legal advice, and does not guarantee the outcome of any application.',
  'hub.uk.code': 'UK',
  'hub.uk.paths': 'Settlement (ILR) · Current law vs reforms',
  'hub.uk.desc':
    'Assess settlement across Skilled Worker, BN(O), Global Talent, family, protection and Long Residence routes, comparing current Immigration Rules with announced reforms.',
  'hub.es.code': 'ES',
  'hub.es.paths':
    'Citizenship · National and EU long-term residence · EU mobility and family · Recovery',
  'hub.es.desc':
    'Check residence periods, absence continuity, DELE and CCSE exams, IPREM household means, SMI salary, health cover, conduct and post-grant steps across eight pathways, including EU free movement permanent residence. Compare scenarios, share links and inspect official sources.',
  'site.skip': 'Skip to main content',
  'site.home': 'Home',
  'site.footer':
    'General policy information and hypothetical scenario modelling',
  'home.title':
    'United Kingdom: explore potentially relevant immigration pathways',
  'home.intro':
    'Use your timeline to explore potentially relevant pathways, key conditions and unresolved details.',
  'home.scopeTitle': 'Modelled scope',
  'home.scope':
    'Compare current settlement pathways with the announced Earned Settlement reforms. The current law column models main applicants on Skilled Worker, Hong Kong BN(O), Global Talent, Appendix FM partner routes (5-year and 10-year), refugee routes (Appendix Settlement Protection), UK Ancestry, Innovator Founder and Private Life. It also assesses Long Residence. Dependant coverage includes Skilled Worker, Hong Kong BN(O) (partners, children and adult dependant relatives), Global Talent (partners and children), children of Appendix FM partners on the 10-year route, and children of Appendix FM partners on the 5-year route (paragraph 298 of Part 8 of the Immigration Rules). The separate settlement requirements of other routes and their dependants still show insufficient information.',
  'home.start': 'Start simulation',
  'home.before': 'Before you start',
  'home.prepare':
    'Have your permission dates, absences and earnings by tax year ready. Leave uncertain information blank.',
  'home.privacy':
    'No account or document uploads. Inputs are processed in your browser and drafts are saved on this device. Other people using a shared device may see your draft.',
  'home.disclaimerTitle': 'About this simulator',
  'home.disclaimer':
    'Based on the information you entered, these rules may be relevant. This simulator provides general policy information and hypothetical scenario modelling. It does not determine your legal immigration status, is not immigration or legal advice, and does not guarantee the outcome of an application.',
  'policy.asOf': 'Policy checked as of',
  'policy.exceptSites': 'except some official sites',
  'policy.LAW': 'Current law',
  'policy.ANNOUNCED': 'Announced reforms',
  'policy.CURRENT_LAW': 'Current law',
  'policy.ANNOUNCED_NOT_IN_FORCE': 'Announced, not in force',
  'policy.IN_FORCE_FUTURE_VERSION.effectiveFrom': 'Laid, in force from {date}',
  'policy.IN_FORCE_FUTURE_VERSION': 'Future version',
  'policy.hypothesis':
    'The reforms column assumes that the rule set applies on the simulation date. Announced rules are not yet in force.',
  'result.title': 'Your pathway simulation',
  'result.navigation': 'Jump to an assessment',
  'result.jumpTo': 'Jump to {column}',
  'gap.title': 'What is missing',
  'gap.met': 'You meet the modelled requirements for this pathway.',
  'gap.earliest':
    'Based on the current situation, the earliest projected application date is {date} (assuming permission continues without a gap and the other requirements are still met then)',
  'gap.timeMet':
    'Based on the current situation, the time requirements are met from {date} ({rules} must be met separately; this assumes permission continues without a gap and the other requirements are still met then)',
  'gap.ownRule': '“{rule}”',
  'gap.principalRule': 'the principal applicant’s “{rule}”',
  'gap.completion':
    'The selected pathway completes conditionally on {date}, provided the other requirements are still met then; this is not the earliest application date',
  'gap.reassess':
    'If no further counted public funds are received, shorter pathways can be reassessed from {date}',
  'gap.reassessPrincipal':
    'This date comes from the principal applicant’s record: if the principal applicant receives no further counted public funds, shorter pathways can be reassessed from {date}',
  'gap.wait':
    ', approximately {years} year{years:s} and {months} month{months:s} after the simulation date (rounded up to the next month).',
  'gap.pending': 'Pending government clarification',
  'gap.input': 'Provide missing information',
  'gap.more': 'More',
  'gap.less': 'Show less',
  'gap.try': 'Try in What-if',
  'result.intro':
    'Read the potentially relevant rules and information gaps together with their sources and assumptions.',
  'result.loading': 'Reading the scenario on this device…',
  'result.empty':
    'There is no simulation result yet. Please complete the questionnaire.',
  'result.yearToCorrect':
    'A date in the step “{step}” reads {date}. Its year looks wrong: it should be between 1900 and 2100. Correct it, then view the results.',
  'result.returnToStep':
    'The questionnaire is not finished, or an answer needs correcting. Continue from the step “{step}”, then view your result.',
  'result.draftUnreadable':
    'The draft saved on this device could not be read. Filling in the questionnaire again will overwrite it.',
  'result.edit': 'Edit inputs',
  'result.mock':
    'Development preview: fictional examples, not an assessment of your inputs.',
  'result.shortCircuit': 'This scenario needs regulated advice',
  'result.advice': 'Seek regulated advice',
  'result.adviceText':
    'These circumstances depend on legal and evidential details that this simulator does not assess. Consider an IAA-registered immigration adviser or another appropriately qualified legal professional.',
  'result.adviceLink': 'About the Immigration Advice Authority (IAA)',
  'result.pathway': 'Pathway duration',
  'result.routeGroup': 'Route group',
  'result.years': 'years',
  'result.completion': 'Conditional completion date',
  'result.reassessment': 'Shorter pathways reassessed from',
  'result.basis': 'Based on the {years}-year pathway ({route})',
  'result.basisNoRoute': 'Based on the {years}-year pathway',
  'result.thisPathway': 'Conditions on this pathway',
  'result.otherPathways': 'Other pathways (shows why they were not used)',
  'result.shorterBlocked': 'Why shorter pathways were not used:',
  'result.shorterPathway': '{years}-year pathway',
  'result.shorterPathwayEntry': '{years}-year pathway ({entry})',
  'result.shorterNotMet': '{pathway} – not met: {rules}',
  'result.shorterUnconfirmed': '{pathway} – still to be confirmed: {rules}',
  'result.entry.ES-EARNINGS-3Y': 'earnings',
  'result.entry.ES-EARNINGS-5Y': 'earnings',
  'result.entry.ES-BRITISH-CONNECTION': 'British connection',
  'result.entry.ES-PUBLIC-SERVICE': 'public service occupation',
  'result.entry.ES-TRANSITIONAL-CARE-WORKER':
    'care worker transitional arrangement',
  'result.entry.ES-TRANSITIONAL-HEALTH-EDUCATION':
    'health and education transitional arrangement',
  'result.why': 'Why',
  'result.FAIL': 'Not met',
  'result.UNKNOWN': 'Unknown / unresolved',
  'result.PASS': 'Met',
  'result.noRules':
    'There are no rule details to display yet. This does not mean the conditions are met.',
  'result.noGroupRules': 'No rules in this group.',
  'result.assumptions': 'Assumptions',
  'result.assumptionCount': 'items',
  'result.noAssumptions': 'The engine has not provided additional assumptions.',
  'result.missingAssessment': 'No assessment is available for this rule set.',
  'result.sources': 'Sources',
  'result.pendingDetails': 'Details pending government decision',
  'share.copy': 'Copy share link',
  'share.privacy':
    'This link contains all the information you entered. Share it only with people you trust.',
  'share.copied': 'Share link copied.',
  'share.manual': 'Copying was not available. Copy the link below manually.',
  'share.loaded': 'Shared scenario loaded. You can edit the inputs.',
  'share.viewing':
    'Viewing a shared scenario. Your draft on this device is unchanged.',
  'share.unreadable':
    'This share link could not be read, so its answers were not loaded. It may have been changed, or it may come from an incompatible version. Any questionnaire you saved before is unchanged.',
  'share.unreadableForm':
    'This share link could not be read, so a blank questionnaire is shown instead. It may have been changed, or it may come from an incompatible version. Any questionnaire you saved before is unchanged.',
  'share.backedUp':
    'Your previous draft was saved as “Draft before opening a link”; you can load it from Saved scenarios on this device.',
  'whatif.title': 'Scenario lab · What-if',
  'whatif.intro':
    'Adjust inputs to compare rules, durations and dates instantly. Changes apply only to this page and do not update your questionnaire draft. Refreshing returns to the baseline.',
  'whatif.empty':
    'There is no completed questionnaire draft yet. Complete the questionnaire before comparing scenarios.',
  'whatif.unsupported':
    'The scenario lab is not available for this scenario requiring professional review. Return to the results for details.',
  'whatif.controls': 'Adjust the scenario',
  'whatif.date': 'Simulation date',
  'whatif.income': 'Personal annual earnings',
  'whatif.laterIncome':
    'The date you chose needs earnings for tax years after {year}, which the questionnaire did not ask about.',
  'whatif.sameIncome': 'Treat earnings as unchanged',
  'whatif.sameIncomeTicked':
    'Ticked: tax years after {year} left blank are taken as the same as {year}, including your partner’s earnings. The result page assumes the same when it works out dates.',
  'whatif.sameIncomePrincipal':
    'The principal applicant’s earnings are taken the same way.',
  'whatif.sameIncomeUnticked': 'Unticked: they are taken as not provided.',
  'whatif.enableIncome': 'Enable earnings override',
  'whatif.incomeHint':
    'Set personal annual earnings to X for the most recent N completed tax years. When disabled, draft earnings are retained. Preset buttons enable the override.',
  'whatif.incomeYears': 'Most recent N tax years',
  'whatif.earnings': 'Annual earnings X (GBP)',
  'whatif.incomeSlider': 'Adjust annual earnings with the slider',
  'whatif.noPublicFunds': 'Assume no public funds received before applying',
  'whatif.noAbsences': 'Assume no absences',
  'whatif.trip': 'Add one more trip abroad',
  'whatif.tripFrom': 'Departure date',
  'whatif.tripTo': 'Return date',
  'whatif.tripDays':
    '{days} whole day{days:s} away. Current law counts whole days only, not the departure and return days; the reform column counts both days as a modelling assumption (PD-054).',
  'whatif.tripIncomplete':
    'Enter both the departure and return dates for this trip to count.',
  'whatif.tripInvalid':
    'The return date is before the departure date, so this trip is not counted.',
  'whatif.cardDatePassed':
    'The date you chose is after the expiry date of the last permit or visa you entered ({date}).',
  'whatif.cardDatesPassed':
    'You entered two records of permits, and the date you chose is after the expiry date of the last one in each ({date}).',
  'whatif.renewed': 'Treat as renewed on time',
  'whatif.renewedTicked':
    'Ticked: taken as renewed before it expired and still valid on the date you chose, as the result page assumes when it works out dates.',
  'whatif.renewedUnticked':
    'Unticked: worked out from the expiry date and any renewal you entered. If it was not renewed, it has expired by the date you chose, so you can see the result of applying after that.',
  'whatif.renewedPrincipal':
    'This covers both your permission and the principal applicant’s: whichever has expired is taken as renewed on time.',
  'whatif.principalFirst':
    'The date the result page gives a dependant depends on the principal applicant settling first. In your answers they have not settled yet.',
  'whatif.principalSettled': 'Treat the principal applicant as settled first',
  'whatif.principalSettledTicked':
    'Ticked: the “Current law” column takes the principal applicant as having settled first, on {date}, as the result page assumes when it works out dates. Any of their requirements still to be met or confirmed are listed, not taken as met.',
  'whatif.principalSettledUnticked':
    'Unticked: worked out as if they have not settled yet.',
  'whatif.askedAgain': 'Answer again for the date you chose',
  'whatif.askedAgainHint':
    'Your earlier answers to these questions no longer apply on the date you chose, or the questions matter only by then. While one is unanswered, the conditions that use it show as to be confirmed. What you answer here is used only in this comparison and does not change the questionnaire.',
  'whatif.notRefused': 'Not refused',
  'whatif.refused': 'Refused',
  'whatif.refusalUnknown': 'Not sure',
  'whatif.refusalAssumed':
    'This is assumed: the date you chose has not come yet, and you have not answered this in the questionnaire. The result page assumes the same when it works out dates.',
  'whatif.reset': 'Reset',
  'whatif.back': 'Back to results',
  'whatif.before': 'Before',
  'whatif.after': 'After',
  'whatif.outcome': 'Outcome',
  'whatif.becameMet': 'Changed to met',
  'whatif.becameUnmet': 'Changed to not met / unknown',
  'whatif.stillUnmet': 'Still not met',
  'whatif.becameInapplicable': 'No longer applicable',
  'whatif.inapplicableCount':
    'These checks no longer count toward the totals for met, unmet or unknown conditions.',
  'whatif.unchanged': 'Same as the current scenario',
  'whatif.summary': 'Result summary',
  'whatif.summaryJump': 'See the {column} comparison',
  'form.unknown': 'Not provided / unsure',
  'form.fixErrors': 'Please check the highlighted fields.',
  'english.level': 'English CEFR level or exemption',
  'english.life': 'Life in the UK',
  'english.exempt': 'Exempt',
  'english.passed': 'Passed',
  'date.incomeWindow': 'Current income years',
  'error.date': 'Enter a valid date.',
  'error.dob':
    'Date of birth cannot be later than today or the simulation date.',
  'error.number': 'Enter a valid amount of 0 or more.',
  'error.positive':
    'Enter a number greater than 0, or leave blank if not known.',
  'error.savings':
    'Enter a whole savings amount of 0 or more, or leave blank if not provided.',
  'outcome.LIKELY_ELIGIBLE': 'Likely eligible',
  'outcome.LIKELY_ELIGIBLE.description':
    'You meet the modelled requirements for at least one pathway in this assessment. This does not guarantee an application outcome.',
  'outcome.LIKELY_NOT_ELIGIBLE': 'Likely not eligible',
  'outcome.LIKELY_NOT_ELIGIBLE.description':
    'The simulator has not identified a pathway you meet on this date. Review the requirements and any missing information below.',
  'outcome.POTENTIALLY_ELIGIBLE':
    'Potentially eligible, pending policy details',
  'outcome.POTENTIALLY_ELIGIBLE.description':
    'At least one pathway has no unmet requirements and depends on unresolved policy details.',
  'outcome.INSUFFICIENT_INFORMATION': 'Insufficient information',
  'outcome.INSUFFICIENT_INFORMATION.description':
    'The inputs are insufficient for an assessment. Review the information gaps in the rule details.',
  'outcome.POLICY_NOT_YET_IN_FORCE': 'Pending commencement arrangements',
  'outcome.POLICY_NOT_YET_IN_FORCE.description':
    'The assessment depends on when and how rules that are not yet in force take effect.',
  'outcome.REQUIRES_REGULATED_REVIEW': 'Requires regulated review',
  'outcome.REQUIRES_REGULATED_REVIEW.description':
    'A regulated professional needs to review this scenario and its evidence.',
  'screening.hint':
    'Only a yes to criminal records stops the questionnaire and directs you to regulated advice. Enter immigration breach records for the rules engine to assess alongside your route. Government debt is also assessed by the engine.',
  'benefits.publicFunds': 'Public funds',
  'benefits.notPublicFunds': 'Not public funds',
  'site.language': 'Language',
  ...au,
  'pilot.notChecked': 'Not checked',
  'pilot.pending': 'Pending details',
  ...de,
  ...my,
  ...gr,
  ...ie,
  ...pt,
  ...es,
  ...jp,
  ...us,
  ...ca,
  ...nz,
  'home.disclaimerEnglish':
    'Based on the information you entered, these rules may be relevant. This simulator provides general policy information and hypothetical scenario modelling. It does not determine your legal immigration status, is not immigration or legal advice, and does not guarantee the outcome of an application.',
  'form.title': 'Enter your timeline',
  'form.step': 'Step',
  'form.of': 'of',
  'form.saved':
    'Your draft is saved on this device. Your inputs are not uploaded.',
  'form.storageUnavailable':
    'Storage is unavailable. Your inputs are kept while you navigate, but may be lost if you refresh or close the page.',
  'form.draftUnreadable':
    'The draft saved on this device could not be read. Continuing to fill in the questionnaire will overwrite it.',
  'form.yearDigits': 'The year can only have four digits.',
  'error.year':
    'This year looks wrong. Please check it: it should be between 1900 and 2100.',
  'error.yearNoEnd':
    'This year looks wrong. Please check it: it should be between 1900 and 2100. If there is no end date, leave this blank.',
  'form.continue': 'Continue',
  'form.back': 'Back',
  'form.results': 'View results',
  'form.editResult':
    'You are editing this result. Choose “View results” to save your changes as the draft on this device.',
  'form.saveOnResults':
    'Choose “View results” to save your answers as the draft on this device.',
  'form.remove': 'Remove',
  'form.optional': 'Optional',
  'form.choose': 'Select an option',
  'step.basic': 'About you',
  'step.screening': 'Check if you need professional advice',
  'step.episodes': 'Immigration permission history',
  'step.absences': 'Time outside the UK',
  'step.income': 'Earnings by tax year',
  'step.benefits': 'Benefits and statutory payments',
  'step.relationships': 'Family relationships',
  'step.english': 'English and Life in the UK',
  'step.date': 'Simulation date',
  'basic.dob': 'Date of birth',
  'basic.nationality': 'Nationality',
  'basic.nationalityHint':
    'Type a country name in English or Chinese, or its three-letter code (ISO 3166-1 alpha-3), for example China or CHN.',
  'basic.nationalitySelected': 'Selected: {name} ({code})',
  'screening.criminality':
    'Do you have a criminal record in the UK or overseas?',
  'screening.breach': 'Have you breached immigration rules?',
  'screening.breachHint':
    'This includes overstaying, breaching visa conditions, deception, obstructing immigration control or illegal entry. Illegal entry as an adult on a non-protection route still leads to regulated review by the engine.',
  'screening.debt': 'Do you have any outstanding government debt?',
  'screening.message':
    'You have reported a criminal record, which needs regulated professional assessment. This simulator stops the automated assessment here and does not collect further information.',
  'screening.ifBno': 'For people on the BN(O) visa: ',
  'breaches.title': 'Immigration breach records',
  'breaches.item': 'Breach record',
  'breaches.add': 'Add a breach record',
  'breaches.type': 'Breach type',
  'breaches.date': 'Date of the breach (required)',
  'breaches.article31':
    'Do you consider yourself protected by Refugee Convention Article 31?',
  'breaches.required':
    'Add at least one breach record, or answer no to immigration breaches.',
  'episodes.resettlementScheme': 'Resettlement or sponsorship route',
  'episodes.sustainedActivity': 'Sustained activity on this route',
  'episodes.globalTalentEndorsement':
    'Endorsement or prize for your first Global Talent permission',
  'episodes.globalTalentEndorsementHint':
    'If your endorsing body is not listed below, leave this as “Not provided / unsure”.',
  'episodes.endorsement.RESEARCH_BODY':
    'Research body endorsement (Royal Society, British Academy, Royal Academy of Engineering or UKRI)',
  'episodes.endorsement.ARTS_COUNCIL_ENGLAND':
    'Arts Council England endorsement',
  'episodes.endorsement.TECH_NATION': 'Tech Nation endorsement',
  'episodes.endorsement.PRIZE': 'A prize listed in Prestigious Prizes',
  'episodes.globalTalentCriteria': 'Endorsement criteria',
  'episodes.criteria.EXCEPTIONAL_TALENT': 'exceptional talent',
  'episodes.criteria.EXCEPTIONAL_PROMISE': 'exceptional promise',
  'episodes.familyPermission': 'Appendix FM permission type',
  'episodes.familyPermission.PARTNER_FIVE_YEAR': 'Partner, 5-year route',
  'episodes.familyPermission.PARTNER_TEN_YEAR': 'Partner, 10-year route',
  'episodes.familyPermission.PARENT': 'Parent of a child',
  'episodes.familyPermissionHint':
    'Enter your partner’s status in the Family relationships step, and your own and your partner’s income for the last completed tax year in the Earnings by tax year step (for the 5-year route’s financial requirement).',
  'episodes.innovatorSettlementCriteria':
    'Settlement endorsement criteria met by the business (INNF 17.1(f))',
  'episodes.innovatorCriteriaHint':
    'Select every criterion met. Leaving all unchecked means “None of the above”.',
  'episodes.innovatorCriteriaNone': 'None of the above',
  'episodes.innovatorSettlementEndorser':
    'Who issued your Innovator Founder settlement endorsement?',
  'episodes.innovatorSettlementEndorserHint':
    'If it is a Legacy Endorsing Body, compare it with the body that supported your last grant of permission (INNF 17.5).',
  'episodes.innovatorEndorser.NON_LEGACY': 'A non-legacy Endorsing Body',
  'episodes.innovatorEndorser.LEGACY_SAME': 'The same Legacy Endorsing Body',
  'episodes.innovatorEndorser.LEGACY_DIFFERENT':
    'A different Legacy Endorsing Body',
  'episodes.innovatorCriteria.INVESTMENT':
    'At least £50,000 invested in the business and actively spent furthering it (INNF 17.1(f)(i))',
  'episodes.innovatorCriteria.CUSTOMERS':
    'Customer numbers at least doubled in the last 3 years and exceed the average for comparable UK businesses (INNF 17.1(f)(ii))',
  'episodes.innovatorCriteria.RESEARCH_AND_IP':
    'Significant research and development activity, with an application for intellectual property protection in the UK (INNF 17.1(f)(iii))',
  'episodes.innovatorCriteria.REVENUE':
    'At least £1,000,000 in annual gross revenue in the last full accounting year (INNF 17.1(f)(iv))',
  'episodes.innovatorCriteria.EXPORT_REVENUE':
    'At least £500,000 in annual gross revenue in the last full accounting year, including at least £100,000 from exports (INNF 17.1(f)(v))',
  'episodes.innovatorCriteria.JOBS':
    'At least 10 full-time equivalent jobs created for settled workers (INNF 17.1(f)(vi))',
  'episodes.innovatorCriteria.JOBS_WITH_SALARY':
    'At least 5 full-time-equivalent jobs created for settled workers, each paying an average of at least £25,000 a year in gross salary, excluding allowances (INNF 17.1(f)(vii))',
  'episodes.privateLifeRoute': 'Basis of Appendix Private Life permission',
  'episodes.privateLifeRoute.CHILD':
    'Granted as a child (under 18, with at least 7 years of continuous residence in the UK; PL 3.1 / 10.1)',
  'episodes.privateLifeRoute.YOUNG_ADULT':
    'Aged 18–24, arrived before 18 and has lived continuously in the UK for at least half their life (PL 4.1)',
  'episodes.privateLifeRoute.ADULT':
    'Other (aged 18 or over on the date of application: more than 20 years of continuous residence in the UK, or very significant obstacles to integration into the country they would have to live in if required to leave the UK; PL 5.1)',
  'benefits.protectionStatusRevoked':
    'My protection status has been revoked or I have renounced it (STP 4.1)',
  'benefits.asylumSupportRepayment':
    'Do you need to repay asylum support costs?',
  'result.olderVisaNotice':
    'Permission {periods} is entered in the questionnaire as “Other”, so it is not counted towards the qualifying period for settlement. If it was Tier 1 (Entrepreneur, Investor or General) or Representative of an Overseas Business, go back and choose that option: the date will be earlier.',
  'result.period': 'from {from} to {to}',
  'result.principalPeriod':
    'held by the principal applicant from {from} to {to}',
  'result.protectionNotice':
    'Protection route conclusions reflect only the published policy framework. Article 31 safeguards, whether time before the routes launch will count, and repayment and public funds details have not yet been published. Read these conclusions alongside the pending details.',
  'result.swHc791Notice': `Under Statement of Changes HC 791, Skilled Worker settlement applications made on or after ${hc791From} are subject to its new requirements (SRC-814 Implementation, p6).`,
  'episodes.hint':
    'Enter the start and end dates of each grant of immigration permission. Leave the list empty if you have none.',
  'episodes.item': 'Permission period',
  'episodes.add': 'Add a permission period',
  'studentFunds.intro':
    'Optional Student application funds check for this permission record.',
  'studentFunds.appliedOn': 'Student application filing date',
  'studentFunds.filingDateHint':
    'If you change this date, recalculate any foreign-currency amounts using the applicable exchange rate on the new filing date ({date}). Your figures stay saved until you update them.',
  'studentFunds.applicationKind':
    'How did you apply for this Student permission?',
  'studentFunds.entry-clearance':
    'Applied from outside the UK (entry clearance)',
  'studentFunds.permission-to-stay':
    'Applied from inside the UK (permission to stay)',
  'studentFunds.sabbatical': 'Applied as a Student Union Sabbatical Officer',
  'studentFunds.residenceFrom': 'Start of residence in the UK with permission',
  'studentFunds.residenceHint':
    'Use the period of living in the UK with permission up to the application date. Check the Home Office guidance if this period included extended travel or breaks in permission.',
  'studentFunds.studyType': 'Where or how will you study?',
  'studentFunds.studyTypeHint':
    'For a course split across locations, select London only if more than half the course takes place in the City of London or the Greater London boroughs listed in the Home Office guidance. Use the study locations.',
  'studentFunds.differentialEvidenceHint':
    'If Appendix Student ST 22.1 applies, you must still meet the financial requirement. You can usually apply without attaching evidence, but the Home Office may ask for it later.',
  'studentFunds.london': 'In London',
  'studentFunds.outside-london': 'Outside London',
  'studentFunds.boarding':
    'Residential independent school, with living costs included in boarding fees',
  'studentFunds.courseMonths': 'Course length in months',
  'studentFunds.courseHint':
    'Use the length on your CAS. Count a partial month as a full month.',
  'studentFunds.monthsError': 'Enter a course length greater than zero.',
  'studentFunds.outstandingFees': 'Outstanding fees (GBP)',
  'studentFunds.feesHint':
    'Use the CAS and sponsor receipts to enter unpaid course fees for the first academic year or the whole course if shorter.',
  'studentFunds.boardingFeesHint':
    'Use the CAS and sponsor receipts to enter the course and boarding fees still owed for one academic year, after payments already credited to those fees.',
  'studentFunds.accommodationDeposit': 'Qualifying accommodation deposit (GBP)',
  'studentFunds.depositHint':
    'Use the amount shown on your CAS or sponsor receipt for accommodation the sponsor arranged and you paid directly to it. This can reduce living costs only. Enter 0 if none.',
  'studentFunds.cash':
    'Lowest available balance during the evidence period (GBP)',
  'studentFunds.cashHint':
    'Use eligible, immediately accessible funds under Appendix Finance. For foreign currency, use the applicable exchange rate on the filing date. Enter 0 if you are using no account funds.',
  'studentFunds.shareEvidenceHint':
    'After changing a date or an answer in a shared scenario, fill in any newly shown questions. The link carries the answers for the scenario originally shared.',
  'studentFunds.cashAmountBasis':
    'How was the account balance stated in pounds?',
  'studentFunds.cashAmountBasisHint':
    'If any account funds were in another currency, confirm the conversion for the filing date shown below. Update the balance above if it changes.',
  'studentFunds.sterling': 'All account funds were held in GBP',
  'studentFunds.converted':
    'I converted the balance at the applicable rate for {date}',
  'studentFunds.unconfirmed': 'I still need to check',
  'studentFunds.cashFrom': 'First day covered at this balance or above',
  'studentFunds.cashThrough':
    'Closing balance date on the latest account evidence',
  'studentFunds.cashEvidenceOn': 'Date of the latest account evidence',
  'studentFunds.cashEvidenceHint':
    'Enter the date printed on the statement or letter and the closing balance date from that same document. If an older draft has only the closing balance date, add the document date.',
  'studentFunds.officialSponsorship':
    'Amount covered by official sponsorship (GBP)',
  'studentFunds.sponsorshipHint':
    'Use the eligible amount covering the fees and living costs entered here, as confirmed on the CAS or sponsor’s letter. Enter 0 if none.',
  'studentFunds.studentLoan':
    'Amount covered by a qualifying student loan (GBP)',
  'studentFunds.loanHint':
    'Use the eligible amount covering the fees and living costs entered here, as confirmed in the lender’s letter under Appendix Finance. Enter 0 if none.',
  'studentFunds.loanLetterOn': 'Date of the student loan letter',
  'episodes.empty': 'No permission periods added.',
  'episodes.route': 'Immigration route',
  'episodes.olderVisas':
    'How to enter an older visa (Tier 1, Tier 2, Innovator, overseas business representative) or a short English course',
  'episodes.olderVisas.skilledWorker':
    'Tier 2 (General): choose Skilled Worker.',
  'episodes.olderVisas.globalTalent':
    'Tier 1 (Exceptional Talent): choose Global Talent.',
  'episodes.olderVisas.innovatorFounder':
    'Innovator: choose Innovator Founder.',
  'episodes.olderVisas.tier1':
    'Tier 1 (Entrepreneur, Investor or General): it has an option of its own. For Tier 1 (Graduate Entrepreneur), choose Other.',
  'episodes.olderVisas.representative':
    'Representative of an Overseas Business: it has an option of its own.',
  'episodes.olderVisas.visit':
    'Short-term Student (English language) and its predecessors: choose Visit. That time does not count towards Long Residence (LR 11.1(a)), and Student or Other would make the Long Residence date too early. For a short course on an ordinary Student visa, still choose Student.',
  'episodes.from': 'Valid from',
  'episodes.to': 'Valid to',
  'episodes.gap':
    'Permission period {previous} ended on {end}, leaving a gap of {days} day{days:s} before this one starts. The years may have to be counted again from here. If the application for this one was made in the UK before the earlier one expired, was still undecided from that expiry until this one started (including a timely administrative review), was not withdrawn, and the applicant did not leave the UK in that time, the earlier one stayed valid throughout (Immigration Act 1971 s 3C): change “Valid to” in permission period {previous} to {until}, the day before this one starts. Otherwise keep the dates on the documents.',
  'episodes.takenAsRenewed':
    'You did not enter this date. These answers come from a comparison in the Scenario lab (What-if), which takes this permission as renewed on time and gives it a later date. The date you entered was {date}. Setting the simulation date back to {date} or earlier, or adding a later permission after this one, restores it.',
  'episodes.roleHint':
    'Choose dependant if this permission was granted as someone else’s dependant, for example the partner or child of a Skilled Worker or Global Talent holder, whether or not you were granted at the same time. Otherwise choose main applicant, for example a Skilled Worker, or a partner of a British citizen or settled person holding a family visa.',
  'episodes.role': 'Applicant role',
  'episodes.MAIN': 'Main applicant',
  'episodes.DEPENDANT': 'Dependant',
  'episodes.soc': 'SOC 2020 occupation code (optional)',
  'episodes.salary': 'Sponsored annual salary (GBP, optional)',
  'episodes.settlementSalaryHint':
    'If you are on a qualifying absence under SW 24.4(b), or returned from one in the month before applying for settlement, enter the salary on return to work as confirmed by your sponsor.',
  'absences.hint':
    'Enter the dates you left and returned to the UK. Continue if you have no absences. You can remove existing entries.',
  'absences.item': 'Absence',
  'absences.add': 'Add an absence',
  'absences.empty': 'No absences added.',
  'absences.from': 'Date you left the UK',
  'absences.to': 'Date you returned',
  'income.hint':
    'Enter earnings for the 7 completed UK tax years before the simulation date. Leave unknown amounts blank. Enter 0 for no earnings. All amounts are in GBP.',
  'income.taxYearHint':
    'The UK tax year runs from 6 April to 5 April the following year. Changing the simulation date in the final step updates these years.',
  'income.simulationDate':
    'Tax years are listed for the simulation date {date}; change it in the last step.',
  'income.assumed':
    'These answers come from a comparison in the Scenario lab (What-if), which takes earnings as unchanged in some tax years left blank, as noted beside them. Changing the earnings of any year cancels this.',
  'income.assumedYear':
    'The comparison takes this as the same as {year} (£{amount}). You did not enter it.',
  'income.copyAbove': 'Same as {year}',
  'income.earlier': 'Earlier tax years (optional)',
  'income.earlierHint':
    'Sustained contribution on Protection Work and Study is assessed over the whole qualifying period: personal earnings must reach £{amount} in {years} tax years. Years before the 7 above are therefore listed too. You can leave these blank. Where a blank year could change the outcome, this requirement shows as to be confirmed.',
  'income.earnings': 'Personal annual earnings',
  'income.partner': 'Partner annual earnings (optional)',
  'income.partnerHint':
    'Leave partner earnings blank if you are not relying on them.',
  'income.cashSavings': 'Cash savings (you and your partner combined, £)',
  'income.cashSavingsHint':
    'Savings can cover an income shortfall: at least £{base} plus the shortfall (E-LTRP.3.1(b); settlement applications do not multiply by 2.5 under E-ILRP.1.3(1A)). Enter 0 if you have no savings.',
  'benefits.partnerSpecifiedBenefit':
    "My partner receives a benefit listed in E-LTRP.3.3(a) (such as Carer's Allowance, Personal Independence Payment, Disability Living Allowance or Attendance Allowance)",
  'benefits.maintenance.title': 'Adequate maintenance and accommodation',
  'benefits.maintenance.intro':
    'Enter the financial and accommodation details for the application and the household details for the Income Support comparison on the decision date. Leave uncertain answers blank.',
  'benefits.maintenance.applicationDate':
    'These answers cover the application on {date}.',
  'benefits.maintenance.proposedDate':
    'New answers will apply to the application on {date}.',
  'benefits.maintenance.reviewDate':
    'The saved answers cover {date}. Review the amounts and decision date, and confirm the evidence and accommodation for the new application date.',
  'benefits.maintenance.principal': 'Principal applicant',
  'benefits.maintenance.decisionDate': 'Actual or expected decision date',
  'benefits.maintenance.decisionBeforeApplication':
    'The decision date cannot be before the application date.',
  'benefits.maintenance.adultCouple':
    'Does the comparison household consist of two adults aged {age} or over with no dependants other than qualifying children?',
  'benefits.maintenance.dependentChildren':
    'Number of dependent children included in the Income Support comparison',
  'benefits.maintenance.childrenHint':
    'Count qualifying dependent children regardless of citizenship. Enter 0 if none.',
  'benefits.maintenance.premiums':
    'Applicable Income Support premiums for the equivalent household',
  'benefits.maintenance.premiumsHint':
    'Enter the family, pensioner, disability and carer premiums whose qualifying conditions are met. The calculation already applies Income Support Regulations Schedule 2 paragraphs 5–6, so you do not need to decide which premiums can be combined: where two cannot both apply, only the higher counts, and the others are added as usual. Whether paragraph 6(2) covers a child’s enhanced disability premium is still to be confirmed (PD-640).',
  'benefits.maintenance.premiumsConfirmed':
    'Have you checked the applicable premiums and entered them all, or confirmed that none apply?',
  'benefits.maintenance.premium.family': 'Family premium (count)',
  'benefits.maintenance.premium.pensioner': 'Pensioner premium (count)',
  'benefits.maintenance.premium.disability':
    'Couple disability premium (count)',
  'benefits.maintenance.premium.enhancedDisability':
    'Couple enhanced disability premium (count)',
  'benefits.maintenance.premium.severeDisabilityLower':
    'Couple severe disability premium, lower rate (count)',
  'benefits.maintenance.premium.severeDisabilityHigher':
    'Couple severe disability premium, higher rate (count)',
  'benefits.maintenance.premium.disabledChild':
    'Disabled child premium (qualifying children)',
  'benefits.maintenance.premium.enhancedDisabledChild':
    'Enhanced disabled child premium (qualifying children)',
  'benefits.maintenance.premium.carer': 'Carer premium (qualifying carers)',
  'benefits.maintenance.weeklyNetIncome':
    'Current qualifying weekly net income (£)',
  'benefits.maintenance.weeklyNetIncomeHint':
    'Use evidenced income after tax and National Insurance. Average variable income and include only benefits currently received and due. Include applicant earnings only if they are in the UK with permission to work. Third-party support generally does not count. Appendix FM-SE paragraph 1(b) allows evidenced maintenance from a former partner, including eligible child maintenance, maintenance grants or stipends for undergraduate or postgraduate study or research, and income from an adult dependent child who still lives in the UK household and counts under Appendix FM. If an eligible study maintenance grant or stipend has been awarded but has yet to start, Appendix FM-SE paragraphs 10(g) and 20(f) allow you to count the annual award as if received in the {lookbackMonths} months before applying. The award documentation must confirm the annual amount, payment starting within {startMonths} months of applying, and payment for at least {minPaymentMonths} months or a full academic year from the application or payment start date. This applies to grants and stipends. If payments have begun, Appendix FM-SE paragraph 10(g)(ii) requires personal bank statements covering the part of the {lookbackMonths} months before applying when payments were received, showing they went into the recipient’s account. Student loans are excluded. Enter eligible cash gifts under qualifying savings. Round weekly equivalents down to a penny.',
  'benefits.maintenance.cashSavings':
    'Qualifying cash savings for adequate maintenance (£)',
  'benefits.maintenance.cashSavingsHint':
    'Use the amount supported under Appendix FM-SE paragraphs 11 and 11A. Enter 0 if you rely on no savings.',
  'benefits.maintenance.weeklyHousing': 'Weekly rent or mortgage costs (£)',
  'benefits.maintenance.weeklyHousingHint':
    'Use your evidenced weekly housing cost and round the weekly equivalent down to a penny. Enter 0 if there is no cost.',
  'benefits.maintenance.weeklyCouncilTax': 'Weekly Council Tax (£)',
  'benefits.maintenance.weeklyCouncilTaxHint':
    'Use your evidenced weekly liability and round the weekly equivalent down to a penny. Enter 0 if nothing is due.',
  'benefits.maintenance.evidence':
    'Can you provide the required benefit and financial evidence for adequate maintenance on this application?',
  'benefits.maintenance.evidenceHint':
    'Check the official award letter with the current amount, a bank statement showing payment in the {months} months before application, and the specified evidence of income, savings and housing costs. Choose No only if the evidence requirement cannot be met.',
  'benefits.maintenance.accommodation':
    'Can you show that the accommodation meets the requirement?',
  'benefits.maintenance.accommodationHint':
    'The household must own or lawfully occupy the accommodation with exclusive use of the space it needs, without recourse to public funds. It must meet overcrowding and public health rules. Leave unsure if compliance or an exception still needs checking.',
  'benefits.maintenance.moneyError':
    'Enter an amount of 0 or more, to the nearest penny.',
  'benefits.maintenance.countError': 'Enter a whole number of 0 or more.',
  'benefits.maintenance.severeDisabilityError':
    'Choose either the lower or the higher severe disability premium rate for the couple.',
  'benefits.maintenance.premiumOnceError':
    'The equivalent household can include this premium only once.',
  'benefits.maintenance.premiumChildError':
    'This premium counts once for each qualifying dependent child, so it cannot be more than the number of dependent children entered.',
  'benefits.maintenance.premiumFamilyError':
    'The family premium needs at least one qualifying dependent child and counts only once. Enter 0 if there are no dependent children.',
  'benefits.maintenance.premiumCarerError':
    'The carer premium counts only once for each of the applicant and partner who qualifies.',
  'benefits.hint':
    'Enter any benefits or statutory payments received. Public funds are the benefits and services listed in the Immigration Rules, such as Universal Credit, Housing Benefit, Child Benefit and Personal Independence Payment. Statutory payments are paid by employers under the law, such as Statutory Maternity Pay and Statutory Sick Pay, and are not public funds. The reform column uses this definition as a modelling assumption; the final scope and exemptions are still to be set (PD-013). Leave the end date blank if it is still being received.',
  'benefits.item': 'Payment record',
  'benefits.add': 'Add a payment record',
  'benefits.empty': 'No payment records added.',
  'benefits.type': 'Benefit or payment name',
  'benefits.from': 'Start date',
  'benefits.to': 'End date (optional)',
  'relationships.hint':
    'Add a partner, parent or child relevant to this scenario. Names and identity documents are not needed.',
  'relationships.item': 'Family relationship',
  'relationships.add': 'Add a family relationship',
  'relationships.empty': 'No family relationships added.',
  'relationships.type': 'Relationship to you',
  'relationships.PARTNER': 'Partner',
  'relationships.PARENT': 'Parent',
  'relationships.CHILD': 'Child',
  'relationships.status': 'Their status',
  'relationships.BRITISH_CITIZEN': 'British citizen',
  'relationships.SETTLED': 'Settled',
  'relationships.OTHER': 'Other',
  'english.hint':
    'Select “Not provided / unsure” if you are unsure whether an exemption applies.',
  'date.label': 'Which date would you like to simulate?',
  'date.hint':
    'The default is today. You can choose another date. Changing it updates the income years. Check them before viewing your results.',
  'date.reviewIncome': 'Go back to check earnings',
  'error.required': 'Complete this field.',
  'error.nationality':
    'Choose a country or territory from the list, or enter its three-letter code from the list.',
  'error.range': 'The end date must not be before the start date.',
  'error.soc': 'Enter a four-digit SOC 2020 occupation code, or leave blank.',
  'game.day': 'Day {day} of 3',
  'game.morning': 'Good morning',
  'game.beginDay': 'Get up and start the day',
  'game.mailCount': '{count} letter{count:s} in your mailbox',
  'game.noFestival': 'An ordinary day, with little things to look forward to.',
  'game.sunny': 'Sunny',
  'game.cloudy': 'Cloudy',
  'game.rain': 'Rain',
  'game.snow': 'Snow',
  'game.workday': 'Workday',
  'game.weekend': 'Weekend',
  'game.special': 'Special day',
  'game.fastForward': 'Fast-forward this season',
  'game.fastConfirm':
    'Follow a daily routine for the rest of the season, stopping for events.',
  'game.endDay': 'Call it a day',
  'game.sleep': 'Go to sleep',
  'game.sleepConfirm':
    'Return to bed and end the day? Any unread events will arrive first.',
  'game.confirm': 'Confirm',
  'game.cancel': 'Not yet',
  'game.daysReview': 'Days of this season',
  'game.bag': 'Bag',
  'game.friends': 'Townsfolk',
  'game.gift': 'Give a gift',
  'game.giftDone': 'You already gave a gift today',
  'game.emptyBag': 'Your bag is empty.',
  'game.eat': 'Eat',
  'game.cook': 'Cook',
  'game.kitchen': 'Kitchen',
  'game.kitchenHint': 'Cook at the kitchen in your home.',
  'game.recipeNeeds': 'Needs',
  'game.buy': 'Buy',
  'game.quantity': 'Quantity',
  'game.purchased': 'Added to your bag',
  'game.itemFallback': 'Item',
  'game.hours': 'Opening hours',
  'game.closed': 'Closed now',
  'game.closedLabel': 'Closed',
  'game.noVisaActions': 'No immigration actions are available here right now.',
  'game.tooLate':
    'There is not enough time to finish before closing at {time}.',
  'game.tooLateSome':
    'Some things cannot be finished before closing at {time}; only those that still fit today are listed.',
  'game.openAllDay': 'Open all day',
  'game.minutes': '{count} minutes',
  'game.peopleHere': 'People here',
  'game.talk': 'Talk',
  'game.finishedTalking': 'See you later',
  'game.reveal': 'Show full line',
  'game.plot': 'Plot {count}',
  'game.plant': 'Plant',
  'game.water': 'Water',
  'game.watered': 'Watered today',
  'game.harvest': 'Harvest',
  'game.growth': 'Growth {count} / {days}',
  'game.cropMaturity': 'Days to maturity with watering · {days}',
  'game.cropMature': 'Ready to harvest.',
  'game.cropTimeLeft': 'Days left this season after today · {days}',
  'game.cropSeasonWarning':
    'Any crops left in the ground will be cleared when the season changes.',
  'game.noSeeds': 'No seeds for this season. Visit the corner shop.',
  'game.rentFirst': 'Rent a plot at the allotment shed first.',
  'game.fish': 'Fish',
  'game.cast': 'Cast the line',
  'game.waitingFish': 'Watch the float…',
  'game.bite': 'A bite! Reel in now!',
  'game.reel': 'Reel in',
  'game.fishWin': 'Caught it!',
  'game.fishMiss': 'It got away',
  'game.castingFish': 'A swing of the rod; the line lands…',
  'game.reelingFish': 'Pulling the line back in…',
  'game.fishEasy': 'Easy mode (2 seconds)',
  'game.fishEasyHint':
    'When the float dips, press Space / E or tap Reel in within 2 seconds. Space / E also casts the line.',
  'game.fishFirst': 'First catch! Added to your collection.',
  'game.fishCollected': 'Hello again! See this fish in your collection.',
  'game.fishJunk': 'A little pond surprise, brought safely ashore.',
  'game.fishRetry': 'Try again. No game time or items were used.',
  'game.kitchenAdd': 'Add {item} × {count}',
  'game.kitchenServe': 'Plate up and serve',
  'game.kitchenStep': 'Step {step} / {total}',
  'game.kitchenSkip': 'Skip the steps and finish cooking',
  'game.kitchenRecipes': 'Back to recipes',
  'game.kitchenComment': 'A little homemade goodness, just right.',
  'game.kitchenNoIngredients':
    'You do not have the ingredients for any dish yet: vegetables come from allotment harvests, and perch from the pond.',
  'game.prepare-dumplings': 'Fold the dumplings and simmer',
  'game.prepare-summer-corn': 'Turn the corn on the grill',
  'game.prepare-turnip-soup': 'Stir the simmering soup',
  'game.prepare-corn-soup': 'Stir until creamy',
  'game.prepare-baked-potato': 'Bake until fluffy inside',
  'game.prepare-salad': 'Toss gently',
  'game.prepare-fish-and-potatoes': 'Turn the fish in the pan',
  'game.prepare-strawberry-jam': 'Stir until the jam thickens',
  'game.fishHint':
    'When the float dips, press Space / E or tap Reel in within 0.6 seconds.',
  'game.mailbox': 'Mailbox',
  'game.readMail': 'Read the next letter',
  'game.noMail': 'All caught up with the post.',
  'game.desk': 'Desk',
  'game.bed': 'Bed',
  'game.exitHome': 'Leave home',
  'game.interact': 'Interact: {name}',
  'game.goHome': 'Go home',
  'game.muted': 'Sound off',
  'game.unmuted': 'Sound on',
  'game.continueFast': 'Continue the routine after this event',
  'game.eventResult': 'What happened next',
  'site.progress': 'My progress',
  'hub.progress':
    'My progress: the questionnaire drafts saved in this browser for every country',
  'progress.intro':
    'A summary of the questionnaire drafts saved in this browser for each country: each is recalculated with the current policy, its pathway dates are listed in date order, and changes are flagged after a policy update.',
  'progress.simulatedOn': 'Calculated for the simulation date {date}',
  'progress.viewResultAria': '{country}: View results',
  'progress.editAria': '{country}: Edit inputs',
  'progress.timeline': 'Timeline',
  'progress.daysLeft': 'in {days} day{days:s}',
  'progress.daysAgo': '{days} day{days:s} ago',
  'progress.today': 'today',
  'progress.noDate': 'No date yet',
  'progress.checksTitle': 'Fee budget and items to confirm',
  'progress.toConfirm': '{count} requirement{count:s} still to be confirmed',
  'progress.note': 'Notes',
  'progress.noteHint':
    'Notes are saved as you type, only in this browser, and are not included in share links or saved scenarios.',
  'progress.changesTitle': 'Changes since you last confirmed',
  'progress.acknowledge': 'Got it',
  'progress.change.policy':
    '{ruleSet}: policy check date changed from {from} to {to}',
  'progress.change.status': '{pathway}: status changed from “{from}” to “{to}”',
  'progress.change.date': '{pathway}: {label} changed from {from} to {to}',
  'progress.change.added': '{pathway}: new in the result',
  'progress.change.removed': '{pathway}: no longer in the result',
  'progress.emptyTitle': 'No finished drafts in this browser yet',
  'progress.empty':
    'This page brings together the drafts saved from each country’s questionnaire. Once you finish a questionnaire, its draft is saved in this browser and shown here.',
  'progress.startAria': '{country}: Start simulation',
  'progress.privacyTitle': 'How this page stores your data',
  'progress.privacy':
    'Everything on this page is calculated and stored only in this browser and is never uploaded. Others using a shared device may see it. Clearing your browser data deletes your notes and confirmed summaries.',
};
