# Water Security Atlas — The Problem Space

**Artifact:** `docs/problem-space.md`
**Position in the lifecycle:** Pre-Commission research. This document is an input to Phase 0 (the Mandate). It precedes the Charter; nothing in it is frozen, and it deliberately does not choose the one-sentence question — that decision belongs to Frame and to the Product Director.
**Drafted by:** Domain research session (Principal Sustainability Researcher / Product Strategist role), for the Product Director.
**Date:** 4 July 2026
**Canon:** Written against `studio/philosophy.md`, `studio/workflow.md`, `studio/roles.md` as present in this repository on this date (verified identical to the Public Data Lab canon).

> **Status:** Draft, awaiting Product Director review.
> **What changed:** First complete draft.
> **Open questions:** Collected in §9.
> **Decisions needed:** Whether this document justifies opening Phase 0 (Commission). No one-way doors are closed here.

**A convention this document applies to itself.** Per Principle 4 of the constitution, claims below are qualified as *(reported)* — an institution's self-published figure; *(estimated)* — a derived or expert figure; *(modeled)* — the output of a formal model; or *(contested)* — carrying credible published challenge. Where a number matters, its source and vintage are named inline and collected in §10. A problem-space document that laundered estimates into facts would disqualify itself.

---

## 1. Executive Summary

India is at once one of the most data-rich and least data-legible water economies on Earth. The Ministry of Jal Shakti, the Central Ground Water Board, the Central Water Commission, the India Meteorological Department, the Central Pollution Control Board, two dozen state departments, and several flagship missions each publish measurements continuously — rainfall grids reaching back to 1901, weekly reservoir bulletins, groundwater assessments across roughly seven thousand administrative units, water-quality readings from over four thousand monitoring stations, and a household-level tap-connection register covering nearly two hundred million rural households. Almost none of it converts into public understanding. The data is public in the narrow legal sense — released — and private in every sense that matters.

This document argues that the problem worth solving is **not missing data. It is that India's water data cannot be read as a system, cannot be checked, and cannot be remembered.**

Eight findings support that claim, developed in the sections that follow:

1. **Water security is a systems property, but India measures it in institutional silos.** Rainfall, groundwater, reservoirs, quality, and drinking-water infrastructure are measured by different agencies, on different geographies, on different calendars, in different units. The seams between the silos — where rainfall meets recharge, where a new tap meets a falling aquifer, where crop procurement meets extraction — are where water security is actually decided, and no public product shows them.
2. **Existing portals are organized around the institution, not the question.** They mirror org charts and mission KPIs. A citizen arrives asking "is my district running out of water?" and is handed a GIS layer-picker or a scheme progress-tracker. This is the constitution's named failure mode, and India's water portals exhibit it almost without exception.
3. **The most consequential numbers are estimates presented as facts.** Groundwater extraction — the largest single term in India's water budget — is essentially unmetered; the official "assessment" is the output of a normative methodology (GEC-2015), not a measurement, yet it is published and cited as though measured. Category labels ("over-exploited," "safe") are model thresholds with regulatory force.
4. **Progress dashboards measure infrastructure; people experience service.** The Jal Jeevan Mission reports ~15.8 crore rural households with tap connections *(reported, self-certified by states, mid-2026)*, while independent assessments and the government's own functionality surveys indicate that a substantially smaller share receive reliable, adequate, safe water. The gap between coverage and functionality is where public trust in water data goes to die.
5. **History is being overwritten.** Several flagship dashboards display only the current state; previous states are not archived in public, methodologies change between assessment rounds, and administrative units are redrawn — so trends, the single most decision-relevant form of water information, often cannot be independently reconstructed.
6. **The one official attempt at synthesis is dead.** NITI Aayog's Composite Water Management Index published two editions (2018, 2019), then subsequent editions were withheld for "internal use." Cross-sector synthesis of India's water condition is currently *unowned* by any public institution.
7. **Even the crisis narrative rests on untraceable numbers.** The two most-cited statistics about Indian water — "600 million people face high-to-extreme water stress" and "21 cities will run out of groundwater by 2020" — originate in the CWMI 2018 report and could not be traced to primary studies by journalists who tried *(contested)*. The most famous facts about India's water crisis fail the one-action provenance test. That is not a detail; it is the clearest possible evidence of the gap this studio exists to close.
8. **Identifiable people cannot make identifiable decisions.** A farmer choosing a crop, a family choosing whether to trust a tap, a journalist verifying a ministerial claim, a district collector prioritizing scheme convergence, a researcher building a time series, an MP asking a supplementary question — each is blocked in a specific, describable way (§4).

Two cautions temper the opportunity. First, an observatory that beautifully re-presents self-reported, unverifiable official figures would *add* false credibility to them — the studio would become a laundering service with good typography. Any future product must treat verification status as a first-class property of every number. Second, for some of the most important questions (actual extraction, actual tap functionality), the honest current answer may be "the data does not exist at trustworthy quality" — a finding the workflow's circuit breaker exists to honor, and one this document flags in advance (§8).

The problem deserves solving because water is the medium through which climate change, agrarian distress, urban growth, and public-health risk will be experienced by more Indians than any other — and because the gap between what India measures and what Indians understand is wide, consequential, and, unlike the hydrology, fixable.

---

## 2. Definition of the Problem

### 2.1 What "water security" means in the Indian context

The working definition adopted here follows UN-Water (2013): the capacity of a population to safeguard sustainable access to adequate quantities of acceptable-quality water for livelihoods, well-being, and development, with acceptable risk from water-related disasters. For India, that abstraction resolves into five concrete dimensions, each with its own data regime and its own failure modes:

