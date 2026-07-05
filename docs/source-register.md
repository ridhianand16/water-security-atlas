# Water Security Atlas — Source Register

**Artifact:** `docs/source-register.md`
**Position in the lifecycle:** Phase 2 (Ground). The Source Register is the primary artifact of Ground (`workflow.md`, Phase 2): *"a living record of every source: what it is, who publishes it, its license and terms of use, its vintage and update cadence, its known limitations, and an honest reliability assessment."* It derives from the frozen Charter (`docs/charter.md`) and the Mandate (`docs/mandate.md`), and it feeds the Methodology (Phase 3, Reconcile) and Steward (Phase 8). Precedence, when documents disagree: **studio canon → Mandate → Charter → this Register.**
**Drafted by:** Ground session (Data Librarian, with spatial entries flagged for GIS Specialist review), working through the Data seat, for the Product Director.
**Date:** 4 July 2026
**Canon:** Written against `studio/philosophy.md`, `studio/workflow.md`, `studio/roles.md` as present in this repository on this date.
**Status of the artifact:** **Living.** Sources are added, re-assessed, and moved through lifecycle states over the observatory's life. This is not a frozen document; it is a maintained register.

> **Status:** Draft, awaiting Product Director review. This is the first complete pass of the Register. It **admits no source as a declared "source of truth"** — that is a one-way door reserved for the Director (`roles.md`, N6; decision table: *Declared source of truth per dataset → Product Director*). It **freezes nothing** and **makes no one-way-door decision.**
> **What changed:** First complete draft. Twenty-seven sources identified and recorded; classification system, provenance policy, inclusion/exclusion criteria, lifecycle states, add/supersede rules, and known gaps established. · **2026-07-04b (M1, Data Librarian):** Availability-slice license-confirmation pass (§13b) completed for WSA-S-04/05/10; a canon-reconciliation flag on the frozen four-class uncertainty taxonomy raised to the Director.
> **Open questions:** Collected in §11 (Known gaps) and §12 (Decisions the Director owns). Notably: the declared source of truth for each dataset; license confirmation on several primary portals; the canonical analytical geography (deferred to Reconcile per Charter §10).
> **Decisions needed:** (1) Director acceptance of this Register as the Ground artifact of record. (2) The source-of-truth Decision Records drafted in §12 (DR-draft-A…E) — the Availability-slice source-of-truth DR is ready to draft on the Director's word (M1). (3) Direction on the circuit-breaker candidates surfaced in §11 (extraction §11B, functionality §11C). (4) The canon-reconciliation flag (§13b): the frozen taxonomy is four classes (measured/estimated/modeled/projected), and "self-reported" needs a verification-status home the canonical `data-model.md` does not yet define.

**A boundary this document holds to itself.** Per the objective of this session and Operating Principle 2, this Register is an **inventory of provenance, stewardship, and discoverability** — the authoritative record of every external source the observatory may rely upon. It is deliberately **not** a Methodology (how raw data becomes an honest figure — Phase 3), **not** an indicator catalogue (which quantities the product publishes — Design/Reconcile), **not** a dashboard or IA specification (Phase 4), and **not** an implementation plan (Phase 5). Where a field is unknown, it is recorded as explicitly unknown. Nothing is inferred, and no publication practice is invented (`roles.md`, N4: *a gap is reported as a gap*).

---

## 1. Purpose and boundaries

### 1.1 What a Source Register is

