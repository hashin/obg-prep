# Development log

Newest entry first. Each entry: what was done, what was learned, what is next.
A later session (human or Claude) should read **Next steps** first, then `docs/DECISIONS.md`.

## Next steps (keep this list current)

1. **Chapter notes + flashcards** in `content/notes/{obs,gyn}/`, highest yield first (order:
   `docs/COVERAGE.md` "Yield rank"; format: `docs/CONTENT-GUIDE.md` §1). Every chapter needs one;
   until then the Learn page shows the book-heading checklist and the book pages.
   Done so far: O1, O2, O4, O7, O11, O17, O59, O62, O12, O18, O40, O41, O42, O43, O44, O27, O38, O39, O45, O13, G5, G6, G7, G8, G9, G10, G11, G17, G18, G20, G21, G22, G23, G24, G29, G30, G25, G26, G16, G39, G33, G34, G35, G36, G37 (see the session 1 part 3 entry).
2. **Updates feed**: 28 entries written and verified (Dec 2026; WHO MEC 6th edition, FDA HT label change,
   2023 ACR/EULAR APS criteria, the 2024 ESHRE/ASRM POI guideline, ASCCP 2019 risk-based management with
   the 2024 self-collection/dual-stain additions, and the ANCHOR trial with IANS 2024 anal screening added). Still to add from the candidate list:
   heat-stable carbetocin, ISSHP 2021, aspirin dose, FIGO 2018 cervical and 2021 vulvar staging,
   FDA HPV self-collection, India GDM (DIPSI), LaQshya/SUMAN/PMSMA/JSSK/Anemia Mukt Bharat,
   POCSO and biomedical waste, PARP inhibitors and mirvetuximab, ART Act details (elinzanetant is in G22).
3. Gynaecology model answers for the DNB/DGO Paper 3 items in `content/pyq/corpus.txt`; gynaecology
   glossary terms (`content/glossary/06-gynaecology.txt`, chapters as `G35`).
4. Set up the feedback webhook (docs/FEEDBACK.md) and fill `content/site.json` → `feedback.webhook`.
5. After adding past papers: `python3 tools/build.py && python3 tools/backtest_prediction.py`;
   revisit α in site.json (DECISIONS D-044).
6. Roadmap items: docs/ROADMAP.md.

Candidate updates (verify each against its primary source before writing):
WHO 2023 PPH bundle / E-MOTIVE (NEJM 2023); FIGO 2022 PPH; heat-stable carbetocin; WOMAN-2 (2024);
ACOG 2024 Rh immune globulin before 12 weeks; CHAP trial 2022; ISSHP 2021; low-dose aspirin;
hydroxyprogesterone caproate (Makena) withdrawn 2023; WHO Labour Care Guide 2020; WHO ACTION-I and
2022 antenatal corticosteroid recommendation; FIGO 2023 endometrial cancer staging; FIGO 2018 cervical
staging; FIGO 2021 vulvar staging; WHO 2021 cervical screening (HPV DNA primary); WHO 2022 single-dose
HPV vaccine; India HPV vaccine (Cervavac) and national rollout; MTP Amendment Act 2021 and rules;
ART (Regulation) Act 2021 and Surrogacy (Regulation) Act 2021 + 2024 donor-gamete amendment;
International PCOS guideline 2023; ESHRE endometriosis 2022; fezolinetant (2023) / elinzanetant;
maternal RSV vaccine (2023); India GDM guideline (DIPSI, 2018); SRS maternal mortality ratio bulletins;
KEYNOTE-A18 and INTERLACE (cervical cancer, 2024); RUBY / NRG-GY018 (endometrial, 2023); SHAPE (2024);
LACC (2018); PARP inhibitors; mirvetuximab; US MEC 2024; FDA HPV self-collection (2024);
LaQshya, SUMAN, PMSMA, JSY/JSSK, Anemia Mukt Bharat; POCSO; Biomedical Waste Rules 2016/2018.

## 2026-12-16 — Session 1, part 3 (chapter notes begin)
Chapters written (frontmatter `status: draft`; every book heading covered in body text):