1. **Availability** — how much water exists, where, when. India receives roughly 70–80% of its annual precipitation in the four monsoon months *(estimated, IMD climatology)*, making storage — in reservoirs, in tanks, in soil, and above all in aquifers — the central fact of Indian water. India is the world's largest extractor of groundwater, withdrawing on the order of 240–250 billion cubic metres a year, roughly a quarter of the global total *(estimated, CGWB/World Bank, various years)*.
2. **Access** — whether water reaches people. The Jal Jeevan Mission has driven rural tap coverage from ~17% of households in 2019 to a reported ~80%+ in 2026 *(reported, JJM IMIS; see §3.1)*. Access remains stratified by geography, caste, and gender; the burden of fetching water where taps fail falls overwhelmingly on women *(estimated, NSS/Time Use Survey 2019)*.
3. **Quality** — whether the water is safe. Geogenic arsenic across the Gangetic and Brahmaputra basins, fluoride across large parts of peninsular and western India, salinity, nitrate, and emerging uranium contamination affect drinking sources in a majority of states *(reported, CGWB annual water-quality reporting; Mongabay coverage, Jan 2025)*. CPCB's 2025 assessment identifies 296 polluted river stretches across 271 rivers *(reported, from 2022–23 monitoring data)*.
4. **Reliability** — whether access persists. Urban supply is almost universally intermittent; non-revenue water estimates run to 40–50% in major cities, with Delhi's reported as high as 58% *(estimated, contested)*. Rural schemes fail against falling source aquifers. Reliability is the dimension least measured and most experienced.
5. **Resilience and governance** — whether the system can absorb shocks and correct itself. Water is constitutionally a state subject; the centre acts through missions and money. Surface water and groundwater are governed by different agencies under different doctrines despite being one hydrological continuum — a split the Mihir Shah committee (2016) recommended ending by merging the CWC and CGWB into a National Water Commission; the recommendation was not adopted *(reported)*.

"Water security," then, is not a scarcity metric. A district can be water-secure in a drought (good storage, honest allocation, safe sources) and water-insecure in a normal monsoon (contaminated aquifer, broken schemes, inequitable access). It is a **systems property** — the joint outcome of hydrology, infrastructure, agriculture, energy policy, and governance. This is the central conceptual claim of this document, and everything else follows from it.

### 2.2 Why water security is hard for people to understand

Seven structural reasons, each of them a design fact about India's information landscape rather than a deficiency in its citizens:

**(a) Measurement is fragmented by institution.** Rainfall belongs to IMD; river flows and reservoirs to CWC; groundwater to CGWB and state groundwater departments; drinking-water infrastructure to the Department of Drinking Water & Sanitation (JJM); ambient quality to CPCB and state boards; irrigation to agriculture ministries; the integrating portal (India-WRIS) to the National Water Informatics Centre. Each publishes on its own cadence, in its own formats, under its own definitions. No institution owns the whole, and since the CWMI lapsed, none even attempts a synthesis.

**(b) The geographies are incommensurable.** Rainfall comes gridded (0.25°) or by IMD's meteorological districts; groundwater by "assessment units" (blocks/mandals/talukas, ~7,000 of them, redrawn between rounds); reservoirs by basin; quality by monitoring station; JJM by revenue village and habitation; agriculture by district. Aquifers and river basins respect none of these lines. Joining any two of these datasets is a genuine spatial-statistical problem (with real ecological-fallacy risk), which is precisely why almost nobody does it publicly.

**(c) The calendars are incommensurable.** Hydrologists use the water year (June–May); IMD uses monsoon seasons; missions report by fiscal year; groundwater assessments appear at multi-year intervals with methodology revisions between them; CPCB's "2025" report describes 2022–23 water. A reader who does not already know these conventions will draw false conclusions from true numbers.

**(d) Stocks, flows, and depths are systematically confused.** Rainfall is a flow; reservoir storage is a stock; groundwater recharge and extraction are flows; water-table depth is a proxy for a stock. Public communication mixes them freely — "110% of normal rainfall" is read as "no water problem," though a district can bank a surplus monsoon and still mine its aquifer. Confusing a good rain year with water security is the single most common error in Indian water discourse, and no existing product is designed to prevent it.

**(e) Estimates wear the costume of measurement.** Actual groundwater extraction is not metered; it is inferred from proxies (electricity consumption, cropping patterns, norms per well). The biennial Dynamic Ground Water Resource Assessment is the output of a committee methodology (GEC-2015), yet its outputs — "extraction stage 92%," "over-exploited" — circulate as measured facts. The categories carry regulatory force (CGWA restrictions on new extraction follow the classification), which places political-economy pressure on the classification itself *(contested)*. Meanwhile the "improvement" from 17.24% of units over-exploited (2017) to 10.8% (2025) *(reported, CGWB DGWRA 2025)* is genuinely hard to interpret because assessment units, coverage, and method details changed across rounds *(contested; see SANDRP's running critique, 2025–26)*.

**(f) Coverage is reported; service is experienced.** The JJM dashboard counts connections. A tap that runs one hour every third day, or draws from a source that fails in April, counts the same as a tap that works. The government's own functionality assessments — sample surveys, with their own limitations — have found meaningfully lower shares of households receiving adequate, regular, safe supply than the coverage figures imply *(reported/contested; see §3.1)*. Villagers who watch a "Har Ghar Jal certified" village run dry learn to distrust not just the dashboard but public data generally.

**(g) History keeps vanishing.** The JJM IMIS shows today's coverage; yesterday's is not publicly archived. Assessment methodologies (GEC-1997 → GEC-2015) and IMD's climate normals (updated to 1971–2020) shift the baselines. Administrative units split and merge. The consequence: the trend — the one shape of information that answers "are we getting better or worse?" — frequently cannot be reconstructed by anyone outside (and sometimes inside) government. Researchers scrape dashboards nightly precisely because they know the past will be overwritten.

One more fact belongs in the problem definition because it is so diagnostic. The two most-cited statistics about Indian water — *600 million people under high-to-extreme water stress* and *21 cities exhausting groundwater by 2020* — entered circulation via NITI Aayog's CWMI 2018 report and were repeated by nearly every major outlet worldwide. Journalists and researchers who attempted to trace them (notably FactChecker/IndiaSpend and international press in 2019) found no primary study substantiating them in the form quoted *(contested)*. The 21-cities deadline passed without the predicted event; the number continues to be cited in 2026. India's water discourse runs on figures that fail the studio's one-action provenance test — which is simultaneously the clearest evidence that the problem is real and a standing warning about how easily authoritative-looking numbers detach from evidence.

---

## 3. Why Existing Solutions Fall Short

This section analyzes the landscape product by product, then extracts the cross-cutting failure modes. The intent is critique in the constitution's sense: naming failures precisely so they can be avoided, not cataloguing for its own sake. (A formal Source Register assessment of each, with licenses and cadences, is Phase 2 work and is *not* attempted here.)

### 3.1 Jal Jeevan Mission dashboard (ejalshakti / JJM IMIS)

**What it does well.** Almost certainly the largest near-real-time public register of household infrastructure on Earth: reported tap connections for ~19 crore rural households, browsable to village level; village certification status; water-quality testing counts. As an administrative accountability instrument for the mission's own hierarchy, it is genuinely effective — states can be compared, laggards named. The mission it tracks is real: from ~17% rural tap coverage in 2019 to a reported ~15.8 crore households (~80%+) in mid-2026 is, even discounted, one of the largest infrastructure expansions in history *(reported)*.

**Where it fails.** It is organized entirely around the mission's KPI — connections delivered — not around any question a water user has. The data is self-reported by the states being evaluated on it, with certification largely based on infrastructure existence rather than service delivery *(reported; widely documented by 2025–26, including in the government's own framing of the mission's extension to December 2028, which shifted emphasis from coverage to functionality)*. There is no visible uncertainty, no independent verification surface, no source-sustainability information (does the scheme's aquifer still exist in May?), and no public historical archive of its own prior states. It answers "how is the mission doing?" as reported by the mission — a legitimate document, but not public understanding.