The Source Register is the foundation on which Principle 3 (*"every figure traces to its source in one action"*) is mechanically kept. Every Observation the observatory will ever publish traces, through its Dataset, to a **Source** recorded here (`information-architecture.md` §2.1 #5, §8.1). If a source is not in this Register, no figure citing it may be shown. *"Data we cannot cite is data we do not use"* is enforced in this document (`roles.md`, Data Librarian).

The Register serves three purposes, in this order:

1. **Provenance** — so that any published figure can be traced home, with its custodian, vintage, and terms visible.
2. **Stewardship** — so that Phase 8 (Steward) knows the update cadence, publication latency, and access risk of every upstream it depends on, and is never surprised by a break (`workflow.md`, Phase 8; `mandate.md` §4).
3. **Discoverability** — so that a stranger picking up this observatory can find, evaluate, and if necessary replace any source from the record alone (the *stewardable* milestone, `workflow.md`).

### 1.2 What this Register is **not**

- It is **not** the Methodology. It records *that* a source exists and what it contains; it does not record *how* its raw data becomes a reconciled, uncertainty-classified figure. That is Reconcile's job (`docs/methodology.md`, not yet written).
- It is **not** an indicator catalogue. It lists the *variables a source makes available*, not the indicators the product will define, derive, or publish. Indicator definition is a Reconcile/Design decision (`information-architecture.md` §2.1 #2, §5).
- It is **not** a dashboard or information-architecture specification. It says nothing about pages, navigation, or default views.
- It is **not** an implementation plan, pipeline design, or schedule.

### 1.3 The five properties every registered source must have

Adopted as the admission test (see §12, Inclusion criteria). A source belongs in this Register only if it is:

- **Identifiable** — it has a canonical name and a stable custodian; we can say precisely which thing we mean.
- **Attributable** — it has a named publisher we can credit and cite (Principle 3).
- **Versionable** — its editions, rounds, or vintages can be distinguished over time, so a figure can be pinned to the version that produced it (Principle 9; `information-architecture.md` F5).
- **Replaceable** — if it breaks or is withdrawn, we can describe what a substitute would have to provide, so the observatory is not silently orphaned when an upstream vanishes (`mandate.md` §4; problem-space §8.2).
- **Auditable** — a stranger can reach its documentation and, where the license allows, its data, and check us.

A source that cannot meet all five is not registered; it is held as a **Candidate** (§11) with the failing property named.

### 1.4 The unit of registration: Source vs. Dataset

Following the observatory object model (`information-architecture.md` §2.1): a **Source** is the upstream publisher/product a figure traces home to; a **Dataset** is a coherent set of observations drawn from one Source with one cadence and one license. This Register is organised at the **Source/product** grain — one record per distinct published product — because that is the grain at which custody, license, and access risk are actually managed. Where one custodian publishes several distinct products (e.g., the India Meteorological Department publishes both gridded rainfall and district-wise rainfall monitoring), each product gets its **own record**. Sources are never merged (objective constraint: *"Never merge multiple sources into one record"*).

---

## 2. Conventions of this Register

### 2.1 The record schema

Each source is recorded with the following fields, in this order. *Where available* is honoured literally: a field that could not be verified this session reads **"Not verified this session — flag."** A field that is genuinely not applicable reads **"n/a."** Nothing is filled by inference.

`Register ID` · `Canonical name` · `Publisher / custodian` · `Purpose` · `Geographic coverage` · `Geographic unit` · `Temporal coverage` · `Update cadence` · `Publication latency` · `Data format(s)` · `Access mechanism` · `Official documentation` · `Official download / API` · `License` · `Versioning approach` · `Stable identifiers` · `Variables available` · `Data nature` · `Known methodological changes` · `Known discontinuities` · `Known quality concerns` · `Verification status` · `Lifecycle state` · `Classification` · `Relationship to other registered sources`

### 2.2 Register IDs (stable identifiers for records)

Each record carries a stable ID of the form **`WSA-S-NN`**. The ID is permanent: it is never reused, and a superseded source keeps its ID with a `Deprecated`/`Archived` state rather than being deleted (Principle 9; §14). IDs are the anchor other artifacts (Methodology, Decision Records) cite.

### 2.3 Data-nature descriptors

The objective requires that, for every source where applicable, we distinguish the *nature* of its numbers. This Register uses five descriptors, applied to a source (a source may carry more than one, e.g. a measured reading that is then spatially interpolated):

- **Measured** — a direct instrument reading or laboratory analysis of a physical sample (a gauge, a well dip, an assayed water sample).
- **Reported** — a figure self-declared by an actor, typically the party being evaluated on it (a state's tap-connection count entered into an MIS). Carries the highest laundering risk (Charter §8 D. Principle 4).
- **Estimated** — a value inferred from proxies or extrapolated from a sample to a population, by a stated procedure (a survey weighted to a universe; extraction inferred from cropping and energy proxies).
- **Modeled** — the output of a formal model or normative methodology (the GEC-2015 groundwater balance; a satellite-gravity inversion).
- **Derived** — a value computed from other data by transformation (a grid interpolated from station points; groundwater storage obtained by subtracting modeled soil moisture from a satellite total).

**This descriptor set is provisional and subordinate.** The **frozen uncertainty taxonomy** — *measured / estimated / modeled / projected / self-reported* — is set in Reconcile and owned by the Director (Charter §9; `roles.md`, N1; `information-architecture.md` §2.1 #7). The data-nature tag here is a Ground-phase *characterisation of the source*, offered to inform that taxonomy, not to pre-empt it. Where the two lists differ (this Register adds "reported/derived"; the taxonomy has "projected/self-reported"), the taxonomy governs the moment it is frozen. No figure's published uncertainty class is decided here.

### 2.4 Register verification status

Distinct from the *data nature* of the source and from the *verification status of a figure* (Charter §9). This field records **how confident we are in the Register entry itself** — the custodian, the documentation, and the access path — as of this session:

- **Web-verified (2026-07-04)** — publisher identity and official documentation/portal confirmed by web research this session.
- **Web-verified, partial** — publisher and existence confirmed; one or more fields (commonly license or exact cadence/latency) could not be confirmed and are flagged.
- **Asserted — to confirm** — recorded from domain knowledge or a single secondary reference; primary confirmation is outstanding.

### 2.5 Provenance preference, disagreement, and unknowns

- **Primary over mirror.** Where an official primary publisher and an aggregator both carry the same data, the primary publisher is the registered custodian; the aggregator is recorded separately as an *access mechanism* (see WSA-S-21 India-WRIS, WSA-S-22 data.gov.in) and cross-referenced. Secondary or aggregated sources are admitted only with a stated justification (§12, §13).
- **Disagreement is recorded, not resolved.** Where official sources or editions disagree (e.g., differing reservoir counts across CWC editions; differing polluted-stretch counts and report-year labels across CPCB reports; the coverage-vs-functionality gap in JJM), the disagreement is recorded in the relevant record's *Known discontinuities / quality concerns* and **not** silently reconciled. Reconciliation with stated reasoning is a Methodology act (`workflow.md`, Phase 3), not a Register act.
- **Unknown stays unknown.** Consistent with N4, an unverified fact is marked, never guessed.

### 2.6 Governance note on this Register's authorship

The Register is drafted by the Data Librarian; **spatial sources** (boundaries, geometries, rasters) are formally the GIS Specialist's to source and assess (`roles.md`, GIS Specialist; documentation table). Entries WSA-S-01, WSA-S-02, WSA-S-03, WSA-S-19 and the spatial facets of others are therefore marked **[GIS review]** and are provisional pending that role's session. The **declared source of truth** for each dataset — a one-way door — is **not** set here; §12 drafts the Decision Records the Director must decide (N6).

---

## 3. Reading the Register: domain map

Sources are grouped by the role they play in answering the Charter's question, following the scope list in the session objective and the five dimensions of Charter §9. The grouping is for navigation only; the authoritative attributes are in each record.

| Group | Records | Charter dimension served |
|---|---|---|
| A. Foundational geography & administration | WSA-S-01 … 03 | (spine for all) |
| B. Rainfall & climate | WSA-S-04 … 05 | Availability |
| C. Groundwater | WSA-S-06 … 09 | Availability, Quality |
| D. Surface water | WSA-S-10 … 12 | Availability, Resilience |
| E. Drinking-water service | WSA-S-13 … 15 | Access, Reliability, Quality |
| F. Ambient water quality | WSA-S-16 | Quality |
| G. Irrigation & agriculture | WSA-S-17 … 18 | Availability (the draw), Resilience |
| H. Remote sensing | WSA-S-19 … 20 | Availability, Quality (cross-cutting) |
| I. Integration & access platforms | WSA-S-21 … 22 | (access to many) |
| J. Contextual, socio-economic & governance | WSA-S-23 … 27 | Access equity, Resilience & governance |

---

## GROUP A — Foundational geography & administration

*The spine every other source is read against. Which geography is the **canonical analytical spine** (district vs. groundwater assessment unit) is a Ground/Reconcile one-way door deferred by the Charter (§10) and by the IA (OWD-4); it is **not** decided here. These records simply register the geographies that exist.*

### WSA-S-01 · Census of India — administrative geography & demographics **[GIS review]**

- **Canonical name:** Census of India (decadal population census and its administrative directory).
- **Publisher / custodian:** Office of the Registrar General & Census Commissioner, India (ORGI / RGI), Ministry of Home Affairs.
- **Purpose:** Authoritative decadal enumeration of population and households, and the census administrative hierarchy (State → District → Sub-district/Tehsil → Town/Village) used to denominate per-capita and exposure figures and to anchor the administrative place hierarchy.
- **Geographic coverage:** All of India.
- **Geographic unit:** State/UT, District, Sub-district (Tehsil/Taluka/Block), Town, Village (census codes); Enumeration Block at finest.
- **Temporal coverage:** Decadal censuses through 2011; earlier rounds to 1872. The 2021 Census was postponed and, as of this session, not released — **flag** (see discontinuities).
- **Update cadence:** Decadal (nominal).
- **Publication latency:** 1–2 years historically between enumeration and full tabulation.
- **Data format(s):** PDF tables; CSV/XLS directories; census digital boundary products (separately).
- **Access mechanism:** Web portal; downloads.
- **Official documentation:** censusindia.gov.in (Census of India).
- **Official download / API:** censusindia.gov.in data products; some series mirrored on data.gov.in.
- **License:** Not verified this session — flag. Census products historically released for public use with attribution; confirm terms before republication.
- **Versioning approach:** By census year (e.g., 2001, 2011); administrative units are re-coded between rounds.
- **Stable identifiers:** Census location codes (state/district/subdistrict/village codes); note these differ from LGD codes (WSA-S-02).
- **Variables available:** Population, households, sex ratio, literacy, SC/ST composition, household amenities including principal source of drinking water and its location (Houselisting/HH schedules).
- **Data nature:** Measured (complete enumeration); derived (tabulations).
- **Known methodological changes:** Question sets and amenity definitions evolve between censuses; district/sub-district boundaries change.
- **Known discontinuities:** The 2011 → 2021 gap; the delayed 2021 Census means the denominator ages each year — a growing stewardship concern for any per-capita figure. **Record, do not resolve.**
- **Known quality concerns:** Boundary vintage mismatch when 2011 units are used under later data (the silent-lie risk, `roles.md` GIS Specialist); self-reported amenity questions.
- **Verification status:** Web-verified, partial (license outstanding).
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Foundational · Measured · Knowledge Tier 1.
- **Relationship to other registered sources:** Denominator for JJM, quality-exposure, and per-capita reads; crosswalk target/alternative to LGD (WSA-S-02) and Survey of India boundaries (WSA-S-03).

### WSA-S-02 · Local Government Directory (LGD) **[GIS review]**

- **Canonical name:** Local Government Directory (LGD).
- **Publisher / custodian:** Ministry of Panchayati Raj, in coordination with ORGI (MHA), states/UTs.
- **Purpose:** Standard, maintained directory of administrative and local-government units with unique codes at every level — the reconciliation key for joining non-spatial datasets that use different code systems.
- **Geographic coverage:** All of India.
- **Geographic unit:** State/UT, District, Sub-district/Block, Village, Gram Panchayat, urban local bodies and wards.
- **Temporal coverage:** Live directory; reflects current administrative reality with change history.
- **Update cadence:** Continuous (as states notify changes).
- **Publication latency:** Near-real-time to the notification.
- **Data format(s):** Web tables; CSV; API.
- **Access mechanism:** Web portal; API; mirror on data.gov.in.
- **Official documentation:** lgdirectory.gov.in.
- **Official download / API:** lgdirectory.gov.in; data.gov.in catalog "Local Government Directory (LGD)."
- **License:** GODL-India via the data.gov.in mirror (WSA-S-22); portal terms otherwise — confirm.
- **Versioning approach:** LGD code changes are tracked; mapping reports maintained (e.g., LGD↔Census mapping).
- **Stable identifiers:** LGD codes (distinct from Census codes; a known crosswalk problem).
- **Variables available:** Unit names, hierarchy, unique codes, mappings between local-government bodies and land-region entities.
- **Data nature:** Reported/administrative (authoritative register).
- **Known methodological changes:** Ongoing effort (with ORGI) to reconcile LGD and Census directories into a "Uniform Jurisdictional Directory."
- **Known discontinuities:** Frequent creation/splitting of districts and blocks; codes change; historical joins require vintage-aware crosswalks.
- **Known quality concerns:** Coexistence of LGD and Census code systems is a recurring join hazard.
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Foundational · Reported · Tier 1.
- **Relationship to other registered sources:** Candidate reconciliation key across JJM, MI Census, agriculture, and CGWB units; complements Census codes (WSA-S-01) and Survey of India geometries (WSA-S-03).

### WSA-S-03 · Survey of India — administrative boundaries (geometry) **[GIS review]**

- **Canonical name:** Survey of India administrative boundary geometries.
- **Publisher / custodian:** Survey of India (SoI), Department of Science & Technology — the authoritative national mapping agency for boundaries.
- **Purpose:** Authoritative digital boundary geometry for administrative units (the shapes, not the attributes) — required for any map, spatial join, or area weighting.
- **Geographic coverage:** All of India.
- **Geographic unit:** National to village/ward polygons.
- **Temporal coverage:** Current; boundary vintages evolve.
- **Update cadence:** As administrative changes are notified.
- **Publication latency:** Not verified this session — flag.
- **Data format(s):** Vector GIS (shapefile/GeoJSON via portals); map services.
- **Access mechanism:** Survey of India online portal; some products via NIC/Bhuvan.
- **Official documentation:** onlinemaps.surveyofindia.gov.in.
- **Official download / API:** onlinemaps.surveyofindia.gov.in (access/registration terms vary).
- **License:** Not verified this session — flag; SoI open-data terms have evolved under the National Geospatial Policy 2022. Confirm before redistribution.
- **Versioning approach:** By boundary vintage; harmonisation across vintages is a GIS Specialist task (`roles.md`).
- **Stable identifiers:** SoI feature identifiers; must be crosswalked to LGD/Census codes.
- **Variables available:** Boundary polygons and hierarchy.
- **Data nature:** Measured/surveyed (authoritative geometry).
- **Known methodological changes:** National Geospatial Policy 2022 liberalised access; the exact current terms need confirmation.
- **Known discontinuities:** Boundary changes between vintages; disputed/notional boundaries (international and some internal) carry special handling.
- **Known quality concerns:** Boundary vintage vs. data vintage mismatch (ecological/temporal misassignment); politically sensitive boundaries.
- **Verification status:** Web-verified, partial.
- **Lifecycle state:** Candidate → Registered pending GIS Specialist assessment.
- **Classification:** Primary-official · Foundational (spatial) · Measured · Tier 1.
- **Relationship to other registered sources:** Geometry spine for all mapped sources; pairs with LGD/Census attributes; alternative village geometries via Bhuvan (WSA-S-19).

---

## GROUP B — Rainfall & climate

### WSA-S-04 · IMD High-Resolution Gridded Rainfall

- **Canonical name:** IMD High Spatial Resolution (0.25° × 0.25°) Long Period Daily Gridded Rainfall Dataset (and the companion 1.0° × 1.0° product).
- **Publisher / custodian:** India Meteorological Department (IMD), Climate Monitoring & Prediction Group, IMD Pune, Ministry of Earth Sciences.
- **Purpose:** The measured-rainfall foundation for the Availability dimension — the input term against which recharge, reservoir inflow, and drought are read.
- **Geographic coverage:** Indian landmass.
- **Geographic unit:** 0.25° grid cell (~25 km) and 1.0° grid cell; derived from station network.
- **Temporal coverage:** Daily, 1901–2024 (124 years) for the current release.
- **Update cadence:** Annual extension of the long-period series; real-time/near-real-time rainfall reported separately (see WSA-S-05).
- **Publication latency:** The consolidated gridded year is released after season close — order of months; confirm exact latency — flag.
- **Data format(s):** NetCDF; binary/GRD.
- **Access mechanism:** IMD Pune download pages (registration/request); Climate Data Services Portal; daily grid also mirrored on data.gov.in.
- **Official documentation:** imdpune.gov.in/cmpg/Griddata (data pages); cdsp.imdpune.gov.in.
- **Official download / API:** imdpune.gov.in/cmpg/Griddata (Rainfall_25_NetCDF, Rainfall_25_Bin, Rainfall_1_NetCDF); data.gov.in daily rainfall grid resources.
- **License:** Primary IMD Pune access is registration/request-gated with citation requirement (cite Pai et al., 2014); the data.gov.in mirror is GODL-India. Primary-portal reuse terms — confirm — flag. **(2026-07-04b, M1 pass — §13b):** primary CMPG gridded portal re-verified as citation-gated (Pai et al., 2014) with a no-guarantee disclaimer and **no explicit open-reuse grant**; IMD "GRID MODEL" daily-rainfall resources confirmed present on data.gov.in (the GODL acquisition path). Per-resource GODL label not machine-confirmable this session (portal returned HTTP 403 to automated fetch) — **confirm on the portal before first publication** (blocks publication, not registration or source-of-truth; §6.4).
- **Versioning approach:** By product resolution and release year; methodology reference fixed to Pai et al. (2014).
- **Stable identifiers:** Grid cell lat/long; product name + version.
- **Variables available:** Daily gridded rainfall (mm). (Gridded temperature is a separate IMD product, not registered here.)
- **Data nature:** Measured (rain-gauge network) → derived (spatial interpolation to grid).
- **Known methodological changes:** Climatological "normals" reference period updated to 1971–2020, which shifts "departure from normal" framings; interpolation method and station density evolve.
- **Known discontinuities:** Station network density varies over space and time; early-century coverage sparser.
- **Known quality concerns:** Gridding smooths local extremes; "% departure from normal" is an input, not a water-security state, and is widely misread (problem-space §3.4) — a *framing* concern for Design, recorded here as a source limitation.
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Hydrological input · Measured/Derived · Tier 1.
- **Relationship to other registered sources:** Rain→recharge seam with CGWB (WSA-S-06/07); rain→inflow with CWC (WSA-S-10); available via India-WRIS (WSA-S-21).

### WSA-S-05 · IMD Rainfall Monitoring (district / sub-division, departure-from-normal)

- **Canonical name:** IMD operational rainfall monitoring — district-wise and meteorological-subdivision rainfall and departure from normal.
- **Publisher / custodian:** India Meteorological Department (Hydromet / Climate Services), Ministry of Earth Sciences.
- **Purpose:** Current-season rainfall status at district and subdivision level — the operational pulse used for drought watch.
- **Geographic coverage:** India.
- **Geographic unit:** IMD meteorological subdivision (36) and meteorological district (differs from administrative district — a known join hazard).
- **Temporal coverage:** Current season, with cumulative departures; daily/weekly.
- **Update cadence:** Daily/weekly during and across seasons.
- **Publication latency:** Near-real-time.
- **Data format(s):** Web tables/maps; PDF; some CSV.
- **Access mechanism:** IMD web portals (mausam.imd.gov.in; hydro/rainfall pages).
- **Official documentation:** mausam.imd.gov.in (rainfall information).
- **Official download / API:** Rainfall information pages; data.gov.in daily district rainfall resources.
- **License:** data.gov.in mirror GODL-India; portal terms otherwise — confirm — flag. **(2026-07-04b, M1 pass — §13b):** district/subdivision rainfall confirmed present in the data.gov.in Rainfall catalogue (NDSAP/GODL framework); per-resource GODL label not machine-confirmable this session (portal HTTP 403) — confirm before first publication.
- **Versioning approach:** By date; normals reference period (1971–2020).
- **Stable identifiers:** Subdivision/met-district names/codes.
- **Variables available:** Actual rainfall, normal rainfall, departure %, category (deficient/normal/excess).
- **Data nature:** Measured → derived (departure computed against normals).
- **Known methodological changes:** Normals updated to 1971–2020.
- **Known discontinuities:** Meteorological districts ≠ administrative districts; category thresholds are conventions.
- **Known quality concerns:** Seasonal totals hide temporal distribution (missed sowing windows); "normal" is a moving baseline (problem-space §3.4).
- **Verification status:** Web-verified, partial.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Hydrological input · Measured/Derived · Tier 1.
- **Relationship to other registered sources:** Operational companion to WSA-S-04; feeds drought-declaration context (Resilience & governance).

---

## GROUP C — Groundwater

### WSA-S-06 · CGWB Dynamic Ground Water Resource Assessment (via IN-GRES)

- **Canonical name:** Dynamic Ground Water Resource Assessment of India (DGWRA); disseminated through IN-GRES (INdia-Groundwater Resource Estimation System).
- **Publisher / custodian:** Central Ground Water Board (CGWB), Department of Water Resources, RD & GR, Ministry of Jal Shakti, jointly with States/UTs; IN-GRES platform developed with IIT Hyderabad.
- **Purpose:** The only nationwide accounting of annual groundwater recharge vs. extraction and the resulting categorisation of assessment units (Safe / Semi-critical / Critical / Over-exploited) — the backbone of the Availability read for groundwater and the trigger for regulatory restriction.
- **Geographic coverage:** All of India (participating states/UTs).
- **Geographic unit:** Groundwater "assessment unit" (block / mandal / taluka / firka), ~6,700–7,000 units, redrawn between rounds.
- **Temporal coverage:** Assessment rounds historically periodic (e.g., 2004, 2009, 2011, 2013, 2017, 2020, 2022); recent editions labelled 2022, 2023, 2024, 2025 appear to have moved to a near-annual cadence — confirm the exact cadence history — flag.
- **Update cadence:** Recently annual (to confirm); historically biennial/periodic.
- **Publication latency:** The report labelled by a year describes the preceding assessment year (e.g., the "2024" report was released Jan 2025 and describes 2023–24); label-vs-vintage is a known trap — record the as-of year explicitly.
- **Data format(s):** Interactive GIS portal; PDF national/state reports; downloadable tables via IN-GRES.
- **Access mechanism:** IN-GRES web application; PDF reports; PIB releases.
- **Official documentation:** cgwb.gov.in (Ground Water Resource Assessment); ingres.iith.ac.in.
- **Official download / API:** ingres.iith.ac.in (assessment results and dissemination).
- **License:** Not verified this session — flag (portal terms; report PDFs carry no explicit license observed).
- **Versioning approach:** By assessment round/year; methodology version (GEC).
- **Stable identifiers:** Assessment-unit identifiers per round (change between rounds — a versioning hazard).
- **Variables available:** Annual extractable groundwater resource, annual recharge, annual extraction, stage of extraction (%), category classification, allocation for domestic/industrial/irrigation.
- **Data nature:** **Modeled / estimated.** Recharge is coefficient-based; extraction is inferred from norms, cropping, and well counts, **not metered** (problem-space §2.2e, §3.3). Published categories carry regulatory force but are model outputs, not measurements.
- **Known methodological changes:** GEC-1997 → GEC-2015 methodology transition; refinements and unit redrawing between rounds — these break clean trend comparison (problem-space §3.3, §5 gap 9).
- **Known discontinuities:** Assessment-unit changes and method revisions mean the national "improvement" trend cannot be cleanly separated from reassessment effects. **Recorded as a disagreement/uncertainty, not resolved** — independent critique (e.g., SANDRP) contests trend comparability; this is Tier-3 territory for the trend question (problem-space §5, §8.4).
- **Known quality concerns:** Block-level categories hide within-block variation that determines whose well actually fails (ecological fallacy); the estimate-as-verdict problem; political-economy pressure on classification thresholds (contested).
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Hydrological state (modeled) · Modeled/Estimated · Knowledge Tier 2 (for actual extraction) / Tier 1 (for the published categories as published).
- **Relationship to other registered sources:** Consumes recharge context from IMD (WSA-S-04); draw context from MI Census (WSA-S-17) and agriculture (WSA-S-18); complements measured levels (WSA-S-07) and quality (WSA-S-08); disseminated alongside India-WRIS (WSA-S-21). **The scheme-on-source seam** with JJM (WSA-S-13) depends on this record.

### WSA-S-07 · CGWB Groundwater Level Monitoring & Ground Water Year Book

- **Canonical name:** CGWB groundwater level monitoring (observation wells / piezometers / Digital Water Level Recorders) and the Ground Water Year Book.
- **Publisher / custodian:** Central Ground Water Board (CGWB), Ministry of Jal Shakti.
- **Purpose:** Measured water-table depth/behaviour over time — the empirical signal beneath the modeled DGWRA, and the closest thing to a directly measured groundwater trend.
- **Geographic coverage:** India (network of monitoring stations).
- **Geographic unit:** Point stations (wells), aggregated to units/states.
- **Temporal coverage:** Long records; historically 4 seasonal readings/year (pre-/post-monsoon among them); DWLR telemetry increasing frequency.
- **Update cadence:** Seasonal (manual) to high-frequency (telemetred DWLR); Year Book annual.
- **Publication latency:** Year Book annual; telemetred data more current via portals — confirm station-level public granularity — flag (problem-space §8, known unknown).
- **Data format(s):** PDF Year Books; portal time series; CSV via India-WRIS/data.gov.in.
- **Access mechanism:** CGWB portals; India-WRIS (WSA-S-21); data.gov.in.
- **Official documentation:** cgwb.gov.in (Ground Water Year Book / publications warehouse cgwb.gov.in/cgwbpnm).
- **Official download / API:** India-WRIS groundwater module; data.gov.in groundwater-level catalogs.
- **License:** data.gov.in mirror GODL-India; India-WRIS "unclassified CGWB data free to download"; confirm primary terms — flag.
- **Versioning approach:** By year/season; station metadata versioned.
- **Stable identifiers:** Well/station IDs.
- **Variables available:** Water level (m bgl), well type, aquifer, seasonal fluctuation, long-term trend.
- **Data nature:** **Measured** (well observations); derived (trend/interpolation).
- **Known methodological changes:** Transition from manual seasonal readings to DWLR telemetry changes frequency and comparability.
- **Known discontinuities:** Station additions/retirements; uneven spatial representativeness.
- **Known quality concerns:** Representativeness of monitoring wells; interpolation error; the public availability/granularity of DWLR station data is an open question (problem-space §8).
- **Verification status:** Web-verified, partial.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Hydrological state (measured) · Measured · Tier 1.
- **Relationship to other registered sources:** The measured counterpart to modeled DGWRA (WSA-S-06); feeds Atal Bhujal monitoring (WSA-S-25); available via India-WRIS (WSA-S-21).

### WSA-S-08 · CGWB Annual Ground Water Quality Report

- **Canonical name:** Annual Ground Water Quality Report (CGWB).
- **Publisher / custodian:** Central Ground Water Board (CGWB), Ministry of Jal Shakti.
- **Purpose:** National status of groundwater *quality* — geogenic and anthropogenic contaminants (arsenic, fluoride, nitrate, uranium, salinity/EC) — i.e., whether the water people actually drink is safe. **Distinct from groundwater quantity** (a key finding of the problem-space: quality and quantity are reported separately though a contaminated aquifer is not water-secure).
- **Geographic coverage:** India (monitoring-location network).
- **Geographic unit:** Point monitoring locations; aggregated to districts/states.
- **Temporal coverage:** Annual reports; sampling campaigns (e.g., the 2025 report is based on samples collected May 2023 — note the as-of vs. published lag).
- **Update cadence:** Annual (recent).
- **Publication latency:** ~1.5–2 years between sampling and report (e.g., May-2023 samples → late-2024/2025 report).
- **Data format(s):** PDF report; tables; some spatial layers.
- **Access mechanism:** CGWB portals; publications warehouse.
- **Official documentation:** cgwb.gov.in/en/ground-water-quality; cgwb.gov.in/cgwbpnm.
- **Official download / API:** CGWB report PDFs; contaminant layers via India-WRIS where available.
- **License:** Not verified this session — flag.
- **Versioning approach:** By report year and sampling campaign.
- **Stable identifiers:** Monitoring-location IDs.
- **Variables available:** Concentrations and exceedance shares for nitrate, fluoride, arsenic, uranium, iron, salinity/EC, and others, against BIS drinking-water limits.
- **Data nature:** **Measured** (laboratory analysis of grab samples) → estimated (share of locations exceeding limits).
- **Known methodological changes:** Sampling frame and parameter panel evolve; number of monitoring locations changes year to year.
- **Known discontinuities:** Sampling-campaign timing varies; contaminant panels differ across years.
- **Known quality concerns:** Point samples vs. exposure of populations; seasonal variation; a "safe-quantity" block with a contaminated aquifer is mis-classified as secure if quality and quantity are read apart (problem-space §3.3, §6.3).
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Quality (measured) · Measured · Tier 1.
- **Relationship to other registered sources:** The Quality dimension for groundwater; pairs with CPCB ambient quality (WSA-S-16, which covers surface water); **quality × access = exposure seam** with JJM (WSA-S-13) and Census population (WSA-S-01).

### WSA-S-09 · CGWB NAQUIM (National Aquifer Mapping) **[GIS review]**

- **Canonical name:** National Aquifer Mapping and Management Programme (NAQUIM).
- **Publisher / custodian:** Central Ground Water Board (CGWB), Ministry of Jal Shakti.
- **Purpose:** Aquifer geometry, characterisation, and management plans — the hydrogeological substrate needed to interpret levels, recharge, and source sustainability (which aquifer a scheme or well actually sits on).
- **Geographic coverage:** Mappable area of India (programme rolled out over years).
- **Geographic unit:** Aquifer/sub-aquifer polygons; management units.
- **Temporal coverage:** Progressive coverage since ~2012; ongoing.
- **Update cadence:** Programmatic (as mapping completes/refreshes).
- **Publication latency:** Not verified this session — flag.
- **Data format(s):** Reports (PDF); GIS layers; management plans.
- **Access mechanism:** CGWB portals; some layers via India-WRIS.
- **Official documentation:** cgwb.gov.in (NAQUIM) — confirm exact landing — flag.
- **Official download / API:** Not verified this session — flag (data availability granularity uncertain).
- **License:** Not verified this session — flag.
- **Versioning approach:** By mapping phase/area.
- **Stable identifiers:** Aquifer unit IDs.
- **Variables available:** Aquifer type, extent, depth, yield, quality signatures, recommended management interventions.
- **Data nature:** Measured/modeled (interpreted from lithologs, geophysics, and hydrogeology).
- **Known methodological changes:** Mapping scales and methods evolve across phases.
- **Known discontinuities:** Uneven national coverage/vintage.
- **Known quality concerns:** Interpretation-heavy; public data granularity uncertain.
- **Verification status:** Asserted — to confirm.
- **Lifecycle state:** Candidate (pending availability/quality assessment).
- **Classification:** Primary-official · Hydrogeological substrate · Measured/Modeled · Tier 1–2.
- **Relationship to other registered sources:** Interpretive substrate for WSA-S-06/07; enables the **scheme-on-source** seam with JJM (WSA-S-13).

---

## GROUP D — Surface water

### WSA-S-10 · CWC Reservoir Storage Bulletin (and RSMS)

- **Canonical name:** Central Water Commission Reservoir Level & Storage Bulletin; Reservoir Storage Monitoring System (RSMS).
- **Publisher / custodian:** Central Water Commission (CWC), Department of Water Resources, RD & GR, Ministry of Jal Shakti.
- **Purpose:** The country's only regular public pulse on major surface-water storage — weekly live storage vs. capacity for the monitored reservoirs.
- **Geographic coverage:** India (a set of monitored major reservoirs; **the count has grown across editions** — reported figures include 150, 155, 161, and 166 in different sources/years).
- **Geographic unit:** Individual reservoir (point/project); aggregated to basin and region.
- **Temporal coverage:** Weekly bulletins, sustained for decades.
- **Update cadence:** Weekly (typically Thursday).
- **Publication latency:** Days.
- **Data format(s):** PDF bulletin; RSMS portal; some CSV via data.gov.in.
- **Access mechanism:** CWC website; RSMS portal; India-WRIS reservoir module.
- **Official documentation:** cwc.gov.in/en/reservoir-level-storage-bulletin.
- **Official download / API:** rsms.cwc.gov.in (bulletins); data.gov.in daily/weekly reservoir resources.
- **License:** data.gov.in mirror GODL-India; bulletin PDFs carry no explicit license observed — confirm — flag. **(2026-07-04b, M1 pass — §13b):** the data.gov.in "Daily data of reservoir level of CWC" resource confirmed present (GODL acquisition path) — acquire via the GODL resource and cite CWC as origin. Per-resource GODL label not machine-confirmable this session (portal HTTP 403) — confirm before first publication.
- **Versioning approach:** By bulletin date; reservoir set changes over time (versioning hazard).
- **Stable identifiers:** Reservoir names/IDs; basin.
- **Variables available:** Live storage (BCM), % of live capacity, last-year and normal comparisons, inflow/outflow context in some products.
- **Data nature:** **Measured** (gauge readings, reported by project authorities) → derived (% of capacity, normals).
- **Known methodological changes:** The monitored-reservoir set expands over time, changing the aggregate; "normal storage" baselines defined by CWC.
- **Known discontinuities:** The changing reservoir count means national aggregates are not strictly comparable across long spans — **record, do not resolve.**
- **Known quality concerns:** Monitored reservoirs are a fraction of total storage (minor tanks invisible — see WSA-S-12); "% of live capacity" without demand context is easily misread; some flow data restricted for inter-state-dispute reasons.
- **Verification status:** Web-verified. **(2026-07-05, B02):** the daily "reservoir level of CWC" GODL resources are machine-confirmed present and acquirable — the B02 pipeline ingested 3 Maharashtra reservoirs (Jayakwadi/Nath Sagar, Ujjani/Bhima, Isapur) for water year 2010 from the 12 monthly resources; fields `_reservoir_name_, basin, subbasin, _agency_name, _date, year, month, full_reservoir_level, live_capacity_frl, storage, _level`. Live storage classes **measured** (gauge reading at the point; no reallocation, M7 dormant). Per-resource GODL label still not machine-confirmable (portal 403) — publication remains blocked (INV-8).
- **Lifecycle state:** Registered · **ingested (B02)** — Dataset `reservoir-storage`, first Dataset Version `v1-c67135dcdeaf`.
- **Classification:** Primary-official · Hydrological state (measured) · Measured · Tier 1.
- **Relationship to other registered sources:** Inflow context from IMD (WSA-S-04); storage complement to groundwater (WSA-S-06/07) and small water bodies (WSA-S-12); available via India-WRIS (WSA-S-21). Ingested through the same pipeline as IMD rainfall (WSA-S-04) — see [`migration-b01-to-b02.md`](migration-b01-to-b02.md).

### WSA-S-11 · CWC River Flow / Hydrological Observation

- **Canonical name:** CWC hydrological observation — river water level and discharge (Hydrological Observation stations).
- **Publisher / custodian:** Central Water Commission (CWC), Ministry of Jal Shakti.
- **Purpose:** River stage and discharge — the surface-flow term of the water balance and the basis for flood/drought and allocation context.
- **Geographic coverage:** Major river basins of India.
- **Geographic unit:** Gauging station (point); basin/sub-basin.
- **Temporal coverage:** Long records; daily/sub-daily at telemetred stations.
- **Update cadence:** Continuous/near-real-time at telemetred stations; historical series archived.
- **Publication latency:** Near-real-time for levels; **discharge for some stretches is treated as classified/sensitive due to inter-state disputes** (problem-space §3.5, §6.4).
- **Data format(s):** Portal time series; CSV; some restricted.
- **Access mechanism:** India-WRIS (primary public surface); CWC.
- **Official documentation:** cwc.gov.in/en/water-resources-information-system-wris; nwic.gov.in.
- **Official download / API:** indiawris.gov.in (river levels & discharge module; "unclassified" data downloadable).
- **License:** Unclassified data free via India-WRIS; classified stretches withheld — confirm reuse terms — flag.
- **Versioning approach:** By station and date.
- **Stable identifiers:** Station IDs.
- **Variables available:** Water level, discharge (where unclassified), sediment at some stations.
- **Data nature:** **Measured** (gauged) → derived (rating-curve discharge).
- **Known methodological changes:** Rating-curve revisions; telemetry rollout.
- **Known discontinuities:** Classified reaches create holes; station changes.
- **Known quality concerns:** Deliberate withholding on disputed reaches degrades completeness and public understanding of the very conflicts at issue (a governance loop, problem-space §6.4).
- **Verification status:** Web-verified, partial.
- **Lifecycle state:** Registered (with explicit access-risk).
- **Classification:** Primary-official · Hydrological state (measured, partly restricted) · Measured · Tier 1 (Tier 2 where classified).
- **Relationship to other registered sources:** Surface-flow term alongside reservoirs (WSA-S-10); accessed via India-WRIS (WSA-S-21).

### WSA-S-12 · First Census of Water Bodies

- **Canonical name:** All-India Report of First Census of Water Bodies.
- **Publisher / custodian:** Department of Water Resources, RD & GR, Ministry of Jal Shakti.
- **Purpose:** The first national enumeration of ponds, tanks, lakes, and reservoirs — the storage layer closest to most rural lives, otherwise invisible in CWC's major-reservoir bulletin.
- **Geographic coverage:** All of India.
- **Geographic unit:** Individual water body; aggregated to village/district/state.
- **Temporal coverage:** Reference year 2018–19; report released 25 April 2023.
- **Update cadence:** **One-time (first census).** A recurring cadence is not established; a second census would be a new source vintage — **record as a discontinuity risk.**
- **Publication latency:** ~4 years (2018–19 reference → April 2023 release).
- **Data format(s):** PDF (Volume 1 all-India; Volume 2 state-wise); tabulations.
- **Access mechanism:** DoWR website; integrated into "Jal Dharohar" sub-portal on India-WRIS (beta since Nov 2023).
- **Official documentation:** jalshakti-dowr.gov.in (All India Report of First Census of Water Bodies).
- **Official download / API:** jalshakti-dowr.gov.in report volumes; Jal Dharohar / India-WRIS (WSA-S-21).
- **License:** Not verified this session — flag.
- **Versioning approach:** By census edition (only one exists).
- **Stable identifiers:** Water-body enumeration IDs (per census).
- **Variables available:** Count, type (pond/tank/lake/reservoir), rural/urban, ownership, use, encroachment status, storage where recorded.
- **Data nature:** **Reported/enumerated** (census enumeration).
- **Known methodological changes:** First of its kind — no prior round to compare; definitions set by this census.
- **Known discontinuities:** Stock count only; **no condition or quality monitoring** — a snapshot, not a series (problem-space §3.5, §5 gap 7).
- **Known quality concerns:** Enumeration completeness; no repeat measurement; encroachment/condition self-reported.
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Hydrological stock (enumerated) · Reported · Tier 1 (stock) / Tier 2 (condition over time).
- **Relationship to other registered sources:** Fills the small-storage gap left by CWC (WSA-S-10); integrated in Jal Dharohar with MI Census (WSA-S-17) and Atal Bhujal (WSA-S-25) via India-WRIS (WSA-S-21).

---

## GROUP E — Drinking-water service

### WSA-S-13 · Jal Jeevan Mission IMIS (tap-connection coverage)

- **Canonical name:** Jal Jeevan Mission — Integrated Management Information System (JJM-IMIS), Har Ghar Jal dashboard.
- **Publisher / custodian:** Department of Drinking Water & Sanitation (DDWS), Ministry of Jal Shakti; hosted by NIC; data entered by states/UTs.
- **Purpose:** Near-real-time register of rural household tap-water connections, scheme progress, fund utilisation, and village certification — the largest public infrastructure register of its kind, and the primary Access-dimension source.
- **Geographic coverage:** Rural India.
- **Geographic unit:** State → District → Block → Gram Panchayat → Village → Habitation → Household.
- **Temporal coverage:** 2019–present (mission era); dashboard shows current state.
- **Update cadence:** Continuous (state data entry).
- **Publication latency:** Near-real-time to data entry.
- **Data format(s):** Web dashboard; report tables; some CSV.
- **Access mechanism:** ejalshakti.gov.in/jjmreport; jaljeevanmission.gov.in.
- **Official documentation:** jaljeevanmission.gov.in; ejalshakti.gov.in/imisreports.
- **Official download / API:** ejalshakti.gov.in/jjmreport (JJMIndia.aspx and sub-reports).
- **License:** Not verified this session — flag (no explicit license observed on dashboard).
- **Versioning approach:** **Weak — the dashboard shows the current state; prior states are not publicly archived** (problem-space §2.2g). This is a stewardship red flag: preserving snapshots is a **memory duty** the observatory must take on itself (Charter §5 memory; Principle 9).
- **Stable identifiers:** LGD-linked location codes; scheme IDs.
- **Variables available:** Households with tap connection (count and %), schemes, functional-village certification, school/anganwadi coverage, fund allocation/expenditure.
- **Data nature:** **Reported (self-certified by the states being evaluated on it).** Highest laundering exposure of any source in this Register (Charter §8; Decision Principle 4). Certification is largely infrastructure-existence, not service delivery.
- **Known methodological changes:** Mission extended (to Dec 2028) with a stated shift of emphasis from coverage to functionality; IMIS expected to add service-delivery indicators (JJM 2.0).
- **Known discontinuities:** No public archive of prior dashboard states; definitions of "functional tap connection" evolve.
- **Known quality concerns:** Coverage ≠ service; self-reported without independent verification surface; source-sustainability (does the scheme's aquifer survive summer?) not shown. **The coverage-vs-functionality gap is recorded, not resolved** (see WSA-S-14).
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered (with explicit verification-status and memory caveats).
- **Classification:** Primary-official · Service (self-reported) · Reported · Tier 1 (coverage as reported) / Tier 2 (actual service).
- **Relationship to other registered sources:** Held honestly against functionality (WSA-S-14) and against source condition via CGWB (WSA-S-06/07/09) — the **scheme-on-source seam**, the single most consequential unjoined seam (problem-space §6.5); denominated by Census (WSA-S-01); water-quality testing via WQMIS (WSA-S-15).

### WSA-S-14 · JJM Functionality Assessment Survey

- **Canonical name:** Jal Jeevan Mission Functionality Assessment (third-party sample survey).
- **Publisher / custodian:** Department of Drinking Water & Sanitation (DDWS), Ministry of Jal Shakti (commissioned assessments).
- **Purpose:** Independent-of-the-MIS sample measurement of whether tap connections actually *function* — deliver adequate, regular, quality water — the honest counterweight to IMIS coverage.
- **Geographic coverage:** Sampled across India.
- **Geographic unit:** Sampled households/villages, weighted to state/national estimates.
- **Temporal coverage:** Periodic assessments (e.g., a 2021–22 functionality assessment).
- **Update cadence:** Periodic (not a fixed public cadence) — confirm — flag.
- **Publication latency:** Not verified this session — flag.
- **Data format(s):** Report (PDF); summary tables. **Microdata availability uncertain** (problem-space §8, known unknown; §9 Q10).
- **Access mechanism:** DDWS/JJM releases; PIB.
- **Official documentation:** jaljeevanmission.gov.in — confirm exact landing for each round — flag.
- **Official download / API:** Not verified this session — flag (unit-level data may not be public).
- **License:** Not verified this session — flag.
- **Versioning approach:** By assessment round/year.
- **Stable identifiers:** Round/year label.
- **Variables available:** Share of connections functional; adequacy (quantity), regularity (schedule), and quality of supply among functional connections.
- **Data nature:** **Measured** (field survey of sampled households) → **estimated** (weighted to population). Methodology and independence are contested.
- **Known methodological changes:** Assessment design/agency varies between rounds.
- **Known discontinuities:** Not an annual series; comparability across rounds limited.
- **Known quality concerns:** Sampling and independence limitations; **publishing a coverage-vs-functionality contrast built on contested surveys needs an explicit standard** (Charter §2 elevated core question; problem-space §9 Q10). Whether the data supports a responsible public contrast is a **circuit-breaker candidate** (§11).
- **Verification status:** Asserted — to confirm (report existence confirmed via secondary references; primary landing and microdata outstanding).
- **Lifecycle state:** Candidate (admission conditional on data-quality assessment for the elevated core question).
- **Classification:** Primary-official · Service (survey) · Measured/Estimated · Tier 2.
- **Relationship to other registered sources:** The verification counterweight to IMIS (WSA-S-13); the elevated core question (Charter §2) depends on this pairing.

### WSA-S-15 · JJM Water Quality Management Information System (WQMIS)

- **Canonical name:** Water Quality Management Information System (WQMIS) under JJM / DDWS.
- **Publisher / custodian:** Department of Drinking Water & Sanitation (DDWS), Ministry of Jal Shakti; states run testing labs.
- **Purpose:** Record of drinking-water-source quality testing (lab and field-test-kit results) at village/source level under the mission — the service-side quality signal.
- **Geographic coverage:** Rural India (participating states).
- **Geographic unit:** Source/village; lab.
- **Temporal coverage:** Mission era; ongoing testing counts.
- **Update cadence:** Continuous (state entry).
- **Publication latency:** Near-real-time counts; result granularity varies.
- **Data format(s):** Web dashboard; counts; some result detail.
- **Access mechanism:** ejalshakti.gov.in (WQMIS).
- **Official documentation:** ejalshakti.gov.in (WQMIS module) — confirm — flag.
- **Official download / API:** WQMIS dashboard — confirm data export — flag.
- **License:** Not verified this session — flag.
- **Versioning approach:** By date; test parameters per BIS.
- **Stable identifiers:** Lab/source IDs; LGD linkage.
- **Variables available:** Samples tested, sources tested, parameters tested, contamination flags.
- **Data nature:** **Measured** (lab/field tests) → **reported** (counts self-entered by states).
- **Known methodological changes:** Field-test-kit vs. lab coverage; parameter panels.
- **Known discontinuities:** Testing counts emphasised over result transparency; result-level public data uncertain.
- **Known quality concerns:** "Tested" ≠ "safe"; self-reported testing volumes; overlaps but does not reconcile with CGWB quality (WSA-S-08) and CPCB (WSA-S-16).
- **Verification status:** Asserted — to confirm.
- **Lifecycle state:** Candidate.
- **Classification:** Primary-official · Service quality (measured/reported) · Measured/Reported · Tier 2.
- **Relationship to other registered sources:** Complements CGWB groundwater quality (WSA-S-08) on the service side; pairs with IMIS (WSA-S-13) and functionality (WSA-S-14).

---

## GROUP F — Ambient water quality

### WSA-S-16 · CPCB National Water Quality Monitoring Programme & Polluted River Stretches

- **Canonical name:** CPCB National Water Quality Monitoring Programme (NWMP); Report on Polluted River Stretches (PRS) for Restoration of Water Quality.
- **Publisher / custodian:** Central Pollution Control Board (CPCB), Ministry of Environment, Forest & Climate Change, with State Pollution Control Boards / Pollution Control Committees.
- **Purpose:** National ambient (surface, and some groundwater) water-quality monitoring and the periodic identification of polluted river stretches — the legally consequential quality record (feeds the National Green Tribunal).
- **Geographic coverage:** India (rivers, lakes, wells, etc.).
- **Geographic unit:** Monitoring station (point); river stretch; state/UT.
- **Temporal coverage:** Long-running network; PRS reports issued 2009, 2015, 2018, 2022, and a 2025 report.
- **Update cadence:** Continuous monitoring; PRS reports periodic (roughly every 3–4 years).
- **Publication latency:** **Large — a report describes water 2–3 years prior** (e.g., the 2025 PRS report is based on 2022–23 monitoring data). This lag is itself a registered limitation (problem-space §3.6).
- **Data format(s):** PDF reports; station data tables; some CSV on portal.
- **Access mechanism:** cpcb.nic.in (NWMP pages and data pages).
- **Official documentation:** cpcb.nic.in/nwmp.
- **Official download / API:** cpcb.nic.in/nwmp-data (water-quality data); PRS report PDFs.
- **License:** Not verified this session — flag (portal terms; no explicit open license observed).
- **Versioning approach:** By report edition and monitoring year.
- **Stable identifiers:** Station codes; stretch identifiers.
- **Variables available:** BOD, DO, COD, coliform, pH, and other physico-chemical parameters; polluted-stretch listing with priority class.
- **Data nature:** **Measured** (grab samples, laboratory analysis) → derived (BOD-based stretch classification).
- **Known methodological changes:** Network expansion (station and river counts differ across sources: e.g., ~719 rivers / ~2,100+ river locations / ~4,700+ total sites reported in different years); classification leans heavily on a single parameter (BOD).
- **Known discontinuities:** **Report counts and labels disagree across editions and secondary sources** — e.g., 351 stretches (2018), 311 on 279 rivers (a 2022 report), 296 on 271 rivers (a 2025 report from 2022–23 data). The exact edition history and the mapping between "report year" and "data year" must be pinned in Reconcile. **Recorded as a disagreement, not resolved.**
- **Known quality concerns:** BOD-centric classification understates chemical/heavy-metal/pathogen risk; thin network against the river system's extent; ambient quality lives in a different institution than drinking-water quality (CGWB WSA-S-08, WQMIS WSA-S-15), so exposure cannot be seen in one place; no link to health outcomes.
- **Verification status:** Web-verified (existence and portal); edition/count reconciliation outstanding.
- **Lifecycle state:** Registered (with explicit edition-reconciliation caveat).
- **Classification:** Primary-official · Quality (measured, ambient) · Measured/Derived · Tier 1 (readings) / Tier 2 (single-parameter classification).
- **Relationship to other registered sources:** Ambient-quality complement to CGWB groundwater quality (WSA-S-08) and WQMIS (WSA-S-15); the **quality→effective-availability** seam (problem-space §6.3).

---

## GROUP G — Irrigation & agriculture

### WSA-S-17 · Minor Irrigation Census

- **Canonical name:** Census of Minor Irrigation Schemes (6th Census, reference year 2017–18; series ongoing).
- **Publisher / custodian:** Minor Irrigation (Statistics) Wing, Department of Water Resources, RD & GR, Ministry of Jal Shakti.
- **Purpose:** National enumeration of groundwater and surface-water minor-irrigation schemes — the closest census of how water is drawn for irrigation (wells, tubewells, tanks, lift), and a key proxy for the agricultural draw.
- **Geographic coverage:** All of India.
- **Geographic unit:** Scheme; village; district; state.
- **Temporal coverage:** Census series (1986–87 1st … 2017–18 6th); reference years quinquennial-ish.
- **Update cadence:** Periodic census (~every 5 years, with lag).
- **Publication latency:** Multi-year (6th census ref 2017–18, report released ~2023).
- **Data format(s):** PDF reports (All-India and state); tabulations; village schedule data on data.gov.in.
- **Access mechanism:** micensus.gov.in; jalshakti-dowr.gov.in; mowr.nic.in dashboard; data.gov.in.
- **Official documentation:** jalshakti-dowr.gov.in (6th Census report); micensus.gov.in.
- **Official download / API:** data.gov.in ("6th Minor Irrigation Census" catalog); micensus.gov.in.
- **License:** data.gov.in mirror GODL-India; confirm report terms — flag.
- **Versioning approach:** By census number/reference year.
- **Stable identifiers:** Scheme IDs; census unit codes.
- **Variables available:** Count and type of GW/SW schemes, irrigation potential created/utilised, ownership, energy source (incl. solar/wind), landholding, lifting devices.
- **Data nature:** **Reported/enumerated** (census, self-reported by scheme owners).
- **Known methodological changes:** Schedule/definitions evolve across census rounds.
- **Known discontinuities:** Long inter-census gaps; comparability across rounds limited by definitional change.
- **Known quality concerns:** Enumeration completeness; "potential utilised" is a self-assessed figure; extraction volume not measured (potential, not use).
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · The draw (enumerated) · Reported · Tier 1 (counts) / Tier 2 (actual use).
- **Relationship to other registered sources:** Draw-side context for CGWB extraction (WSA-S-06); integrated in Jal Dharohar with Census of Water Bodies (WSA-S-12); pairs with agriculture (WSA-S-18) and energy proxy (WSA-S-26).

### WSA-S-18 · Land Use & Irrigation Statistics / Agricultural Statistics at a Glance

- **Canonical name:** Land Use Statistics at a Glance; Agricultural Statistics at a Glance (and Area/Production/Yield series).
- **Publisher / custodian:** Directorate of Economics & Statistics (DES), Department of Agriculture & Farmers Welfare (DA&FW), Ministry of Agriculture & Farmers Welfare (with State Agricultural Statistics Authorities).
- **Purpose:** Annual land-use (nine-fold classification), net/gross irrigated area by source, and crop area/production/yield — the agricultural-water context (what is grown, on how much land, irrigated by what).
- **Geographic coverage:** All of India.
- **Geographic unit:** District and state (crop and land-use tables).
- **Temporal coverage:** Long annual series (agriculture year July–June).
- **Update cadence:** Annual (with lag).
- **Publication latency:** ~1–2 years (state land records consolidation).
- **Data format(s):** PDF "at a Glance" volumes; portal tables; CSV via DES/UPAg portals.
- **Access mechanism:** desagri.gov.in; data.desagri.gov.in; UPAg portal; eands.dacnet.nic.in (legacy).
- **Official documentation:** desagri.gov.in (Land Use / Agriculture Statistics at a Glance).
- **Official download / API:** data.desagri.gov.in (APY reports); upag.gov.in; PDF volumes on desagri.gov.in.
- **License:** Not verified this session — flag (portal terms; some series on data.gov.in under GODL).
- **Versioning approach:** By publication year / agriculture year.
- **Stable identifiers:** State/district codes (align to LGD/Census with care).
- **Variables available:** Nine-fold land use (incl. net area sown, fallow), net/gross irrigated area by source (canal/tank/well/tubewell/other), crop area/production/yield.
- **Data nature:** **Reported** (state revenue/patwari records; SASA returns) → derived (aggregations).
- **Known methodological changes:** Reporting completeness varies by state; "land use" categories stable but sources of irrigation reclassified over time.
- **Known discontinuities:** Some states report late or estimate; district reorganisation.
- **Known quality concerns:** Village land-record quality varies; irrigation-source shares are revenue-record-based, not metered.
- **Verification status:** Web-verified, partial.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Agricultural context · Reported/Derived · Tier 1 (area) / Tier 2 (water use inferred).
- **Relationship to other registered sources:** Cropping context for the **procurement→paddy→extraction** seam (problem-space §6.2); pairs with MI Census (WSA-S-17), CGWB (WSA-S-06), and energy proxy (WSA-S-26).

---

## GROUP H — Remote sensing

### WSA-S-19 · ISRO Bhuvan / NRSC thematic geospatial data **[GIS review]**

- **Canonical name:** Bhuvan — ISRO Geoportal (NRSC thematic services: Land Use/Land Cover, water bodies, wasteland, and related layers).
- **Publisher / custodian:** National Remote Sensing Centre (NRSC), Indian Space Research Organisation (ISRO), Department of Space, with state remote-sensing centres.
- **Purpose:** Satellite-derived land use/land cover, surface-water-body extent, wasteland, and change layers — an independent (of administrative self-reporting) observational layer, useful for cross-checking water-body extent and land-use change.
- **Geographic coverage:** India.
- **Geographic unit:** Raster/vector thematic layers (e.g., LULC at 1:250,000); some finer products (Bhuvan Panchayat/SISDP).
- **Temporal coverage:** Since ~2009; multi-year LULC cycles; some annual layers.
- **Update cadence:** Product-dependent (annual to multi-year).
- **Publication latency:** Product-dependent — flag.
- **Data format(s):** WMS/WFS map services; downloadable rasters/vectors; visualisation.
- **Access mechanism:** bhuvan.nrsc.gov.in (and sub-portals).
- **Official documentation:** bhuvan.nrsc.gov.in wiki (Thematic Data); nrsc.gov.in.
- **Official download / API:** bhuvan.nrsc.gov.in thematic services (registration for some downloads); OGC services.
- **License:** Not verified this session — flag (Bhuvan terms of use; registration-gated downloads).
- **Versioning approach:** By product cycle/scale.
- **Stable identifiers:** Layer/product IDs.
- **Variables available:** LULC classes, surface-water-body extent, wasteland, geomorphology, flood-hazard/annual-flood layers, salinity/waterlogging.
- **Data nature:** **Derived/modeled** (classified from satellite imagery).
- **Known methodological changes:** Sensor, classification scheme, and scale change across cycles.
- **Known discontinuities:** Class-definition changes break time series; scale limits fine use.
- **Known quality concerns:** Classification error; coarse scale for sub-district decisions; cloud/season effects on water-extent products.
- **Verification status:** Web-verified, partial.
- **Lifecycle state:** Candidate → Registered pending GIS Specialist assessment.
- **Classification:** Primary-official · Remote sensing (derived) · Derived/Modeled · Tier 1–2.
- **Relationship to other registered sources:** Independent cross-check on Census of Water Bodies extent (WSA-S-12) and agricultural land use (WSA-S-18); an input to India-WRIS (WSA-S-21).

### WSA-S-20 · GRACE / GRACE-FO terrestrial & groundwater storage anomaly (secondary / non-Indian)

- **Canonical name:** GRACE and GRACE-FO gravimetric terrestrial water storage (TWS) anomaly; groundwater storage anomaly when combined with land-surface models.
- **Publisher / custodian:** NASA Jet Propulsion Laboratory (JPL) with partners (GRACE-FO is NASA–GFZ Germany); mission data via NASA/PO.DAAC. **A non-Indian, secondary source.**
- **Purpose:** Independent, coarse-scale satellite signal of large-region water-mass change — a cross-check on India's regional groundwater-depletion narrative that owes nothing to Indian administrative self-reporting.
- **Geographic coverage:** Global (usable for India at regional scale).
- **Geographic unit:** ~0.5° mascon (~few-hundred-km effective resolution) — **too coarse for district decisions.**
- **Temporal coverage:** GRACE 2002–2017; GRACE-FO 2018–present (with a mission gap 2017–2018).
- **Update cadence:** Monthly solutions, released with lag.
- **Publication latency:** Weeks to months per monthly solution.
- **Data format(s):** NetCDF mascon grids; time series.
- **Access mechanism:** NASA PO.DAAC / JPL portals; catalog.data.gov.
- **Official documentation:** gracefo.jpl.nasa.gov.
- **Official download / API:** JPL mascon products via NASA PO.DAAC.
- **License:** NASA open data (US Government / public domain-style terms) — confirm exact statement — flag.
- **Versioning approach:** By release (e.g., JPL RL06.x) and version.
- **Stable identifiers:** Mission + release + mascon grid.
- **Variables available:** TWS anomaly (equivalent water height); groundwater-storage anomaly only after subtracting modeled soil moisture/snow (e.g., GLDAS).
- **Data nature:** **Modeled/derived** (gravity inversion; groundwater obtained by model subtraction — layered modeling with real error).
- **Known methodological changes:** Processing centre and release changes; the 2017–2018 mission gap requires bridging (adds uncertainty).
- **Known discontinuities:** Mission gap; resolution far coarser than the observatory's district unit.
- **Known quality concerns:** Coarse resolution invites misreading as a fine-scale measurement (problem-space §3.8 on WRI Aqueduct-style misuse); the groundwater component depends on the accuracy of the subtracted land-surface model.
- **Verification status:** Web-verified, partial.
- **Lifecycle state:** Candidate (regional cross-check only; **admitted only with strict scale caveats** if used — see §12/§13).
- **Classification:** Secondary / non-Indian · Remote sensing (modeled) · Modeled/Derived · Tier 2–3 (at decision scale).
- **Relationship to other registered sources:** Independent regional check on CGWB levels/assessment (WSA-S-06/07); **must not** be presented at a resolution it does not support.

---

## GROUP I — Integration & access platforms

*These are **aggregators/access mechanisms**, not original publishers. They are registered so that provenance walks terminate at the correct **primary** custodian while the access path is documented. Where a figure is available both from its primary source and from an aggregator, the primary source is the registered custodian (§2.5).*

### WSA-S-21 · India-WRIS (National Water Informatics Centre)

- **Canonical name:** India Water Resources Information System (India-WRIS).
- **Publisher / custodian:** National Water Informatics Centre (NWIC), Department of Water Resources, RD & GR, Ministry of Jal Shakti. **Aggregator/integrator** — republishes data from CWC, CGWB, IMD, NRSC, and states.
- **Purpose:** Single platform to search, visualise, and download rainfall, river levels/discharge, reservoirs, groundwater levels, water bodies, ET/soil-moisture — the most integrated public water-data access point in India.
- **Geographic coverage:** India.
- **Geographic unit:** Varies by module (station, grid, unit, basin).
- **Temporal coverage:** Varies by upstream source.
- **Update cadence:** Continuous ingest from source agencies (varies).
- **Publication latency:** Inherits upstream latency.
- **Data format(s):** Dashboards; Excel/CSV report export; GIS layers; graphs.
- **Access mechanism:** indiawris.gov.in (free download of unclassified data).
- **Official documentation:** nwic.gov.in; jalshakti-dowr.gov.in (NWIC).
- **Official download / API:** indiawris.gov.in modules; API availability/reliability **uneven** — confirm — flag.
- **License:** "Unclassified data free for download"; explicit license statement — confirm — flag.
- **Versioning approach:** Platform versioned (relaunched 2019 under National Hydrology Project; further updates); upstream vintages inherited.
- **Stable identifiers:** Module/station identifiers.
- **Variables available:** As per contributing sources (rainfall, levels, discharge, reservoir storage, GW levels, water bodies via Jal Dharohar, ET/soil moisture).
- **Data nature:** Inherits (measured/modeled/reported) from each upstream — **use the upstream record's nature, not the aggregator's.**
- **Known methodological changes:** Platform re-versions; module coverage changes.
- **Known discontinuities:** Thin metadata; silent station-coverage and completeness gaps; documented mismatches against local reality (problem-space §3.2, contested); uneven API/download reliability.
- **Known quality concerns:** As a "data warehouse with a viewer," it is an access convenience, not a source of truth — provenance must resolve to the primary agency, never stop at WRIS.
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered (as an access mechanism, not a primary custodian).
- **Classification:** Official aggregator · Access platform · Inherited · Tier per upstream.
- **Relationship to other registered sources:** Access path for WSA-S-04, 06, 07, 10, 11, 12; hosts Jal Dharohar (water bodies). Provenance terminates at the primary source, with WRIS recorded as the route.

### WSA-S-22 · Open Government Data (OGD) Platform — data.gov.in

- **Canonical name:** Open Government Data (OGD) Platform India (data.gov.in).
- **Publisher / custodian:** National Informatics Centre (NIC), under the NDSAP framework; datasets owned by their publishing ministries/agencies. **Aggregator/access mechanism.**
- **Purpose:** Central catalog and machine-readable access (CSV/API) for many government datasets, under a clear open license — the most license-clean access path where a dataset is mirrored here.
- **Geographic coverage:** India (catalog).
- **Geographic unit:** Per dataset.
- **Temporal coverage:** Per dataset.
- **Update cadence:** Per dataset; catalog continuous.
- **Publication latency:** Inherits upstream.
- **Data format(s):** CSV, XLS, JSON; APIs.
- **Access mechanism:** data.gov.in catalog and APIs.
- **Official documentation:** data.gov.in; data.gov.in/terms-of-use.
- **Official download / API:** data.gov.in resource APIs.
- **License:** **Government Open Data License – India (GODL-India)** — worldwide, royalty-free, non-exclusive, attribution required; excludes personal/sensitive data (data.gov.in/Godl; NDSAP, Gazette Feb 2017). This is the clearest license in the Register and a reason to prefer the data.gov.in mirror where one exists.
- **Versioning approach:** Per dataset resource versions.
- **Stable identifiers:** Catalog/resource IDs.
- **Variables available:** Per mirrored dataset.
- **Data nature:** Inherits from the publishing agency.
- **Known methodological changes:** n/a (platform).
- **Known discontinuities:** Mirrors can lag the primary; not every primary dataset is mirrored.
- **Known quality concerns:** Mirror completeness/currency vs. primary; must confirm the mirror matches the primary vintage.
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered (as licensed access mechanism).
- **Classification:** Official aggregator · Access platform (licensed) · Inherited · Tier per upstream.
- **Relationship to other registered sources:** Licensed access path for IMD (WSA-S-04/05), CWC (WSA-S-10), LGD (WSA-S-02), MI Census (WSA-S-17), Atal Bhujal levels (WSA-S-25), and others; the go-to when primary-portal license is unclear.

---

## GROUP J — Contextual, socio-economic & governance

### WSA-S-23 · NSS 76th Round — Drinking Water, Sanitation, Hygiene & Housing Condition

- **Canonical name:** NSS 76th Round, Schedule 1.2 — Drinking Water, Sanitation, Hygiene and Housing Condition (NSS Report No. 584).
- **Publisher / custodian:** National Statistical Office (NSO), Ministry of Statistics & Programme Implementation (MoSPI).
- **Purpose:** Nationally representative household survey on drinking-water source, sufficiency, access, distance, and quality — an independent read on access and reliability against the JJM self-report.
- **Geographic coverage:** India (central sample; state samples).
- **Geographic unit:** Household; estimable to state and NSS region (not district).
- **Temporal coverage:** July–December 2018.
- **Update cadence:** Ad hoc round (this schedule was last run in the 76th round; predecessor 69th round 2012) — not a fixed cadence.
- **Publication latency:** ~1 year (report 2019).
- **Data format(s):** PDF report; unit-level microdata (fixed-width + layout).
- **Access mechanism:** mospi.gov.in; microdata.gov.in (NADA catalog).
- **Official documentation:** mospi.gov.in (NSS 76th round Schedule 1.2).
- **Official download / API:** mospi.gov.in downloads; microdata.gov.in catalog 153.
- **License:** MoSPI microdata terms of use — confirm — flag (typically free for research with registration).
- **Versioning approach:** By NSS round; comparable schedules across rounds with caveats.
- **Stable identifiers:** NSS round/schedule; FSU codes.
- **Variables available:** Principal/supplementary drinking-water source, sufficiency, access, distance, quality perception; sanitation and housing.
- **Data nature:** **Measured** (survey responses) → **estimated** (weighted to population).
- **Known methodological changes:** Sample design and definitions change across rounds; sanitation items had noted limitations (PIB).
- **Known discontinuities:** Not annual; not district-representative.
- **Known quality concerns:** Self-reported perceptions; recall; representativeness below state level.
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Socio-economic survey · Measured/Estimated · Tier 1 (at survey scale) / Tier 2 (below it).
- **Relationship to other registered sources:** Independent counterpoint to JJM coverage/functionality (WSA-S-13/14); access-equity context with Time Use (WSA-S-24) and Census (WSA-S-01).

### WSA-S-24 · Time Use Survey 2019

- **Canonical name:** Time Use Survey (TUS) in India 2019.
- **Publisher / custodian:** National Statistical Office (NSO), MoSPI.
- **Purpose:** Nationally representative time-use data — the evidence base for the gendered burden of water collection where supply fails (a stakeholder finding, problem-space §4).
- **Geographic coverage:** India.
- **Geographic unit:** Individual (age 6+); estimable to state.
- **Temporal coverage:** January–December 2019.
- **Update cadence:** First national TUS (a 2024 round has been conducted — confirm release — flag).
- **Publication latency:** ~1 year (report 2020).
- **Data format(s):** PDF report; unit-level microdata.
- **Access mechanism:** mospi.gov.in; microdata.gov.in.
- **Official documentation:** mospi.gov.in (Time Use in India 2019).
- **Official download / API:** mospi.gov.in; microdata.gov.in.
- **License:** MoSPI microdata terms — confirm — flag.
- **Versioning approach:** By survey round.
- **Stable identifiers:** TUS round; sample codes.
- **Variables available:** Participation and time spent by activity, including collection of water/fuel, disaggregated by sex, age, sector.
- **Data nature:** **Measured** (24-hour recall) → **estimated** (weighted).
- **Known methodological changes:** First round establishes the baseline; a later round changes comparability.
- **Known discontinuities:** Single round (2019) at this vintage.
- **Known quality concerns:** Recall; representativeness below state.
- **Verification status:** Web-verified.
- **Lifecycle state:** Registered.
- **Classification:** Primary-official · Socio-economic survey · Measured/Estimated · Tier 1–2.
- **Relationship to other registered sources:** Equity lens on access failure alongside NSS 76 (WSA-S-23) and JJM (WSA-S-13).

### WSA-S-25 · Atal Bhujal Yojana — monitoring & groundwater-level data

- **Canonical name:** Atal Bhujal Yojana (Atal Jal) monitoring data (incl. community groundwater-level records).
- **Publisher / custodian:** Department of Water Resources, RD & GR, Ministry of Jal Shakti (scheme); implemented in seven states.
- **Purpose:** Community-led groundwater-management scheme data — where it exists, a finer, participatory groundwater-level and water-budgeting signal, and a lens on the Resilience & governance dimension.
- **Geographic coverage:** Seven states / priority areas (not national).
- **Geographic unit:** Gram Panchayat / water-security-plan area; monitoring points.
- **Temporal coverage:** 2019/2020–present; groundwater-level data (pre/post-monsoon) e.g. 2015–2022 released on OGD.
- **Update cadence:** Scheme cycle; seasonal level data.
- **Publication latency:** Not verified this session — flag.
- **Data format(s):** Dashboard; PDF; CSV (via data.gov.in).
- **Access mechanism:** ataljal.mowr.gov.in; data.gov.in ("Ground Water Level Data under Atal Bhujal Yojana").
- **Official documentation:** ataljal.mowr.gov.in.
- **Official download / API:** data.gov.in Atal Bhujal groundwater-level catalog.
- **License:** data.gov.in mirror GODL-India; portal terms otherwise — confirm — flag.
- **Versioning approach:** By scheme phase; seasonal level vintages.
- **Stable identifiers:** GP/monitoring-point IDs.
- **Variables available:** Groundwater levels, water budgets, water-security-plan indicators, community monitoring.
- **Data nature:** **Measured** (levels, some community-collected) → reported (plan indicators).
- **Known methodological changes:** Community-monitoring protocols differ from CGWB's.
- **Known discontinuities:** Partial (7-state) coverage; not comparable to national CGWB frame.
- **Known quality concerns:** Community-collected data quality varies; limited geography.
- **Verification status:** Web-verified, partial.
- **Lifecycle state:** Candidate (limited geography; assess before use).
- **Classification:** Primary-official · Governance/participatory · Measured/Reported · Tier 2.
- **Relationship to other registered sources:** Local complement to CGWB levels (WSA-S-07); governance-dimension signal; integrated in Jal Dharohar (WSA-S-21).

### WSA-S-26 · CEA electricity-consumption data (extraction proxy — candidate)

- **Canonical name:** Central Electricity Authority (CEA) generation/consumption statistics, incl. agricultural power consumption (and state DISCOM/feeder data where available).
- **Publisher / custodian:** Central Electricity Authority (CEA), Ministry of Power (and state power utilities/regulators).
- **Purpose:** Agricultural electricity consumption is one of the better **proxies** for un-metered groundwater extraction (the free/flat-power → pumping → depth-race chain, problem-space §6.2). Registered as a **candidate contextual/proxy source**, not a measurement of water.
- **Geographic coverage:** India; state; sometimes feeder-level.
- **Geographic unit:** State/utility; feeder where available (rarely public at fine grain).
- **Temporal coverage:** Long annual series; some monthly.
- **Update cadence:** Monthly/annual.
- **Publication latency:** Weeks to months.
- **Data format(s):** PDF reports; CSV; portals.
- **Access mechanism:** cea.nic.in; state utility/regulator sites; data.gov.in.
- **Official documentation:** cea.nic.in — confirm exact series for agricultural consumption — flag.
- **Official download / API:** cea.nic.in reports; data.gov.in energy catalogs.
- **License:** data.gov.in mirror GODL-India; confirm — flag.
- **Versioning approach:** By report period.
- **Stable identifiers:** Utility/state codes.
- **Variables available:** Category-wise electricity consumption (agriculture), connected agricultural load, feeder data (limited).
- **Data nature:** **Measured** (metered energy) used as an **estimated/derived proxy** for water extraction (the derivation, and its error, is a Reconcile problem).
- **Known methodological changes:** Category definitions; un-metered agricultural supply is itself estimated by utilities (a proxy on a proxy).
- **Known discontinuities:** Feeder-level granularity rarely public; state-to-state comparability limited.
- **Known quality concerns:** The energy→water conversion is model-dependent and politically sensitive; must never be presented as measured extraction.
- **Verification status:** Asserted — to confirm.
- **Lifecycle state:** Candidate (proxy; admission conditional on the Methodology being able to bound its error — a Reconcile feasibility verdict, problem-space §9 Q9).
- **Classification:** Primary-official (energy) · Proxy for the draw · Measured-as-proxy/Derived · Tier 2.
- **Relationship to other registered sources:** Proxy input to any district-level extraction estimate alongside CGWB (WSA-S-06), MI Census (WSA-S-17), and cropping (WSA-S-18).

### WSA-S-27 · NITI Aayog Composite Water Management Index (CWMI) — deprecated by its publisher

- **Canonical name:** Composite Water Management Index (CWMI), editions 1.0 (2018) and 2.0 (2019).
- **Publisher / custodian:** NITI Aayog (with Ministry of Jal Shakti and Ministry of Rural Development).
- **Purpose:** Registered as a **historical reference and cautionary precedent**, not as a live data source — the only official cross-sector water-management synthesis, whose discontinuation defines the "synthesis vacancy" the observatory sits beside (problem-space §3.7, §7H).
- **Geographic coverage:** India (states/UTs).
- **Geographic unit:** State/UT.
- **Temporal coverage:** Data years 2015–16, 2016–17 (1st edition, June 2018); 2017–18 (2nd edition, Aug 2019). Later editions (2018–19, 2019–20) designated "internal use"; index reportedly considered for discontinuation.
- **Update cadence:** **Discontinued** (two public editions; no further public releases).
- **Publication latency:** ~1–2 years.
- **Data format(s):** PDF reports.
- **Access mechanism:** niti.gov.in.
- **Official documentation:** niti.gov.in (CWMI report pages).
- **Official download / API:** niti.gov.in report PDFs.
- **License:** Not verified this session — flag.
- **Versioning approach:** By edition (1.0, 2.0).
- **Stable identifiers:** Edition/year.
- **Variables available:** 28 indicators across nine themes → composite state scores and ranks.
- **Data nature:** **Derived** (composite index of mixed measured/reported/estimated inputs — a **scored synthesis**).
- **Known methodological changes:** Indicator set and scoring; much of the underlying data is state-self-reported.
- **Known discontinuities:** **Publicly discontinued after 2 editions** — the defining discontinuity in this domain.
- **Known quality concerns:** The composite-index form "obscured more than it revealed and invited gaming" (problem-space §3.7); the observatory is charter-bound **not** to reproduce a single water-security score (Charter §5, Decision Principle 8). Registered as a lesson, not a template.
- **Verification status:** Web-verified.
- **Lifecycle state:** Archived / reference (deprecated by its own publisher).
- **Classification:** Primary-official (defunct) · Synthesis (scored) · Derived · reference-only.
- **Relationship to other registered sources:** Cautionary precedent for any synthesis view (`information-architecture.md` §10 Fork C, OWD-6); not a data input.

---

## AFTER THE REGISTER — governance frameworks

*The frameworks that make the Register above operable, maintainable, and honest over the observatory's life. These are governance, not data.*

## 4. Source classification system

Every registered source is tagged on **five orthogonal axes**. The axes are independent; a source occupies one value on each. This is how the Register is faceted for discovery (`information-architecture.md` §8.2) and how inclusion/exclusion and lifecycle rules below are applied.

**Axis 1 — Provenance tier** (how close to the origin, and how official):
- `Primary-official` — the government body that originates/publishes the data (preferred; Principle 3; provenance policy §5).
- `Official aggregator` — a government platform that republishes others' data (India-WRIS, data.gov.in). Registered as an *access mechanism*; provenance resolves through it to the primary.
- `Secondary / non-Indian` — a credible non-originating or foreign publisher (GRACE). Admitted only with justification (§13).
- `Academic / derived-third-party` — research products (e.g., IIT drought monitors). None registered yet; held as Candidates when they arise.

**Axis 2 — System role** (which part of the water system it describes): `Foundational geography` · `Hydrological input` (rain) · `Hydrological state` (groundwater/surface stock & flow) · `Service` (access/reliability) · `Quality` · `The draw` (irrigation/agriculture/energy) · `Remote sensing` · `Access platform` · `Socio-economic / governance`.

**Axis 3 — Charter dimension served:** `Availability` · `Access` · `Quality` · `Reliability` · `Resilience & governance` (Charter §9). A source may serve more than one; the primary is listed first in its record's Classification line.

**Axis 4 — Data nature** (§2.3): `Measured` · `Reported` · `Estimated` · `Modeled` · `Derived` (provisional; subordinate to the Reconcile taxonomy).

**Axis 5 — Knowledge tier** (`information-architecture.md` §5.2; problem-space §5): `Tier 1` (data exists and can be joined) · `Tier 2` (does not exist at trustworthy quality — must not be faked) · `Tier 3` (nobody knows — must not be claimed). A source may be Tier 1 for one variable and Tier 2 for another (e.g., DGWRA: Tier 1 for its published categories, Tier 2 for actual extraction); both are recorded.

A sixth, non-taxonomic attribute travels with every record: **Access risk** (low/medium/high) — the likelihood the source breaks, is withdrawn, or changes structure without notice (problem-space §8.2). High-access-risk sources (registration-gated primary portals, dashboards with no public archive, classified reaches) are the ones Steward watches most closely.

## 5. Provenance policy

1. **Every published figure resolves to a `Primary-official` (or justified secondary) Source in this Register in one action** (Principle 3; `information-architecture.md` §3.3). An aggregator is never the terminus of a provenance walk; it is a route to the primary.
2. **Prefer the primary publisher over any mirror or aggregator** for the *custodian of record*, even when the mirror is more convenient. Record the aggregator as the access mechanism when it is the practical download path, and prefer the mirror with the clearest license (usually data.gov.in / GODL) for *acquisition*, while still citing the primary as the origin.
3. **Record the as-of (data) vintage distinctly from the published date** for every source (Charter §9 Vintage; `information-architecture.md` §6). Report-year labels that differ from data years (DGWRA, CPCB, Census of Water Bodies) are flagged in-record.
4. **Preserve what upstreams overwrite.** Where a source publishes only its current state and no public archive (JJM-IMIS above all), the observatory assumes the memory duty itself — snapshotting vintages so trends survive (Charter §5; Principle 9; problem-space §7C). This is a stewardship commitment recorded here and realised in Build/Steward.
5. **Data nature and verification status travel with the figure, not just the source.** A single source can yield measured *and* modeled variables (CGWB); the Methodology assigns each figure its class. This Register characterises the source; it does not pre-empt the per-figure classification.
6. **No unaccountable provenance.** A figure whose origin cannot be shown is not published (Principle 3; N4). If the chain to a primary source cannot be completed, the figure is withheld and the gap recorded.
7. **Disagreements are surfaced, not silently reconciled** (§2.5). Reconciliation with stated reasoning belongs to the Methodology.

## 6. Inclusion criteria

A source is **admitted** to the Register (moves Candidate → Registered) only when **all** hold:

1. **It answers, or materially contextualises, the Charter's question** (Charter §2) across one or more of the five dimensions — not "interesting," but *needed*.
2. **It satisfies the five properties** of §1.3 (identifiable, attributable, versionable, replaceable, auditable).
3. **Its custodian and official documentation are verified** (Register verification status at least "Web-verified, partial").
4. **Its license/terms are known or explicitly flagged as unknown** — an unknown license is admissible for *registration* but blocks *publication* of derived figures until resolved (problem-space §8.2).
5. **Its update cadence and publication latency are recorded**, because Steward depends on them (`workflow.md`, Phase 8).
6. **Its data nature and known limitations are stated honestly**, including Tier-2/Tier-3 status where applicable.

Meeting the inclusion test is *registration*, not a decision to build on it, and never a declaration of source of truth (that is the Director's, §17).

## 7. Exclusion criteria

A source is **excluded** (or held as Candidate, never Registered) if any holds:

1. **Untraceable provenance** — origin cannot be established (the fate of the discourse's most-cited but unsourced statistics, problem-space §2.2, §7B). Excluded outright.
2. **No custodian we can attribute or hold** — anonymous scrapes, un-credited compilations.
3. **License prohibits our use** and no licensed path exists.
4. **Redundant to a stronger primary** with no added value — a mirror that merely restates a registered primary is recorded as an access mechanism, not a separate source.
5. **Out of Charter scope** — not-India (as an observatory subject), or a dimension the Charter placed out of scope (Charter §5). *Non-Indian data about India* (GRACE) is not excluded on this ground; a *non-India subject* is.
6. **Quality so poor that any figure derived would mislead**, with no honest way to caveat it — this triggers the Stop-and-Rethink circuit breaker rather than a workaround (`workflow.md`; problem-space §8.4).

Exclusion is recorded with its reason (append-only), so the same rejected source is not silently re-proposed later (Operating Principle 5).

## 8. Lifecycle states

Every record carries exactly one state. Transitions are recorded (date + reason) in the record's history.

| State | Meaning | Entry condition | Who moves it |
|---|---|---|---|
| **Candidate** | Identified as potentially useful; not yet fully assessed or not yet meeting all inclusion criteria. | Discovered and named. | Data Librarian (GIS Specialist for spatial). |
| **Registered** | Fully assessed and documented; meets the inclusion test; available to be built upon. | All §6 criteria met. | Data Librarian. |
| **Active** | In use by a published figure in the live observatory. | A published Observation cites it. | Reached only after Build/Publish; Director-gated at Publish. |
| **Deprecated** | Being phased out — superseded, degraded, or license-lost — but a live figure may still depend on it during migration. | A supersede decision (§10) or a degradation finding. | Director decides; Librarian records. |
| **Archived** | Retired from active use; kept as historical record and for reproducing past figures. Never deleted (Principle 9). | Migration complete, or the source is defunct. | Director decides; Librarian records. |

**Current assignment (2026-07-04):** No source is `Active` — the product is not built. Most flagship sources are `Registered`; several finer or proxy sources are `Candidate` pending assessment (WSA-S-09, 14, 15, 20, 25, 26, and the spatial sources pending GIS review); WSA-S-27 (CWMI) is `Archived / reference` — deprecated by its own publisher and kept only as precedent.

## 9. Rules for adding a new source

1. **Enter as `Candidate` first.** No source skips straight to Registered.
2. **Assign the next `WSA-S-NN` ID; never reuse a retired ID** (§2.2).
3. **Complete the full record schema** (§2.1). Unknowns are flagged, not left blank or guessed (N4).
4. **Verify custodian and documentation** by primary research; record the Register verification status and date.
5. **Apply the five-property test (§1.3) and the inclusion criteria (§6).** If it fails, keep it `Candidate` with the failing property named, or exclude it with a recorded reason (§7).
6. **Tag all five classification axes plus access risk** (§4).
7. **Spatial sources go through GIS Specialist assessment** before Registered (`roles.md`).
8. **Record relationships** to existing sources (seams, crosswalks, aggregator routes) so the graph stays connected (`information-architecture.md` §8.3).
9. **A new source that would change what a figure means, or that becomes a dataset's source of truth, requires a Director Decision Record** (one-way door; N6; §12). Registration alone is the Librarian's call; source-of-truth is not.
10. **Update the handoff status header** (top of this document) with what changed.

## 10. Rules for superseding an existing source

1. **Never delete; deprecate then archive.** The old record stays with its history so past figures remain reproducible (Principle 9; append-only spirit).
2. **A supersede is a Director decision** when the source is a declared source of truth or when comparability across the change is affected (one-way door; N6). The Librarian drafts the Decision Record: what is superseded, by what, why, and what breaks.
3. **State the discontinuity explicitly.** Methodology changes (GEC-1997→2015), boundary vintages, reservoir-set changes, normals updates — each is recorded so trends are not silently broken (problem-space §2.2g, §3.3).
4. **Bridge, don't paper over.** Where the new and old sources are not directly comparable, the break is published, not smoothed (Principle 8; the honesty over false-continuity rule).
5. **Migrate live figures deliberately.** While migration runs, the old source is `Deprecated` (still load-bearing) and the new one `Registered`/`Active`; only when no live figure depends on the old is it `Archived`.
6. **Re-run the "still true?" audit** on everything that cited the old source (`workflow.md`, Phase 8; Reviewer).

## 11. Known gaps requiring future research

Honest gaps — what this Register could not settle this session, and what must be resolved before figures are built on the affected sources. These are Ground/Reconcile work items and, several of them, circuit-breaker candidates (`workflow.md`, Stop-and-Rethink; problem-space §8.4).

**A. License confirmation (blocks publication, not registration).** Several primary portals carry no explicit license (CGWB reports, CWC bulletins, CPCB reports, IMD Pune primary access, JJM dashboards, Survey of India, NAQUIM). The clean path is the data.gov.in / GODL mirror where one exists (WSA-S-22). *Action:* confirm reuse terms per source before any derived figure is published; prefer the licensed mirror for acquisition. (problem-space §8.2; §9 Q7.)

**B. The extraction problem (Tier 2 / circuit-breaker candidate).** Actual groundwater extraction — the largest term in the water budget — is unmetered; DGWRA (WSA-S-06) is modeled and the energy proxy (WSA-S-26) is a proxy on a proxy. *Whether a defensible district-level extraction estimate with quantified uncertainty can be built at all* is an open Reconcile verdict (problem-space §9 Q9). If not, this stays an honest "not known at trustworthy quality" (Charter Decision Principle 9).

**C. The functionality problem (Tier 2 / circuit-breaker candidate).** The elevated core question (Charter §2) needs JJM functionality data (WSA-S-14) at a granularity and independence that supports public contrast with coverage (WSA-S-13). Microdata availability and the standard for publishing a contested-survey contrast are unresolved (problem-space §9 Q10). Circuit-breaker if the data cannot bear the weight.

**D. Trend comparability across assessment rounds (Tier 3).** Whether groundwater "improvement" can be honestly compared across the GEC and unit-redrawing changes (WSA-S-06) is contested even among specialists; the earliest honest baseline year is undetermined (problem-space §9 Q8).

**E. The geography crosswalk.** The canonical analytical spine (district vs. groundwater assessment unit) is deferred (Charter §10; IA OWD-4). The crosswalks between Census codes (WSA-S-01), LGD codes (WSA-S-02), Survey of India geometry (WSA-S-03), CGWB assessment units (WSA-S-06), IMD met-districts (WSA-S-05), and basins — each with its own error — are a GIS Specialist deliverable, not yet done. **No source here declares the spine.**

**F. DWLR granularity.** Whether telemetred water-level data (WSA-S-07) is publicly available at station granularity and current frequency is unconfirmed (problem-space §8 known unknowns).

**G. Source-memory obligations.** Sources with no public history (JJM-IMIS above all; some dashboards) require the observatory to snapshot vintages from day one, or the memory commitment (Charter §5) fails silently. The mechanics belong to Build; the *obligation* is registered here.

**H. Recurring-census risk.** One-time or irregular enumerations (Census of Water Bodies WSA-S-12; MI Census WSA-S-17; NSS/TUS WSA-S-23/24) may not repeat on a usable cadence; trend claims built on them carry that fragility.

**I. Landscape re-scan (duplication test).** Ground owes a rigorous re-scan of adjacent independent actors (India Water Portal/Arghyam, WELL Labs, CEEW, IWMI, WRI) to confirm the observatory's position is still unoccupied and to register any of their products worth using as secondary sources (problem-space §8.6, §9). Not attempted this session beyond the primary-source inventory.

**J. Spatial-source assessment.** All `[GIS review]` entries (WSA-S-01, 02, 03, 09, 19) await the GIS Specialist's session before moving to Registered with confidence.

**K. The verification-status gap and taxonomy reconciliation (Reconcile / canon).** The frozen uncertainty taxonomy in the studio canon (`../public-data-lab/studio/data-model.md`, *Uncertainty*; `workflow.md`) is **four classes — measured / estimated / modeled / projected.** The Charter §9 and this Register §2.3 provisionally listed extra descriptors (`self-reported`, `reported`, `derived`); none is a canonical uncertainty class. **"Self-reported by an interested party"** — the property the observatory's entire anti-laundering commitment rests on (Charter §7, §8 D. Principle 4; DR-0002; JJM WSA-S-13) — is a **verification status**, and the canonical data model does **not yet define a Verification Status entity.** Recorded here as an **observatory-local open question for Reconcile** (Director decision, 2026-07-04b: keep observatory-local for now; do not modify the canon yet). Before Reconcile publishes any self-reported figure (slice 2 onward), the Director must either (a) ratify a Verification Status entity into `data-model.md` (a canon-level one-way door), or (b) adopt an observatory-local verification-status convention pending canon. **Does not affect the measured/estimated surface-water slice (M1/M2).**

## 12. Decisions the Director owns (drafted for Decision Records — N6)

These are one-way doors surfaced by this Register. The Librarian recommends; the Director decides and signs (`roles.md`, decision table; N6). Drafts:

- **DR-draft-A — Declared source of truth per dataset.** For each dimension, name the single source of record (e.g., IMD gridded rainfall WSA-S-04 for rainfall; CGWB DGWRA WSA-S-06 for the published groundwater verdict *with its Tier-2 caveat loud*; CWC WSA-S-10 for major-reservoir storage; JJM-IMIS WSA-S-13 for coverage *labelled self-reported*, held against functionality WSA-S-14). **Recommendation only; the Director decides.**
- **DR-draft-B — Acquisition-via-mirror policy.** Adopt data.gov.in/GODL (WSA-S-22) as the preferred *acquisition* path where a licensed mirror exists, while citing the primary as origin (provenance policy §5.2).
- **DR-draft-C — Memory-snapshot obligation** for archive-less sources (WSA-S-13 and peers): commit, at Build, to versioned snapshotting so the memory duty (Charter §5) is mechanically kept.
- **DR-draft-D — Secondary-source admission** for GRACE (WSA-S-20): admit only as a regional cross-check with a binding scale caveat, or decline.
- **DR-draft-E — Circuit-breaker readiness** on extraction (§11B) and functionality (§11C): pre-agree that an honest "not known at trustworthy quality" is an acceptable Ground/Reconcile outcome (Charter Decision Principle 9), so the decision is not made under fire.

## 13. Sources consulted for this Register (web verification, 2026-07-04)

Primary custodians and official documentation were verified this session via web research. Where only secondary references were found, the record's verification status reads "Asserted — to confirm." Key official landings confirmed:

- IMD gridded rainfall — imdpune.gov.in/cmpg/Griddata; cdsp.imdpune.gov.in; mausam.imd.gov.in (WSA-S-04/05).
- CGWB — cgwb.gov.in; ingres.iith.ac.in (WSA-S-06); cgwb.gov.in/en/ground-water-quality (WSA-S-08); Ground Water Year Book / cgwb.gov.in/cgwbpnm (WSA-S-07).
- CWC — cwc.gov.in/en/reservoir-level-storage-bulletin; rsms.cwc.gov.in (WSA-S-10); cwc.gov.in/en/water-resources-information-system-wris (WSA-S-11).
- Census of Water Bodies — jalshakti-dowr.gov.in (WSA-S-12).
- JJM — jaljeevanmission.gov.in; ejalshakti.gov.in/jjmreport (WSA-S-13/14/15).
- CPCB — cpcb.nic.in/nwmp; cpcb.nic.in/nwmp-data (WSA-S-16).
- Minor Irrigation Census — micensus.gov.in; jalshakti-dowr.gov.in (WSA-S-17).
- Agriculture/Land Use — desagri.gov.in; data.desagri.gov.in (WSA-S-18).
- Bhuvan/NRSC — bhuvan.nrsc.gov.in; nrsc.gov.in (WSA-S-19).
- GRACE-FO — gracefo.jpl.nasa.gov; NASA PO.DAAC (WSA-S-20).
- India-WRIS/NWIC — indiawris.gov.in; nwic.gov.in (WSA-S-21).
- OGD / GODL — data.gov.in; data.gov.in/Godl; data.gov.in/terms-of-use (WSA-S-22).
- MoSPI — mospi.gov.in; microdata.gov.in (WSA-S-23/24).
- Atal Bhujal — ataljal.mowr.gov.in; data.gov.in (WSA-S-25).
- LGD / Survey of India — lgdirectory.gov.in; onlinemaps.surveyofindia.gov.in (WSA-S-02/03).
- Census of India — censusindia.gov.in (WSA-S-01).
- NITI Aayog CWMI — niti.gov.in (WSA-S-27).

Specific figures encountered during verification (e.g., assessment percentages, stretch counts, connection totals) are **deliberately not recorded as facts in this Register** — they are the Methodology's to reconcile and classify, and several already disagree across editions. This Register records the *sources*, their *nature*, and their *disagreements*, not their findings.

---

## 13b. M1 · Availability-slice license-confirmation pass (Data Librarian, 2026-07-04b)

Convened by the Product Director's M1 routing (2026-07-04): close Ground for the first vertical slice — **Availability via surface water** — and confirm the licenses of its sources before Reconcile builds on them. Scope: **WSA-S-04, WSA-S-05, WSA-S-10 only.** This pass admits no source of truth (that is the Director's, via a Decision Record — N6) and changes no lifecycle state (all three remain `Registered`).

**Method & honest limit.** Primary portals and the data.gov.in mirror catalogue were re-verified by web research this session. The data.gov.in resource pages themselves returned **HTTP 403 to automated fetch**, so the per-resource GODL *label* could not be machine-read; it needs a human/browser check on the portal. Per N4 this is recorded as a bounded unknown, not asserted.

| Source | Primary terms (re-verified) | GODL acquisition path (data.gov.in) | Residual flag |
|---|---|---|---|
| WSA-S-04 IMD 0.25° gridded rainfall | CMPG portal: citation-gated (Pai et al., 2014), no-guarantee disclaimer, **no explicit open-reuse grant** | "Daily Rainfall data from IMD (GRID MODEL)" resources present | Per-resource GODL label unconfirmed (403); confirm before publication; verify the mirror's vintage/resolution matches the 0.25° primary (a Reconcile check) |
| WSA-S-05 IMD district/subdivision monitoring | mausam.imd.gov.in district-wise rainfall & departure | Rainfall catalogue incl. district-level normals (NDSAP/GODL) | Per-resource GODL label unconfirmed (403); confirm before publication |
| WSA-S-10 CWC reservoir storage | cwc.gov.in weekly bulletin / RSMS; bulletin carries no explicit license | "Daily data of reservoir level of CWC" resource present | Per-resource GODL label unconfirmed (403); confirm before publication |

**Determination.** For all three, the **data.gov.in GODL-India mirror is the recommended acquisition path**, with the primary agency cited as origin (applies DR-draft-B). Licenses are **sufficient to proceed to Reconcile** on this slice; **publication of any derived figure remains blocked** until the per-resource GODL label is confirmed on the portal (§6.4, §11A). No primary portal grants an explicit open-reuse license of its own — which is exactly why the GODL mirror is preferred.

**Canon-reconciliation flag (raised to the Director; not resolved here).** Reading the now-consolidated studio canon in `../public-data-lab/studio/` this session surfaced that the **frozen uncertainty taxonomy is four classes — measured / estimated / modeled / projected** (`data-model.md`, *Uncertainty*; `workflow.md`), and that **"self-reported" is a *verification-status* concept the canonical data model does not yet define as an entity.** This does not affect the present measured/estimated surface-water slice, but it is load-bearing for later slices (JJM) and for Reconcile; it is flagged to the Director, not settled by this Librarian session (N1, C6).

**What this pass does not do.** Confirm the other ~24 sources (deferred to their slices); decide the analytical spine (GIS + Director, still required for M1); touch the uncertainty taxonomy (Reconcile/Director). Sources consulted: data.gov.in Rainfall catalogue and CWC reservoir resource; imdpune.gov.in CMPG gridded-data pages; mausam.imd.gov.in; cwc.gov.in reservoir bulletin.

---

## 14. Handoff

**Status:** Draft complete; awaiting Product Director review and routing.
**What changed:** First complete Source Register — 27 sources across the Charter's five dimensions plus foundational geography, remote sensing, aggregators, and context; classification system, provenance policy, inclusion/exclusion criteria, five lifecycle states, add/supersede rules, known gaps, and drafted Director decisions.
**Open questions:** §11 (known gaps) and §12 (Director decisions) — chiefly declared sources of truth, license confirmations, the extraction/functionality circuit-breaker verdicts, and the deferred analytical-geography spine.
**Decisions needed:** (1) Accept this Register as the Ground artifact of record. (2) Decide the source-of-truth Decision Records (§12). (3) Convene the GIS Specialist for the `[GIS review]` spatial entries. (4) Direct the Reconcile feasibility work on §11B/C before figures are built.

**For the studio (recommendations, not rule changes — per `CLAUDE.md`):**
1. The `WSA-S-NN` record schema and the five-axis classification here are largely domain-neutral and are candidates for promotion to the shared studio canon (a reusable "Source Register template"), so the next observatory inherits them (Operating Principle 3; Principle 11). Flagged for promotion, not promoted here.
2. The distinction this Register draws between *data nature* (Ground characterisation) and the *frozen uncertainty taxonomy* (Reconcile) may warrant an explicit note in the canon, so future Ground sessions do not accidentally pre-empt Reconcile.

---

*End of document. This Register is living: sources are added, re-assessed, deprecated, and archived over the observatory's life, but never invented and never deleted. The next artifact is the Methodology (Phase 3, Reconcile) — not yet begun; awaiting the Director's routing.*