| Module | Note | Cards | Coverage |
|---|---|---|---|
| O18 Fetal Disorders | content/notes/obs/o18.md | 42 | 100% |
| G35 Epithelial Ovarian Cancer | content/notes/gyn/g35.md | 57 | 100% |
| G21 Treatment of the Infertile Couple | content/notes/gyn/g21.md | 56 | 100% |
| G5 Contraception and Sterilization | content/notes/gyn/g5.md | 61 | 100% |
| O38 Contraception (postpartum, post-abortion, PPIUCD) | content/notes/obs/o38.md | 56 | 100% |
| O39 Sterilization (puerperal; India law and FPIS) | content/notes/obs/o39.md | 28 | 100% |
| O45 Preterm Birth | content/notes/obs/o45.md | 77 | 100% |
| O27 Vaginal Delivery (shoulder dystocia, OASIS, FGM) | content/notes/obs/o27.md | 77 | 100% |
| G11 Endometriosis | content/notes/gyn/g11.md | 74 | 100% |
| O2 Maternal Anatomy (pelvis, pudendal, ureter, iliac ligation) | content/notes/obs/o2.md | 96 | 100% |
| G22 Menopause and the Mature Woman | content/notes/gyn/g22.md | 103 | 100% |
| O11 First- and Second-Trimester Pregnancy Loss | content/notes/obs/o11.md | 82 | 100% |
| G6 First-Trimester Abortion (RPL work-up, APS, US law, outcome data) | content/notes/gyn/g6.md | 89 | 100% |
| G17 Amenorrhea (compartments, POI, Kallmann, Sheehan, work-up flowchart) | content/notes/gyn/g17.md | 75 | 100% |
| O1 Overview of Obstetrics (definitions, MMR/SRS, near-miss, MDSR, India programmes) | content/notes/obs/o1.md | 43 | 100% |
| G7 Ectopic pregnancy (risk-factor ORs, hCG kinetics and discriminatory zone, PUL, TVS terminology, MTX regimens and NICE thresholds, salpingectomy vs salpingostomy, expectant, persistent trophoblast, CSP with SMFM 2020, interstitial, cervical, ovarian, heterotopic) | content/notes/gyn/g7.md | 89 | 100% |
| G29 Preinvasive lesions (HPV, screening, Bethesda, ASCCP 2019, colposcopy, LEEP/CKC, VaIN, VIN, AIN, HIV) | content/notes/gyn/g29.md | 109 | 100% |
| O12 Ectopic pregnancy, obstetric view (compact revision pointing to G7; abdominal pregnancy in depth, CSP endogenic/exogenic and 2022 Delphi types, METEX, heterotopic) | content/notes/obs/o12.md | 30 | 100% |
| G37 Gestational trophoblastic disease (complete vs partial table, p57/ploidy/genotyping, evacuation, RCOG 2020 follow-up rules, Thai prophylaxis RCT, twin mole (Lin 2017), FIGO criteria + full WHO score table, MTX/dactinomycin/EMA-CO evidence, PSTT/ETT, brain metastases, quiescent GTD, phantom hCG; figures checked against page images) | content/notes/gyn/g37.md | 116 | 100% |
| O13 GTD, obstetric view (compact; hyperemesis/thyroid/preeclampsia <20 weeks mechanisms, trophoblastic embolisation, hCG hook effect and variants, twin mole counselling, postpartum choriocarcinoma, familial NLRP7 moles) | content/notes/obs/o13.md | 30 | 100% |
| G8 Abnormal uterine bleeding (FIGO System 1 table, PALM-COEIN with 2018 changes, PBAC scoring, EMB indications and Pipelle limits, ET cut-offs with Wong 2016 sensitivities, both diagnostic algorithms, hyperplasia/EIN, polyps, AVM, iatrogenic and anticoagulant AUB, renal/liver/thyroid, vWD table, platelets, AUB-O, acute regimens table, chronic drug table, ablation; India: ormeloxifene, unnecessary-hysterectomy guidelines) | content/notes/gyn/g8.md | 121 | 100% |
| G9 Benign uterine pathology (FIGO 0–8 table, degenerations, MED12/hormones, symptoms incl. degeneration/torsion/prolapse, fertility evidence, imaging incl. Doppler and MRI, observation, LNG-IUS limits, GnRH agonist table/flare/add-back, oral antagonists, ulipristal/PAEC/EMA restriction, AIs, UAE contraindication table and outcomes, MRgFUS/FIRSTT, RFA, LUAO, myomectomy routes, STEP-W, morcellation (FDA), rare manifestations incl. HLRCC/IVL/BML/DPL, adenomyosis six TVS signs + MUSA 2022, haematometra/PATSS, myometrial hypertrophy, isthmocele with HysNiche; figures checked against page images) + update entry on fibroid drugs (Oriahnn 2020, Myfembree 2021, Yselty 2022, EMA ulipristal restriction, ACOG PB 228) | content/notes/gyn/g9.md, content/updates/2021-05-fibroid-drugs-gnrh-antagonists-ulipristal.md | 132 + 5 | 100% |
| G18 PCOS and hyperandrogenism (four criteria sets + phenotypes A–D, hyperthecosis/HAIR-AN, LH/insulin/SHBG mechanism, adolescent cycle thresholds, hirsutism drugs table, mFG, acne, alopecia, acanthosis, metabolic/OSA/CVD/endometrial/pregnancy/mood risks, Table 18-4 differential with tumour/NCAH/Cushing cut-offs, PCOM criteria old/new/AE-PCOS, treatment-by-goal table, hair removal, eflornithine, spironolactone, finasteride, acne agents; adolescent and criteria skeletons; India prevalence 10–20%) + update entry on the 2026 PMOS rename | content/notes/gyn/g18.md, content/updates/2026-05-pcos-renamed-pmos.md | 108 + 3 | 100% |
| G33 endometrial hyperplasia and cancer (type I/II table, risk factors, obesity/tamoxifen/Lynch with MMR IHC algorithm, protective factors, WHO two-tier vs Kurman 1/3/8/29% vs EIN, ET cut-offs 4/11 mm, progestin regimens, atypical hyperplasia 43% coexisting cancer, TCGA groups, Pap/AGC, imaging, ultrasound features, grade, histotypes incl. serous/carcinosarcoma/clear cell/mucinous, spread, Tables 33-7/33-8 node risk, FIGO 2009, surgery/SLN/LAP2/LACE, GOG 99/PORTEC-1/2/3, GOG 122/177/209/258/161/261, serous and carcinosarcoma management, fertility-sparing incl. ESGO/ESHRE/ESGE 2023, Table 33-11 survival, recurrence, immunotherapy; three skeletons) | content/notes/gyn/g33.md | 115 | 100% |
| G10 benign adnexal mass (frequency, symptoms, markers table, OVA1/ROMA/RMI with RMI I–IV comparison, IOTA simple rules, ADNEX, O-RADS US/MRI, Table 10-2 size rules, Table 10-1 referral, observation criteria, surgery choices, functional/corpus luteum/theca lutein cysts and contraception/tamoxifen, WHO Table 10-3, cystadenomas, teratoma incl. NMDAR encephalitis and US signs, endometrioma pointer, fibroma/thecoma/Meigs, Brenner, torsion incl. pregnancy progesterone regimens, paraovarian/FATWO, hydrosalpinx and IVF, adenomatoid tumour, SCOUT, TOA; pelvic-mass/RMI, dermoid and torsion skeletons) + O-RADS US update entry | content/notes/gyn/g10.md, content/updates/2020-01-o-rads-us.md | 103 + 4 | 100% |
| G20 evaluation of the infertile couple (definitions, Table 20-1 fecundity, Table 20-2 causes, counselling, female/male history incl. Table 20-3 lifestyle, cryptorchidism/varicocele, examination, ovulation tests (cycle, BBT, LH kits, progesterone, EMB, US), Doppler in infertility (standard teaching, DNB 2025), DOR (Table 20-7, Hutterites, FSH/E2, CCCT, AMH, AFC, ASRM 2020), tubal/pelvic incl. PID 12/23/54%, TB 3–5% (book), SIN, uterine factors, Table 20-8, HSG/SIS/laparoscopy/hysteroscopy figures, cervical factor, spermatogenesis, semen analysis WHO 2010 and 2021, male hormones/imaging/biopsy, genetics (karyotype, AZF, CFTR, carrier screening), algorithm, ESHRE 2023) + WHO 2021 semen manual and WHO 2023 prevalence update entries | content/notes/gyn/g20.md, content/updates/2021-07-who-semen-manual-6th.md, content/updates/2023-04-who-infertility-prevalence.md | 98 + 5 | 100% |
| G24 pelvic organ prolapse (epidemiology, Table 24-1 risk factors with POSST/Mant/Handa figures, CDMR 9:1 argument, POP-Q points/grid/Table 24-2 stages, Baden-Walker (book 0–3 vs standard 0–4), Shaw's degrees, levator/connective tissue/vaginal wall, defect theory, DeLancey levels, Table 24-3 symptoms, PFDI/PFIQ, examination sequence, Oxford scale, pessary selection/fitting/care (Table 24-6)/complications, PFMT trials, apical surgery (sacrocolpopexy, SSLF, USLS, OPTIMAL), hysteropexy, anterior/posterior/perineal repair with trial figures, mesh history and Amid types, CARE/OPUS, colpocleisis, vault prolapse synthesis with Mant 1997, NICE NG123, VUE, PROSPECT, Indian operations) + FDA 2019 transvaginal mesh update entry | content/notes/gyn/g24.md, content/updates/2019-04-fda-transvaginal-mesh-pop.md | 135 + 4 | 100% |
| G23 urinary incontinence (definitions incl. USI/OAB, epidemiology and age bands, Table 23-1 risks, storage/voiding neurophysiology (Onuf, α/β3/M2-M3, L and M regions), sphincter anatomy, coaptation, hammock vs ISD, DO, 3IQ, diary, DIAPPERS, Table 23-3 drugs, examination incl. Q-tip, PVR, VALUE, simple and multichannel cystometry with ALPP/MUCP, PFMT/behavioural/oestrogen, ATLAS, Table 23-4 operations with TVT/TOT/TOMUS/mini-sling/Burch/fascial sling/bulking, Table 23-5 OAB drugs and Table 23-6 side effects, mirabegron, SNM, PTNS, onabotulinumtoxinA with ABC/ROSETTA, algorithms, NICE NG123 incl. TOT rec 1.5.10, AUGS dementia, AUA/SUFU 2024) + vibegron update entry | content/notes/gyn/g23.md, content/updates/2020-12-vibegron-oab.md | 113 + 3 | 100% |
| G34 uterine sarcoma (epidemiology and historical case mix, risk/protective factors, de novo LMS with RB1/PTEN, ESS fusions, symptoms and <0.5% rapid-growth malignancy, biopsy sensitivity 35–50%, CT/DWI-MRI/PET, role of the generalist, occult sarcoma 0.09–0.6% and FDA 2014/2017/2020 morcellation history, Table 34-1 classification, Stanford criteria Table 34-2 (crop-verified: necrosis+≥10 MF; necrosis+atypia; atypia+≥10 MF), STUMP, stromal nodule/ESS/high-grade undifferentiated with WHO 2020 mapping, adenosarcoma and sarcomatous overgrowth, patterns of spread, FIGO 2009 sarcoma staging Table 34-3, surgery by type incl. ovarian preservation and nodes (LMS <5%, ESS 5–10%), surveillance, HRT after ESS, adjuvant chemo (GOG-277) and EORTC RT (224 women), fertility sparing, advanced/recurrent LMS (doxorubicin, gem-doc 36%, metastasectomy 30–50%), ESS hormones, Table 34-4 survival, LMS skeletons, India) + LMS-04 update entry | content/notes/gyn/g34.md, content/updates/2024-09-lms04-doxorubicin-trabectedin.md | 96 + 3 | 100% |
| G36 ovarian germ cell and sex cord-stromal tumours (GCT epidemiology 0.4 vs 15.5/100,000, presentation (85% subacute pain), Table 36-1 markers, generalist rules, Table 36-2 WHO classification and differentiation pathway, dysgerminoma (gonadoblastoma 40%, bilateral 15–20%, nodes 25–30%), yolk sac (Schiller–Duval), embryonal, polyembryoma, nongestational choriocarcinoma, mixed 25–30%, immature teratoma grading and growing teratoma, dermoid SCC 1%, surgery/staging/BEP/surveillance/recurrence, Table 36-3, pregnancy; SCST epidemiology, FOXL2/DICER1, androgen thresholds, Table 36-4 markers, Table 36-5, adult and juvenile granulosa, thecoma, fibroma/Meigs, sclerosing stromal, Sertoli, Sertoli–Leydig, SCTAT/PJS, steroid cell, gynandroblastoma, Fig 36-12 risk-based adjuvant table, NCDB 3% nodes, Table 36-6, pregnancy; skeletons incl. DNB May 2024 tumour markers) + GOG-0264 update entry | content/notes/gyn/g36.md, content/updates/2024-11-gog0264-sex-cord-stromal-chemo.md | 130 + 3 | 100% |
| G25 anal incontinence, anorectal disorders and rectovaginal fistula (FI epidemiology ~9%, 2.6% → 15.3% with age; IAS/EAS/puborectalis anatomy and RAIR; OASIS risks (FI 13% → 8%, tears 6–18%, doubled FI risk, 30-year follow-up), Table 25-1; St Mark's/Wexner scores, Bristol, dovetail sign, manometry, endoanal US with perineal body thresholds (<10 mm → 97%), MRI, PNTML not endorsed; Table 25-5 drugs, biofeedback (Heymen 76 vs 41%), SNS (83%/41% at 1 year, 89%/36% at 5 years, defects ≤120°), PTNS negative RCT, NASHA Dx, Secca, sphincteroplasty (67%, declines), artificial sphincter; Rome IV FI, functional anorectal pain, FDD (2 of 3 tests, dyssynergia 25–50%); haemorrhoids and rectal prolapse flagged as standard teaching; RVF classification, Table 25-7, tests, timing, fistulectomy/episioproctotomy/LIFT/flap, results 78–100%; skeletons for FI after OASIS and RVF) + OASI care bundle update entry | content/notes/gyn/g25.md, content/updates/2021-02-oasi-care-bundle.md | 115 + 3 | 100% |
| G26 genitourinary fistula and urethral diverticulum (epidemiology 2 million/100,000; wound-healing pathophysiology; Tables 26-1 to 26-3 incl. simple vs complicated VVF, Elkins, Waaldijk, Goh; obstetric >70% vs surgical 90%, 0.1–2% after pelvic surgery, hysterectomy 0.8/1000 by route, trigone laceration, universal cystoscopy; radiation 6%, cancer 1.8%, trauma 4%, foreign bodies, mesh; symptoms 1–3 weeks; creatinine >17/<5 mg/dL; three-swab and phenazopyridine tests; cystoscopy, CT urogram (ureter 10–15%); catheter healing 10–12%, 4-week rule; repair principles, cure 75–100%, 81/65%, timing 24–48 h or ~6 weeks, Latzko vs layered vs abdominal, Martius/omental flaps; urethrovaginal; ureterovaginal and vesicouterine (Youssef) flagged as standard teaching; urethral diverticulum prevalence, Routh, Lang/Ginsburg/LNSC3, Leach 61 (60/25/15%), 3 Ds, 48% pain, 35–60% incontinence, stones 10%, cancer 5%, cystoscopy/MRI/VCUG 85%/PPUG, diverticulectomy, partial ablation, Spence) + WHO 2018 catheter-duration update entry | content/notes/gyn/g26.md, content/updates/2018-01-who-fistula-catheter-duration.md | 98 + 3 | 100% |
| O4 maternal physiology, written from the heading map and standard sources (uterus, cervix, ovaries incl. relaxin and theca-lutein cysts, breasts, skin; weight gain and IOM 2009, water, protein, carbohydrate (45–70% lower insulin sensitivity, accelerated starvation), lipids, leptin, electrolytes and calcium; blood volume 40–45%, iron 1000 mg breakdown, CDC/WHO anaemia cut-offs, immunology, WBC, inflammatory markers, coagulation table, regulatory proteins, platelets and gestational thrombocytopenia; heart, cardiac output, Clark 1989 table, BP nadir, supine hypotension, RAAS and angiotensin refractoriness, BNP, prostanoids, endothelin, NO; respiratory volumes table and ABG; kidney (GFR, creatinine >0.9 abnormal, glucosuria, proteinuria methods, vasopressinase), ureters, bladder; GI, liver tests, gallbladder; pituitary, thyroid (TBG, hCG, ATA 2017 4.0), iodine, parathyroid/calcitriol, cortisol, aldosterone, DOC, androgens; MSK, memory, eyes, sleep; skeletons for CVS, urinary (DNB 2020, DGO 2024) and coagulation (DNB 2023)) | content/notes/obs/o4.md | 134 | 100% |
| G16 reproductive endocrinology (signalling types; glycoprotein hormones, hCG kinetics 7–9 days/doubling 2 days/peak ~100,000, LH–hCG 80% homology; steroid classes, steroidogenic enzymes Table 16-1, testosterone 25/25/50, free 1–2%, SHBG; GPCR, tyrosine kinase and nuclear receptors, ERα/β, PR-A/B; immunoassays, hook effect, heterophile antibodies, macroprolactin, stimulation/suppression tests; GnRH decapeptide and pulse code, kisspeptin/KNDy, opioids, pituitary cell types (gonadotropes 10–15%), other axes, stalk effect, oxytocin/vasopressin; cycle 28 ± 7, flow 4 ± 2 and 20–60 mL, 600,000-cycle study (0.19 days/year, 16.9/12.4 days); ovary size, oocyte numbers 6–7 million/1–2 million/<400,000/<500, follicle stages, AMH, FSH window, two-cell theory, inhibin/activin; LH surge 48 h, ovulation 36–40 h, corpus luteum vascularisation day 2–4, progesterone 40 mg/day and >3 ng/mL; luteal–follicle transition; endometrial layers, proliferative/secretory/menstrual mechanisms, 1–2 → 12 mm, re-epithelialisation, receptors, adhesion molecules, implantation window days 20–24, pinopods; hyperprolactinaemia causes and workup, pituitary adenomas Table 16-6, apoplexy, pregnancy growth 2%/21%, dopamine agonists, Figure 16-22 algorithm (PRL <20/20–50/>50; MRI within 4 months), surgery, radiotherapy; AIS and CAH; oestrogens incl. Table 16-9 potency (crop-verified), progestin families and generations, drospirenone, bioavailability <10/50–70/100%, SERMs Table 16-7, SPRMs, aromatase inhibitors, androgens; Williams' bromocriptine '0.125 mg' flagged as a misprint for 1.25 mg) | content/notes/gyn/g16.md | 149 | 100% |
| O62 connective tissue disorders, written from the heading map and standard sources (immune mechanisms and Th1/Th2 shift; SLE features, antibodies, 2019 EULAR/ACR criteria (ANA ≥1:80, ≥10 points, 96.1/93.4%), pregnancy-adapted activity, quiescence 6 months, flares, PROMISSE 19%/7.8% and LA as strongest predictor, Clowse 2008 mortality; drug table; lupus nephritis; lupus vs pre-eclampsia table; management; neonatal lupus, congenital heart block 2%/18%/PATCH 7.4%; contraception; APS antibodies, natural-anticoagulant targets, annexin A5, pregnancy pathophysiology and outcomes, CAPS, Sydney 2006 and 2023 ACR/EULAR criteria, who to test, treatment table, TRAPS, Empson RR 0.46; RA and PARA; JIA; systemic sclerosis and renal crisis (ACE inhibitors); PAN, GPA, Takayasu (BP in the better arm/leg), other vasculitides; myopathies and ovarian cancer; Marfan (ESC 2018 root thresholds), Ehlers–Danlos (vascular ~5% death), OI; skeletons for APS (DNB 2024), SLE, CHB and Marfan) | content/notes/obs/o62.md | 119 | 100% |
| O17 prenatal diagnosis, written from the heading map and standard sources (history; age risks; test characteristics and NEXT PPV 80.9 vs 3.4%; cfDNA principle, Gil 2017 accuracy, limitations, no-call; first-trimester combined and NT; triple/quad patterns, MSAFP causes, low uE3; integrated/sequential table with ACOG PB 226 detection rates; ultrasound anomalies by trisomy; soft markers with SMFM 2021 management; isolated echogenic bowel (DNB Oct 2024); carrier screening incl. CF, SMA, fragile X, haemoglobinopathies, β- and α-thalassaemia tables, India carrier rates and NHM 2016, sickle mission 2023, Ashkenazi panel, Tay-Sachs; karyotype/FISH/CMA/exome yields (Wapner 6%/1.7%); amniocentesis (Salomon 0.30%), early amniocentesis (CEMAT), CVS, fetal blood sampling; cord blood banking (DNB May 2024; ACOG CO 771); PGT types and PGT-A trials; PCPNDT Act indications, forms and penalties) | content/notes/obs/o17.md | 119 | 100% |
| G39 preoperative considerations (evaluation purposes; pulmonary risks crop-verified: 1–3%, >3 h, age 2×/3×, >20 pack-years, 4–8 weeks/6 months, BMI ≥30, STOP-Bang table, asthma table, <2% bronchospasm, sixfold exam, albumin (book prints <35 mg/dL = 3.5 g/dL), BUN >21, ASA table with 1.2/5.4/11.4/10.9%; cardiac: CHF, devices and electrosurgery, BP >180/110, ACEi/ARB hold, aortic stenosis, no endocarditis prophylaxis, METs, ECG, ACC/AHA algorithm, RCRI, β-blockers, DES 6 months, anaemia and transfusion 7/8; Child-Pugh 10/30/70%; renal; anaemia and oral/IV iron; Jehovah's Witnesses; platelets 50k/100k; VTE recurrence 40–50% → 5–10%; Tables 39-4/39-5 bridging protocols and doses; emergency reversal; DOACs 24/48 h, andexanet 80%; antiplatelets 7 days; thyroid, diabetes Tables 39-6/39-7 and Figure 39-4, adrenal stress dosing; testing (4–6 months, <2%); consent and refusal, Samira Kohli 2008; SSI bundle and Table 39-8; ERAS phases, fasting 8/6/2 h, oral trio, implementation (DNB Oct 2023); bowel preparation; Caprini Table 39-9 and Table 39-10; thrombophilias; COCs ≥6 weeks; stockings 50%, IPC, extended LMWH) | content/notes/gyn/g39.md | 122 | 100% |
| O7 embryogenesis and fetal development (heading map plus standard sources: gestational age and ACOG CO 700 redating table, Naegele rule and term definitions; zygote, blastocyst 5/53 cells, weeks 2–3, embryonic period 5–10 menstrual weeks, neuropores, teratogenic periods; fetal epochs table 12–40 weeks; brain and spinal cord; fetal circulation, changes at birth and remnants table, fetoplacental volume 125/80 mL/kg, delayed clamping; haematopoiesis, haemoglobins table, HbF P50, coagulation factors and vitamin K, AFP; lung stages table, surfactant, breathing and lung fluid; gut, meconium, liver, pancreas and Pedersen; kidney and amniotic fluid formation and functions (DNB Dec 2020); pituitary, thyroid, fetal adrenal and oestriol; IgG/IgM/IgA, lymphocytes; skeleton and calcium; glucose, macrosomia, leptin, lipids, amino acids, proteins, ions, heavy metals, vitamins; placental barrier, transfer mechanisms table, O2/CO2 with double Bohr and Haldane) | content/notes/obs/o7.md | 146 | 100% |
| O59 haematological disorders (heading map plus standard sources: anaemia cut-offs incl. WHO 2024 second-trimester 10.5 g/dL (web-checked), NFHS-5 52.2%; iron needs 1000 mg, ferritin <30, oral/IV iron table, Ganzoni, IVON/REVAMP/RAPIDIRON (designs web-checked, no effect sizes quoted), transfusion, severe anaemia in labour; chronic disease; folate and B12; haemolytic (PNH, clostridia, AIHA, drugs, pregnancy-associated, G6PD, spherocytosis); aplastic and HSCT; polycythaemias; sickle cell disease and trait, prophylactic transfusion (Koshy); α- and β-thalassaemia, HbC, HbE, HbD, newborn screening, haemoglobinopathy screening answer (DNB Oct 2024); thrombocytopenia differential, gestational, inherited, ITP, FNAIT, thrombocytosis/ET; TMA comparison table; haemophilia carriers, inhibitors and acquired haemophilia, vWD (ASH 2021 text not retrievable, numeric neuraxial target left as standard teaching), rare factor deficiencies; thrombophilia table and ACOG PB 197 management outline (as recalled); Anaemia Mukt Bharat 6x6x6 (DNB Dec 2022)). New updates: WHO 2024 Hb cut-offs; SOAP 2021 neuraxial ≥70,000 (web-checked) | content/notes/obs/o59.md | 172 | 100% |
| O40 Preeclampsia syndrome (ACOG/ISSHP definitions, two-stage pathogenesis, sFlt-1/PlGF, organ changes, HELLP criteria, PRES, prediction incl. FMF, PROGNOSIS, FDA 2023 ratio, gestosis score, aspirin/calcium prevention) | content/notes/obs/o40.md | 71 | 100% |
| O41 Clinical management of preeclampsia (delivery timing with HYPITAT/PHOENIX, outpatient care, CHIPS, expectant care <34 w, eclampsia, MgSO4 regimens and toxicity, severe-BP drugs, fluids, anaesthesia, postpartum, TMA, RCVS, long-term risk) | content/notes/obs/o41.md | 84 | 100% |
| O43 Haemorrhagic placental disorders (abruption, Couvelaire, DIC, previa and migration, PAS with Silver table, US/MRI signs, caesarean hysterectomy, conservative PAS) | content/notes/obs/o43.md | 81 | 100% |
| G30 Cervical cancer (FIGO 2018, imaging, sentinel nodes, radical hysterectomy types, LACC, trachelectomy, Sedlis/Peters, GOG 263, chemoradiation/brachytherapy, exenteration, pregnancy) | content/notes/gyn/g30.md | 105 | 100% |
| O42 Causes of obstetrical haemorrhage (PPH definitions, AMTSL, carbetocin, uterotonics, TXA, inversion, haematomas, AFE) | content/notes/obs/o42.md | 70 | 100% |
| O44 Management of obstetrical haemorrhage (shock, components, MTP, fibrinogen, coagulation in pregnancy, DIC, B-Lynch, ligation, embolisation, packing) | content/notes/obs/o44.md | 64 | 100% |

Also:
- **Update added**: FDA removed the cardiovascular, breast-cancer and dementia boxed warnings from menopausal
  HT labels (10 Nov 2025; endometrial-cancer warning stays for systemic oestrogen alone). G22 also
  records elinzanetant (FDA 24 Oct 2025, 120 mg at bedtime) and India's mean menopause age (~46, IMS).
- **Update added**: WHO MEC 6th edition (3 Nov 2025): DMPA/NET-EN in breastfeeding women <6 weeks moved
  from category 3 to 2; PrEP and IBD added; PIs/nevirapine to category 1. G5 now names the 6th edition.
- **build.py fixes**: `outline_list()` splits gyn outline subheadings on , and ; outside parentheses only;
  headings up to `######` now parse, and the paragraph branch always consumes a line (a `#####` heading
  used to hang the build with unbounded memory).
- **Coverage heuristic reminder**: headings are not counted, only body text. If a heading's words appear
  only in the heading, COVERAGE.md lists it as missing; add a body sentence that uses them.
- **Unverified facts are hedged, not stated**: India's ART Act storage limit, FPIS rupee amounts, the
  sterilisation Hb cut-off and the daily case cap could not be checked from allowed hosts (indiacode,
  mohfw PDFs, NCBI and WHO IRIS are blocked here). The notes say "check the current manual".
- Obstetrics notes are written from `content/books/obs/concepts.json` headings (the Obs PDF is not in this
  container) plus current guidelines; page numbers = concepts.json `pg` − 15.
- **Updates added**: 2023 ACR/EULAR APS classification criteria (asked DNB Oct 2024 P4; the D4 sub-weights
  other than the 3-point row are from memory and flagged in the file: check against Table 1 of the paper,
  which this container could not fetch) and the ESHRE/ASRM/CRE/IMS POI guideline (Dec 2024: one FSH
  >25 IU/L with ≥4 months of cycle disturbance).
- **Cross-reference rule**: gyn module numbers equal Williams Gynecology chapter numbers (G19 = müllerian
  anomalies/DSD, G16 = reproductive endocrinology incl. prolactin, G18 = PCOS). O11 facts were aligned
  with the Gynecology text (infections, corpus luteum progesterone, hCG rise 33–49%).
- Next in yield order (O1, G29, G30, O42 and O44 now done, plus O43; O42, O43 and O44 were written from the heading map and
  standard sources because the Obs PDF is not in the container; O40 and O41 likewise):
  The high-yield chapters of both books, in yield order from docs/COVERAGE.md (next: G19 anatomic disorders, O31, O47, O58, G38, O55; done so far includes O59, O7, G39, O17, O62, G16, O4, G25, G26, G37, O13, G8, G9, G10, G18, G20, G23, G24, G33, G34 and G36). Always check sentence starts across page and column breaks in the OCR before attributing a figure, and crop-check every number the OCR garbles (G20: the OCR's "30 4 percent" genital TB was really 3–5%; G24: "70,000" apical repairs was really 700,000, and the book's Baden-Walker is a 0–3 version). Scanned pages printed upside down (G24 PDF pp. 574–576) OCR correctly only after rotating the image 180° or running tesseract without orientation detection. Pages with a narrow text column beside a large figure (G23 PDF pp. 540–545) lose that column in whole-page OCR: crop the columns and OCR each with --psm 4. Tables are the riskiest OCR: G34 Table 34-2 (Stanford criteria) read wrongly from OCR and was only right from the crop; G34 PDF p. 755 is upright, so do not rotate it. G36 PDF pp. 791 and 793 are upright but garbled in the batch OCR: re-render at 300 dpi; OCR p. 791 whole and p. 793 by column below the photomicrographs. Batch OCR misread several G36 numbers (85% pain read as 65%; mixed GCT 25–30% as 25–40%; NCDB node-positive 3% as 5%; cellular fibroma 10% as 1%). tools/ocr_linecrop.py BOOK.pdf OCR_DIR OUT.png "PAGE|REGEX" crops the OCR line matching a regex for checking. G25 (PDF pp. 585–600) OCRs poorly at 220 dpi; the 300-dpi re-render is better but its tables still need crops. Williams G25 lists haemorrhoids and rectal prolapse in the outline but barely covers them; the note flags its short sections on them as standard teaching. G26: PDF p. 610 (book p. 583) is upright although its batch OCR is garbled; never rotate it. Run tesseract with OMP_THREAD_LIMIT=1 and at most 4 jobs at once: 26 parallel jobs pushed the load above 50 and produced nothing. Batch OCR misread G26 numbers (cure 75–100% read as 74–100%; diverticulum pain 48% as 46%; incontinence 35–60% as 39–60%). Batch OCR misread G16 numbers too (hCG peak 100,000 read as 1,000; testosterone 25% ovary read as 35%); Table 16-9 and Figure 16-22 were read from crops (PDF pp. 394 and 390). G39 batch OCR misread several numbers (anaesthesia >3 h read as 9 h; >20 pack-years as 2; VTE recurrence 40–50% as 10–50%; 3 months of warfarin as 4); all G39 numbers in the note were crop-checked.
  G37 method note: where the OCR of a number was doubtful (confidence <70 in the .tsv), the page was rendered
  at 220 dpi and the line cropped and read (scratchpad scripts/multicrop.py). This corrected 4 figures
  (lung metastases 80% not 90%; ectopic mole 1.5 per million; MTX resistance 19–33%; GOG 174 n = 215).
  G30 adds post-book evidence (GOG 263 published 2025: no gain from cisplatin for Sedlis risk; LACC final 2024;
  KEYNOTE-826; tisotumab vedotin) inside the note, beside the existing 2024 cervical-trials update.

## 2026-12-16 — Session 1, part 2 (front end, docs, prediction backtest)

Done
- Front end rebuilt for both books and both tracks: Today (onboarding + time-boxed session),
  Learn (114 modules), Cards (FSRS-6), Practice (FSRS for essays, outline drill, topic filter),
  High-yield, Updates, Plan (settings, split, timeline, weekly list, backup/restore), glossary for
  module ids, chapters.html redirect, feedback dialog, footer backup, search over notes/topics/updates.
- Tests: `tests/fsrs.test.js`, `tests/planner.test.js`, `tests/smoke.js` (Playwright, desktop and phone,
  all pages, console errors, onboarding → plan flow, sideways scroll on phone). All pass.
- Docs: CONTENT-GUIDE, PREDICTION, SRS, FEEDBACK, ROADMAP; README; DECISIONS D-043 to D-064;
  GitHub issue form `.github/ISSUE_TEMPLATE/content-feedback.yml`.
- `tools/backtest_prediction.py`: rolling-origin backtest of the prediction.

Learned
- **Past DNB topics do not predict the next session's topics better than the syllabus does**
  (90 held-out questions, 2022–2025; uniform log score −3.957 vs −4.203 for α = 12). Topic repetition
  within a paper is at chance (31.1% vs 32.2%). α raised to 48; the High-yield page now says how
  reliable it is (D-044, docs/PREDICTION.md). Full coverage is the right strategy.
- Williams Gynecology 4e is © 2020 (copyright page), even though the PDF's file name says 2022.

## 2026-12-16 — Session 1 (rebuild for two books and two tracks)

Owner's brief (verbatim summary in DECISIONS A): cover Williams Obstetrics 26e and Williams Gynecology 4e
completely, DGO (2 y) and DNB (3 y) in parallel, entry at any point, flashcards + spaced repetition,
time-poor residents, PYQ-based prediction, guideline updates, easy feedback, everything documented.

Done
- Williams Gynecology 4e PDF is a scan with no text layer; pages after 1325 are an unrelated book
  appended to the file. OCR'd pages 1-1325 with Tesseract (tools/ocr_book.py); OCR text is NOT committed.
- Chapter starts for all 46 Gyn chapters located from chapter-opener pages (PDF page = printed + 27);
  hand-cleaned outline in content/books/gyn/outline.txt (level-1 and level-2 headings).
- Obstetrics data moved to content/books/obs/.
- Topic taxonomy (145 topics), curriculum order, PYQ corpus (151 items after merging the bank),
  site.json, FSRS-6 scheduler + tests.
- New tools/build.py: modules for both books, notes with card-id write-back, questions linked to
  topics, corpus merge and de-duplication, paper-stratified prediction, updates feed, search index,
  docs/COVERAGE.md, pages, service worker.
- Existing 64 questions tagged with topic ids and Gyn chapter references.

Learned
- natboard.edu.in sits behind a Cloudflare challenge; automated download is not possible from the
  build environment (and must not be attempted). Past papers were traced through indexed copies; the
  owner can download PDFs by hand and run tools/import_nbems_paper.py.
- The corpus samples papers unevenly, so the prediction is stratified by paper (docs/PREDICTION.md).
- DGO data are thin (22 items, none yet for DGO Paper 2); DGO estimates lean on the DNB prior.

Automation
- A scheduled check-in (every 2 h) resumes this work if a usage limit interrupts it; delete it once
  the rebuild is finished (list_triggers / delete_trigger; name "Resume obg-prep rebuild after limit pause").