### 3.2 India-WRIS / National Water Informatics Centre

**What it does well.** The most ambitious integration attempt: rainfall, river levels and flows, reservoirs, groundwater levels, and water quality on one platform (launched 2019 under the National Hydrology Project), with APIs and downloads. For a technically skilled user who already knows exactly what they want, it is the single most useful thing government publishes on water.

**Where it fails.** It is a data warehouse with a viewer bolted on — the canonical "control panel" the constitution warns about. The default view answers nothing; the burden of turning a question into layer selections falls entirely on the reader. Layers coexist but do not converse: nothing reconciles the rainfall grid with the groundwater assessment with the reservoir bulletin into a statement about a place. Metadata is thin, station coverage and data completeness vary silently, series contain undocumented gaps and discrepancies against local reality *(contested; India Water Portal and academic users have documented mismatches)*, and API/download reliability is uneven. WRIS demonstrates the difference between transparency (released) and legibility (understandable) more clearly than any product in the landscape.

### 3.3 Central Ground Water Board (Dynamic Assessments, NAQUIM, portals)

**What it does well.** The biennial Dynamic Ground Water Resource Assessment is the only nationwide accounting of recharge versus extraction, at ~7,000-unit granularity — a serious, methodologically documented exercise (GEC-2015) sustained for decades. Tens of thousands of observation wells are measured; digital water-level recorder coverage is expanding; the 2025 assessment reports 73.1% of units "safe" and 10.8% "over-exploited," concentrated in the northwest, west, and peninsular south *(reported, DGWRA 2025)*.

**Where it fails.** The assessment is a *model* published as a *verdict*. Extraction is estimated by norms, not metered; recharge is coefficient-based; yet the outputs circulate as facts with regulatory consequences. Block-level categories hide within-block variation that determines whose well actually fails (the ecological fallacy, operationalized). Water levels are measured a few times a year at wells whose representativeness is uneven. Methodology and unit changes across rounds break the trend — the headline national "improvement" cannot be cleanly separated from reassessment effects *(contested)*. Publication is PDF-heavy and portal access clumsy. And groundwater *quality* is reported separately from groundwater *quantity*, though a safe-category block with a fluoride-laced aquifer is not water-secure in any meaningful sense.

### 3.4 India Meteorological Department (rainfall products)

**What it does well.** World-class instrumentation and archives: gridded daily rainfall back to 1901, forecasts at multiple horizons, weekly departure-from-normal reporting at district level. Rainfall is the best-measured variable in Indian water — the data foundation everyone else can build on.

**Where it fails.** For the water-security reader, "% departure from normal" — IMD's dominant public framing — is actively misleading: a district can be "normal" for the season while missing the sowing window entirely (distribution matters more than the total); "normal" itself moved when normals updated to 1971–2020; and rainfall is an *input* to water security, not a measure of it. IMD communicates weather admirably and lets the public infer water — an inference the public reliably gets wrong.

### 3.5 Central Water Commission (reservoir and flow bulletins)

**What it does well.** A weekly live-storage bulletin for ~160 major reservoirs, sustained for decades — the country's only regular public pulse on surface storage, and it demonstrably drives news coverage (e.g., the widely reported drawdown of May 2026, when 13 major reservoirs fell below half of normal storage *(reported)*).

**Where it fails.** The monitored reservoirs are a modest fraction of India's actual storage; the millions of minor tanks and ponds — the storage most rural Indians actually live beside — are invisible (the first Census of Water Bodies, 2023, counted ~2.4 million of them *(reported)*, a one-time stock count with no quality or condition monitoring). "% of live capacity" is published without demand context, so the same number reads as crisis in one basin and comfort in another. Flow data for many stretches is treated as sensitive due to inter-state disputes, and publication is PDF-first.

### 3.6 CPCB / state boards (water quality)

**What it does well.** A genuinely national ambient-quality network (~4,700 NWMP stations, ~2,150 on rivers *(reported)*), a long-running polluted-river-stretches framework that names specific stretches in specific states — 296 stretches on 271 rivers in the 2025 report, down from 351 in 2018 *(reported)* — and legally consequential outputs feeding the National Green Tribunal.

**Where it fails.** The 2025 report describes 2022–23 water — a two-to-three-year lag that makes the data useless for anyone deciding anything now. Classification leans heavily on a single parameter (BOD), which understates chemical, heavy-metal, and pathogen risk. Network density is thin against the river system's actual extent; most small rivers are unmonitored. Drinking-water quality (the CGWB/JJM axis: arsenic, fluoride) lives in different institutions than ambient quality, so no one can see exposure — who is actually drinking what — in one place. And nothing connects quality to health outcomes, which is the only reason a citizen cares.

### 3.7 NITI Aayog Composite Water Management Index

**What it did well.** The only official attempt to say, across sectors and states, "here is how India's water management is going" — 28 indicators, state rankings, two public editions (June 2018, August 2019). Its existence proved the demand: both editions dominated national headlines.

**Why its fate matters more than its content.** Editions three and four were completed and then withheld for "internal use"; by 2023 NITI Aayog was consulting on discontinuing it *(reported)*. The lesson is structural: **cross-sector synthesis embarrasses someone by construction, so a government body will struggle to sustain it.** The CWMI's death created the vacancy this studio would be applying to fill — and is also a warning about the political weather any independent synthesizer should expect. Its secondary lesson: the composite-index form itself (28 indicators → one score → one ranking) obscured more than it revealed and invited gaming; synthesis does not have to mean scoring.

### 3.8 State dashboards and the non-government landscape

State products range from serious (Andhra Pradesh's and Telangana's water resource information systems, Punjab's groundwater reporting) to ornamental, and share the institutional-mirror problem. Outside government: **India Water Portal** (Arghyam) is an excellent editorial archive but not a data product; **WRI Aqueduct** offers modeled global stress indices too coarse for sub-district Indian decisions and frequently misread as measurements; academic products (e.g., IIT Gandhinagar's drought monitors) are rigorous but niche, discontinuity-prone, and unknown to general audiences; CEEW, WELL Labs, and others publish strong one-off analyses that decay because no one stewards them. A thorough competitive scan with licensing detail is Phase 2 work; the honest preliminary conclusion is that **no actor currently occupies the position of an independent, maintained, provenance-first public observatory of Indian water** — and that several capable actors publish pieces of one.

### 3.9 The cross-cutting failure modes

Extracting the pattern, existing products fail in eight recurring ways, each mapping to a constitutional principle this studio already holds:

1. **Organized by institution, not question** (violates Principle 1) — every government portal without exception.
2. **Default view answers nothing** (Principle 2) — WRIS and the GIS-style portals especially.
3. **Provenance requires archaeology** (Principle 3) — figures are findable but their lineage is not; the most famous statistics in the discourse trace to nothing.
4. **Estimates dressed as measurements** (Principle 4) — groundwater assessments, extraction figures, functionality claims; nowhere is the measured/estimated/modeled distinction visible.
5. **Silos where the system is** (Principles 1, 8) — no product joins rainfall to recharge to extraction to taps for a single place; the seams are unserved.
6. **Self-reporting without verification surface** — coverage data produced by the entities evaluated on it, presented without independent corroboration or even the admission that corroboration is absent.
7. **Amnesia** (Principle 9) — overwritten dashboards, methodology breaks, unversioned revisions; the trend, the most valuable shape of information, is systematically destroyed.
8. **Abandonment** (Principle 9) — CWMI dead, academic monitors decaying, state dashboards rotting: the landscape is a museum of unstewarded launches.

The studio's canon reads, in places, like it was written after a tour of this exact landscape. That is the strongest internal argument that this problem belongs to this studio.

---

## 4. Stakeholder Analysis

The test for each stakeholder is the same: *what decision are they unable to make today because the information is fragmented, unverifiable, or illegible?* Groups are listed in rough order of the constitution's audience priority (curious citizen first among readers, truth before all), but the Charter — not this document — will fix the audience order.

**The rural household / the citizen with a new tap.** Decision blocked: *whether to trust the tap* — to stop maintaining the old well, to stop paying the tanker, to drink without boiling. The JJM dashboard tells them their village is certified; it cannot tell them whether their source will survive April, whether the water met quality norms in the last test, or how their scheme's reliability compares to the district's. Blocked decision-behind-the-decision: *whom to hold accountable, with what evidence, at the gram panchayat or ward meeting.*

**Women, specifically.** Where supply fails, the time cost lands on women and girls (fetching, queuing, rationing) *(estimated, Time Use Survey 2019)*. Decision blocked: none that data alone unblocks — but every accountability process that could shift the burden currently runs on anecdote against a dashboard that says the problem is solved. The information asymmetry is itself gendered.

**The farmer.** Sixty-plus percent of irrigation runs on groundwater *(estimated)*; a failed borewell is often a ruinous private loss. Decisions blocked: *what to sow given the water outlook* (requires joining monsoon forecast + reservoir position + local water-table trend — three agencies, three formats); *whether to invest in a deeper borewell* (requires local aquifer trajectory, which exists only as a block-level category revised biennially). The farmer is the largest water decision-maker in India and has effectively zero usable water information.

**The journalist.** Decisions blocked: *whether a government claim can be verified* ("piped water reached every household in X" — against what independent signal?); *whether this summer's crisis is drought or mismanagement* (requires rainfall vs storage vs extraction attribution); *making any of it local* (national datasets resist district-level narrative without days of cleaning). Water stories in India are therefore either press-release journalism or heroic one-off investigations; the routine, evidence-based middle is missing. CPCB's three-year lag alone kills most quality stories.

**The researcher.** Decisions blocked: none conceptually — but an enormous tax is paid re-scraping, re-cleaning, re-harmonizing the same sources, redoing boundary crosswalks that hundreds have built privately before them, and reconstructing time series from personal archives because official history is overwritten. The absence of versioned, harmonized, provenance-carrying public data is a measurable drag on the entire research field — and it silently biases research toward the few questions the clean datasets already answer.

**The NGO / implementing practitioner** (watershed organizations, WASH programs, foundations). Decisions blocked: *where to work* (targeting needs comparable cross-district condition data); *whether it worked* (before/after evidence requires stable baselines and trends — precisely what the amnesia problem destroys); *what to tell communities* (no artifact exists that a field worker can put in front of a village and use to explain that village's water).

**The district official / collector.** Paradoxically data-rich and insight-poor: they receive every scheme's MIS but nothing that joins them. Decisions blocked or degraded: *drought declaration* (a consequential, politically fraught call made on fragmented signals); *scheme convergence* (where should MGNREGA water works, JJM sources, and watershed money coincide?); *source sustainability* (which of my JJM schemes sit on declining aquifers?). The observatory question for this group is not "give them data" — they drown in it — but whether an outside synthesis can be more legible than their own MIS. That is an open research question (§9), not an assumption.

**The state planner and the policymaker.** Decisions blocked: *is the flagship working?* (Atal Bhujal's community groundwater management, JJM's functionality — evaluations are internal, sample-based, or absent); *what is the trade-off?* (paddy procurement vs the water table in Punjab is the textbook case: the causal chain is well-established qualitatively *(estimated)*, but no public instrument shows procurement policy and aquifer trajectory in one frame). Parliamentary questions on water receive static, single-agency answers because that is all the system can produce.

**The student and educator.** No teachable, trustworthy, current account of India's water system exists between school-textbook simplification and specialist literature. This audience is strategically important out of proportion to its urgency: it is where a shared public mental model of water — the thing whose absence §2.2 documents — would actually form.

Two observations cut across the table. First, **every group's blocked decision requires joining at least two silos** — that is the empirical signature of the integration problem. Second, the stakeholders most affected (rural households, farmers) are the hardest to reach directly — anglophone, connected, urban users are the easiest and least needy. Whether the observatory serves the affected directly or serves them through intermediaries (journalists, NGOs, officials) is a genuine strategic question for Frame, flagged in §9, with real consequences for language, form, and success measures.

---

## 5. Key Knowledge Gaps

Not everything missing is missing in the same way. Three tiers, in ascending depth — the distinction matters because each tier demands a different honesty from any future product:

**Tier 1 — Integration gaps: the data exists but has never been joined.**
1. *The place-based water ledger.* Rainfall, recharge, extraction, storage, quality, and infrastructure for one district in one frame. Every component is published; the join (spatial, temporal, semantic) has never been done publicly and maintained.
2. *Scheme-on-source dependency.* Which JJM schemes draw on which aquifers/reservoirs in which condition — the single join that would connect India's largest water investment to India's water reality. The mission's own source-sustainability data is thin *(reported)*, but even the coarse join (scheme density × CGWB category) has never been shown publicly.
3. *Policy-on-water joins.* Procurement and cropping vs extraction; power subsidy regimes vs water-table trends; urban expansion vs water-body loss. Well-studied in the literature, invisible in public data products.
4. *Quality × access = exposure.* Contamination maps exist; population and source data exist; a defensible public estimate of who is drinking what does not.

**Tier 2 — Measurement gaps: the data does not exist at trustworthy quality.**
5. *Actual water use.* Extraction is unmetered; irrigation use is inferred; the largest term in the national water budget is an estimate with unquantified error. Any product must say so on every derived figure, forever, or it lies.
6. *Functionality of supply.* Whether taps run, how often, at what quality — measured only by periodic sample surveys with contested methodology. The distance between coverage and service is itself unmeasured at scale.
7. *Small water bodies.* Counted once (2023 census, ~2.4 million *(reported)*), monitored never. The storage layer closest to most rural lives is a statistical dark zone.
8. *Urban water balances.* Supply, leakage, tanker volumes, groundwater draw — for most Indian cities not one of these four is publicly known to within 20%. The tanker economy, possibly the largest informal water market on Earth, is entirely undocumented *(estimated)*.

**Tier 3 — Epistemic gaps: nobody knows, and knowing is a research frontier.**
9. *Trend versus artifact.* How much of the reported national groundwater "improvement" is real, how much reassessment effect? Unresolved even among specialists *(contested)*.
10. *Climate attribution at decision scale.* Which local trends are climate signal vs extraction vs land-use — answerable at basin scale in the literature, not at the scale where anyone decides anything.
11. *Does information change water behavior?* The implicit theory of every dashboard — including any future observatory — is that legible information shifts decisions. The evidence for this in water is thin and mixed. The studio should hold this as an open empirical question about its own theory of change, not an article of faith.

The tier structure carries a strategic implication worth stating plainly: **Tier 1 is where an observatory can create genuine new public value with existing data; Tier 2 defines what it must refuse to fake; Tier 3 defines what it must refuse to claim.** A product that treated all three alike — the universal practice of the current landscape — would fail the constitution within a week.

---

## 6. The System, Described (a Systems Map in Text)

What follows is the map of the territory the previous sections have been pointing at — the relationships that constitute water security in India, described as nodes, edges, and loops. Existing products show some nodes; almost none show edges; none show loops.

### 6.1 The physical spine

**Monsoon → partition → storage → use.** Four months of rain partition into evapotranspiration, soil moisture, runoff, and recharge. Runoff becomes river flow and reservoir storage (CWC's domain); recharge becomes groundwater (CGWB's); soil moisture becomes the rainfed kharif crop (nobody's, publicly). The partition itself — how much rain became water — is modeled, locally variable, and changed by land use; it is the first seam between silos, and it is invisible in every public product. Storage then bridges the eight dry months: reservoirs for canal commands and cities, aquifers for everyone else, tanks for the places policy forgot.

### 6.2 The draw

Agriculture takes 80–90% of freshwater withdrawals by most estimates *(estimated)*; domestic and industrial use take the remainder. The agricultural draw is not a hydrological fact but a policy artifact: crop choice responds to procurement prices, and pumping responds to power pricing. Two well-documented chains illustrate the class:

- **Procurement → paddy → extraction → decline.** Assured MSP procurement makes water-intensive paddy rational in Punjab and Haryana precisely where the aquifer cannot sustain it; these states duly anchor the over-exploited category *(reported, DGWRA 2025: over-exploitation concentrated in the northwest)*. The causal arrow runs from a grain-policy decision to a groundwater outcome — across four ministries and zero shared dashboards.
- **Free/flat power → pumping economics → depth race.** Un-metered or subsidized agricultural electricity removes the marginal cost of extraction, converting a common-pool resource into a race. Energy data (published by power agencies) is thus one of the better proxies for water extraction (unpublished as such) — a seam with real analytical potential and real political sensitivity.

### 6.3 The quality loop

Use returns water dirtier than it took it. Untreated sewage and industrial effluent produce the 296 polluted stretches; irrigation return flows carry nitrate; over-extraction mobilizes geogenic arsenic and fluoride and pulls salinity inland in coastal aquifers. Quality then loops back into *effective* availability: a contaminated source subtracts from supply exactly like a dry one, but appears in no scarcity statistic. This is why §2.1 insists water security is not a scarcity metric — the quality loop is the part of the system the scarcity framing structurally cannot see.

### 6.4 The governance overlay

Water is a state subject; rivers are inter-state; the centre pays for missions; districts implement; panchayats and user groups operate. Surface and groundwater are governed separately though hydrologically continuous. Inter-state disputes (Cauvery, Krishna, Ravi–Beas, Mahadayi) make flow data politically sensitive, which degrades its publication, which degrades public understanding of the very conflicts — a governance loop that acts directly on the information landscape this document describes. Drought declaration — the act that unlocks relief — is a state decision made on contestable data, with fiscal incentives pulling in both directions.

### 6.5 The feedback loops that define the system's future

Five loops, all vicious or fragile, none visible in any public product:

1. **The depth race.** Falling table → deeper borewells (private, debt-financed) → more energy demand (subsidized) → more extraction → falling table. Runs fastest exactly where §3.3's categories say "over-exploited"; ruins households one dry borewell at a time.
2. **The tanker spiral.** Public supply fails → households buy private water → willingness to pay for public repair falls, and an interest group against it forms → public supply fails further. Urban India's default trajectory absent intervention; entirely undocumented (§5, gap 8).
3. **Infrastructure outrunning its resource.** JJM builds taps at historic speed on sources whose sustainability is assessed separately, later, or not at all. If source decline outpaces scheme construction, coverage statistics rise while actual water security falls — the two dashboards that would reveal this (§5, gap 2) are not joined. This is arguably the single most consequential unjoined seam in Indian public data.
4. **The trust decay loop.** Certified village runs dry → residents learn official data lies → future data-based claims (including honest ones) are discounted → accountability mechanisms that need shared facts stop working. The information system's failure is itself a driver of water insecurity.
5. **The whiplash loop.** Urban expansion fills tanks and floodplains → less recharge and less flood buffering → the same city floods in August and trucks water in April → crisis response consumes the budget that maintenance needed. Bengaluru — reported loss of ~79% of its water bodies over four decades *(estimated, contested)*, flooding and scarcity in alternating seasons — is the type specimen.

### 6.6 What the map implies for the problem statement

The relationships above are where understanding lives — and every one of them crosses at least one institutional boundary. That is not a coincidence; it is the mechanism. **The silos are not merely inconvenient; they are located precisely on top of the causal structure of the problem.** A product that added an eleventh silo — even a beautiful one — would not touch the problem. Whatever gets built must live on the seams. (What it should look like is Design's question, in its proper phase; this document stops at the finding.)

---

## 7. Strategic Opportunities

Framed, per this session's constraint, as *problems worth solving* — not features, not interfaces. Each names the problem, why it matters, why it is unowned, and what standard of evidence its solution would demand. Selection and priority among them belong to Commission and Frame, not to this document.

**A. The reconciliation problem.** Make India's water data commensurable: one harmonized geography, one time convention, one vocabulary, explicit crosswalks between assessment units, districts, basins, and grids — with the reconciliation methods published. Everything else below depends on this; it is the unglamorous foundation the entire landscape has skipped, and it maps directly onto the studio's Ground/Reconcile phases. The evidence standard: a domain expert reading the crosswalk methodology finds rigor, not embarrassment.

**B. The provenance problem.** Every public water figure traceable to its origin in one action, with vintage and method visible — applied not only to whatever the studio publishes, but as a corrective lens on the discourse's existing numbers (§2.2's untraceable statistics). The CWMI episode shows synthesis without checkability dies of politics; checkability is the survival trait.

**C. The memory problem.** Preserve what the official landscape overwrites: versioned archives of dashboard states, assessment rounds, methodology vintages, boundary sets — so that trends become reconstructible and claims about change become checkable. Uniquely suited to an independent actor (government cannot version its own embarrassments); enormously valuable to every stakeholder in §4; and a duty the studio's Principle 9 already imposes on its own work.

**D. The honesty problem.** Publish the uncertainty structure of Indian water data as content: what is measured, what is estimated by which method, what is modeled, what is self-reported by an interested party — the §5 tier structure, maintained as a public good. No existing product distinguishes these anywhere. This is the studio's Principle 4 turned outward, and it is the direct antidote to both confidence theater and the laundering risk (§8).

**E. The service-versus-infrastructure problem.** Hold coverage claims and service reality in one honest frame: connections reported alongside functionality evidence, certification alongside source condition, with the verification status of each explicit. The politically hottest opportunity (§8) and the one where citizen trust is actually decided.

**F. The seams problem.** Make the §6 relationships visible with defensible data: rain-to-recharge, scheme-on-source, procurement-on-aquifer, quality-on-access. This is where genuinely new public understanding lies — the loops and dependencies no single agency can show because no single agency owns both ends. Each seam needs its own feasibility verdict in Ground/Reconcile; some will fail honest scrutiny and must be dropped visibly rather than fudged.

**G. The translation problem.** Close the distance between the questions people actually ask — *Is my district running out of water? Is the tap water safe? Was this drought worse than the last one? Did the scheme work?* — and the data journeys that answer them. The constitution's Principle 1 as a research program: enumerate the real questions, test which are answerable at what confidence, and let that inventory drive everything downstream. (Which single question anchors the product is the Charter's decision.)

**H. The synthesis vacancy.** Since the CWMI's death, no institution — public or private — maintains a cross-sector account of India's water condition. The chair is empty. Filling it independently, with B and D as armor, is the largest opportunity and the largest exposure on this list; the CWMI's fate documents both.

A closing note on shape: A through E are *infrastructure of trust* — slow, cumulative, defensible; F through H are *products of insight* — visible, valuable, exposed. The tension between starting safe and starting significant is a genuine strategic choice for Phase 0, and this document deliberately does not resolve it.

---

## 8. Risks and Unknowns

Stated bluntly, because a problem-space document that only sells the opportunity is marketing.

**1. The laundering risk (highest).** The gravest failure available to this project is not obscurity but *success at re-presenting unverifiable numbers*. A polished observatory showing JJM self-reported coverage, or CGWB modeled categories, without visible verification status would lend the studio's credibility to figures that have not earned it — confidence theater with better typography, violating Principles 3 and 4 in a single act. Mitigation exists (opportunity D as a load-bearing wall, verification status as a first-class property of every figure), but the risk attends every chart forever, and it is the reason "just visualize the government data better" — the obvious product, the one everyone will suggest — must be refused in the form usually meant.

**2. Data access and licensing fragility.** Government portals carry unclear or absent licenses; APIs appear and vanish; PDFs change structure without notice; some flow data is deliberately restricted (inter-state disputes). The observatory's pipelines would sit on foundations it does not control, and a hostile or merely indifferent upstream can break them silently. Phase 2 must treat every source's *access risk* — not just its reliability — as registrable information, and Phase 8's burden (dozens of sources on dozens of cadences) must be costed honestly before Commission says yes. The landscape is littered with products that died of exactly this (§3.8).

**3. Political sensitivity and the do-no-harm surface.** Water data adjudicates blame: between states (disputes), between parties (mission performance, election-adjacent claims), between center and state, between farmers and cities. Specific harms are foreseeable: district or village "worst" framings stigmatizing places and depressing land values; scarcity data weaponized in real-estate marketing or water-market speculation; functionality findings read as partisan artillery near elections; small-area data intersecting with caste geography to individual-level harm. Principle 10 and the GIS role's harm-flag duty exist for exactly this; the harm review cannot be a launch-time formality. Note also the asymmetric risk that an *accurate* finding of improvement gets read as government PR, and an *accurate* finding of failure as opposition PR — independence must be performed continuously, not asserted once.

**4. The circuit-breaker scenarios.** Real possibilities Phase 2/3 may discover: extraction estimates too weak to support any district-level ledger; functionality data too thin to responsibly contrast with coverage; assessment-round changes making groundwater trends honestly unpublishable; the reconciliation problem (A) technically feasible but at a maintenance cost the studio cannot sustain. Any of these honorably triggers Stop-and-Rethink rather than a workaround. The finding "this cannot currently be known trustworthily" is itself publishable — arguably the most publishable thing in the entire space — but only if the studio decides in advance that a null result is an acceptable product.

**5. Reach and equity.** The stakeholders with the most at stake (§4) are the least reachable by an English-language web product. Serving intermediaries (journalists, NGOs, educators, officials) is a defensible theory of reach, but it is a *theory*, and it quietly changes who the "curious citizen" of the constitution's audience order is. If the observatory describes hundreds of millions of people who can never read it, in a language they do not use, the do-no-harm and who-do-we-serve questions get harder, not easier. This is a Charter-level question flagged here so Frame cannot skip it.

**6. Duplication and the actually-empty-chair test.** This document concludes the independent-observatory position is unoccupied (§3.8) — on a preliminary scan. Arghyam/India Water Portal, WELL Labs, CEEW, IWMI, and international actors all adjoin the space; one funded announcement could change the landscape between this document and a Charter. Ground must include a rigorous landscape re-scan, and Commission should name the conditions under which "someone else is doing it well" becomes a reason to decline or to collaborate rather than compete.

**7. The theory-of-change unknown.** §5's gap 11, elevated: the assumption that better public information improves water outcomes is the project's founding bet, and the honest evidence is mixed. OWID's success suggests understanding compounds; the graveyard of dashboards suggests information without institutional uptake evaporates. The studio's own standard — "we measure whether people understood, not whether they stayed" — is right, but *understanding by whom, changing what* deserves explicit hypotheses at Frame so that success and failure are distinguishable later.

**Known unknowns requiring Phase 2 resolution:** actual licensing terms of each flagship source; existence and quality of JJM functionality microdata; feasibility and error structure of assessment-unit-to-district crosswalks; DWLR (telemetred water-level) data public availability at station granularity; the true maintenance cadence burden, source by source.

---

## 9. Research Questions That Remain Open

Grouped by the phase that will consume them. These are genuinely open: this document has arguments about several, answers to none.

**For Commission (Phase 0):**
1. Does the studio commit to stewarding a product whose upstream sources it does not control and which may break monthly? What is the honest annual cost of that promise?
2. Is the mandate closer to *observatory of India's water* or *observatory of what India knows about its water* (the meta-layer of §7 B/C/D)? These imply different products, different risks, and different first audiences.
3. What would make the answer "no" or "not yet"? (Candidate conditions surfaced here: licensing turns out prohibitive; functionality data proves inaccessible; a capable actor already occupies the position.)

**For Frame (Phase 1):**
4. Which real person's one-sentence question anchors the product? Candidates surfaced by this research, deliberately not chosen among: *"Is my district running out of water?"* (the farmer/citizen), *"Is the water reaching people actually safe and reliable?"* (the citizen/journalist), *"Is India's water getting better or worse, and how would we know?"* (the synthesis vacancy). Each implies a different audience order and a different first dataset.
5. Who is the newcomer of Principle 2 here — the anglophone curious citizen, the district journalist, the field practitioner? And is the affected non-reader (§8.5) served through intermediaries by explicit design, or is multilingual reach in scope from the Charter?
6. What does success mean at year one and year five — and what observable difference distinguishes "understood" from "visited"?

**For Ground and Reconcile (Phases 2–3):**
7. Under what license, at what cadence, with what breakage history is each flagship source actually available? (The Source Register question.)
8. Can groundwater assessment rounds be honestly compared across the GEC-2015 transition and unit redrawing — and if not, what is the earliest honest baseline year?
9. Can a defensible district-level extraction estimate be constructed from published proxies (energy, cropping, norms) with quantified uncertainty — or does Tier 2 stay Tier 2?
10. Does JJM functionality data exist at a granularity and quality that supports public contrast with coverage claims — and what is the studio's standard for publishing a contrast built on contested surveys?
11. Which of §6's seams survive contact with real data quality? (Each seam needs its own feasibility verdict, and the failures should be recorded as findings, not buried.)
12. What is the minimal honest geography — the coarsest unit at which claims remain true and the finest at which they remain harmless (Principle 10)?

**For the studio itself:**
13. Does legible water information change any identifiable decision in this domain (§8.7)? What is the cheapest early evidence either way?
14. What is the policy when the observatory's honest figures contradict a government dashboard's — publish the contradiction, publish both with provenance, or something else? (This will happen in the first month; deciding after it happens is deciding under fire.)

---

## 10. Sources Consulted

Vintage and verification status as of 4 July 2026. Web-verified items were checked during this session; domain-knowledge items are the researcher's field knowledge and flagged for Phase 2 confirmation before any figure derived from them is published.

| Source | Used for | Vintage | Status |
|---|---|---|---|
| JJM dashboard / IMIS (ejalshakti.gov.in) and 2026 press coverage | Coverage figures (~15.8 crore households, ~80%+), extension to Dec 2028, certification-vs-functionality gap | mid-2026 | Web-verified; self-reported data |
| CGWB Dynamic Ground Water Resource Assessment 2024 & 2025 (PIB, Vision IAS summaries) | Category percentages (73.1% safe, 10.8% over-exploited), regional concentration | Dec 2025 release | Web-verified; modeled assessment |
| SANDRP commentary on groundwater assessments | Trend-comparability critique | Mar 2026 | Web-verified; critique, contested terrain |
| CPCB Polluted River Stretches report 2025; NWMP network figures | 296 stretches / 271 rivers; ~4,736 stations; 2022–23 data lag; decline from 351 (2018) | 2025 report | Web-verified |
| NITI Aayog CWMI editions and discontinuation reporting | Synthesis vacancy; editions withheld for internal use | 2018–2023 | Web-verified |
| India-WRIS / NWIC launch materials; India Water Portal data-gap commentary | WRIS scope and criticisms | 2019–2025 | Web-verified |
| 2026 reservoir and urban-crisis reporting (CWC bulletin coverage; Delhi NRW ~58%; Bengaluru water-body loss ~79%) | Reliability and urban dimensions | Apr–May 2026 | Web-verified; secondary reporting, estimates contested |
| UN-Water water-security definition | §2.1 framing | 2013 | Domain knowledge |
| GEC-2015 methodology; GEC-1997 predecessor; CGWA regulatory linkage | Estimate-as-fact analysis | standing | Domain knowledge; confirm in Phase 2 |
| Mihir Shah committee report | Governance-fragmentation evidence | 2016 | Domain knowledge |
| First Census of Water Bodies (~2.4 million) | Small-water-body gap | 2023 | Domain knowledge; confirm in Phase 2 |
| IMD gridded rainfall products, normals update (1971–2020) | Rainfall data regime | standing | Domain knowledge; confirm in Phase 2 |
| FactChecker/IndiaSpend and international press tracing of CWMI statistics | Untraceable-statistics finding | 2019 | Domain knowledge; confirm citations in Phase 2 before public use |
| Time Use Survey 2019; NSS 76th round | Gendered burden, access stratification | 2019 | Domain knowledge; confirm in Phase 2 |

---

## 11. Notes for the Studio (Recorded as Recommendations, Not Rule Changes)

Per the canon's instruction to identify gaps rather than invent rules:

1. **This artifact type is unnamed in the canon.** The workflow's Phase 0 takes "a proposal" as input but names no pre-Mandate research artifact; the roles handbook's artifact table starts at the Mandate. This document has been written to the standards of a canonical artifact (status header, provenance, dated claims) and placed in `docs/`, but the canon may wish to name the problem-space study as a recognized pre-Commission artifact so future observatories produce comparable ones. Recommendation only; Director's call.
2. **Inheritance into the Domain Brief.** If Commission proceeds, §§2, 5, 6 of this document are the natural seed of the Domain Researcher's Domain Brief, and §3 the seed of the Librarian's landscape scan. They should be inherited and superseded there, not duplicated — this document should freeze as the record of what was believed at the start.
3. **Decision Records should begin at the Mandate.** Several §9 questions (notably 2, 5, and 14) are one-way doors; the first entries in `decisions/` should be expected as early as Phase 0, and question 14 — the contradiction policy — deserves deciding before the first contradiction, not after.

---

*End of document. Nothing herein is frozen. The next artifact, if the Director opens Phase 0, is the Mandate.*
