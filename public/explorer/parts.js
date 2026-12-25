// HCSA facility explorer: what each part is, the decision behind it, and where it is recorded.
// Every number is taken from the project's dated notes and the verified baseline (11 Dec 2026, round 19 of 18 Dec).
// status: decided | proposal | concept | open.  `open` lists what is still unverified or undecided.
// The status says where the decision stands. How firmly the geometry is drawn is a separate thing, and comes from
// the model file part by part (see DRAWN at the end).
export const PARTS = {
  shell: {
    name: 'Pressure shell',
    group: 'Structure',
    status: 'decided',
    what: 'A truncated icosahedron of 32 bolted panels: 20 glazed hexagons and 12 solid pentagons, joined along 90 seams that meet at 60 corners.',
    facts: [['Edge', '2.25 m'], ['Across the corners', '11.151 m'], ['Outer area', '367.6 m²'], ['Outer volume', '629.8 m³'], ['Cabin air', '81 kPa, 26 % O₂'], ['Design pressure', '12.3 psia (0.837 atm)'], ['Proof / ultimate', '1.255 / 1.674 atm'], ['Hatch open to the host', '15.2 psia, a fault case with no factor'], ['Facility mass, a planning estimate', '84.1 t basic, 101.9 t with growth allowance, 113.3 t at launch; each includes a second pressure pane that is not drawn'], ['Open to view, seen square-on', '53.6 % of a hexagon, 38.3 % of the shell']],
    decision: 'Every hexagon is the same part and every pentagon is the same part, so one design, one test campaign and one spare cover the whole shell. Joint planes are radial: each contains its edge and the shell centre, so the three planes at a corner close on one line. Factors are 2.0 at ultimate and 1.5 at proof on the design pressure, which matches NASA-STD-5001B for crewed modules. Since 11 Dec every check stacks the tightening scatter and the thermal model\'s worst temperatures on that pressure, and the hatch open to the 1 atm host is a fault case, checked on its own with no factor.',
    date: 'Geometry locked in TRUTH Appendix A. Factors confirmed by Rick, 10 Nov 2026. Load-case rule decided by Manos, 11 Dec 2026',
    source: 'TRUTH Rev F draft (5 Nov), App. A and 16.2; Verified baseline (11 Dec); Stacking note (11 Dec); Rev F mass budget (11 Dec, updated 25 Dec, not reviewed); Mass reduction plan (18 Dec, updated 25 Dec)',
    open: ['Mass: the Rev F mass budget (11 Dec, with the seat lip taken in on 25 Dec) gives 84.1 t basic, 101.9 t with growth allowance and 113.3 t at launch. It is a planning estimate and is not reviewed yet: no drawing is released, nothing has been weighed, and less than half of the basic mass is parts drawn as documented. All three figures include a second pressure pane that Rev F does not draw: 10.5 t with its seating, taken as 21 mm glass, because NASA-STD-5018 asks for one; Manos decided on 11 Dec that it goes in. Rev F as drawn, with one pane, is 73.6 t basic, a figure for comparison only. The growth allowance is 21 %, taken at the top of the ANSI/AIAA S-120A ranges. The launch figure adds cradles and restraints at 10 % of the basic mass, which is an assumption, since no cradle is designed.', 'On that estimate one launch of a Starship at its 100 t design figure, which has not been demonstrated, is 13.3 t short. Two launches carry the mass, but they mean two half loads joined in orbit, and no assembly sequence or cradle is designed. On 11 Dec Manos decided that the mass is to be cut; where the cuts come from, and the launch plan, are open. A plan of 18 Dec, updated on 25 Dec, ranks sixteen possible changes, one since withdrawn; only the seat lip is decided, and it is in the budget. By the plan\'s estimates the eleven changes it recommends, none of them adopted, would take 12.2 t off and still leave a single launch rated red: a margin of +4.3 % where green needs more than 15 %.', 'The open share is a share of area in the solid model of 25 Dec, counted square-on to each panel; with the 56.6 mm seat lip drawn before 18 Dec it was 53.2 %. It is not a share of light: the solar, tint and shade layers lie over it, and with the solar layer on, the tint clear and both pressure panes the glass is estimated to pass about 13 % of visible light (life support report, updated 25 Dec, not reviewed). The 60.9 % in the design record counts the frame as a straight band, and the Rev F frame leans.', 'The load-case rule decided on 11 Dec is not in TRUTH yet. It holds only if the cabin can never see the host\'s pressure, so it needs a second, independent relief valve, and the host station has to agree to a hatch that stays shut. If the host does not agree, 15.2 psia becomes the design pressure and the decision is open again.']
  },
  frame: {
    name: 'Edge frame',
    group: 'Structure',
    status: 'decided',
    what: 'The perimeter of every panel. Its 20 mm web lies on the radial joint plane and is the seam face that bolts to the neighbouring panel. Frame members run 1,790 mm between the corner blocks.',
    facts: [['Depth', '180 mm'], ['Web', '20 mm'], ['Material', '6061-T6 in the analysis; flight alloy open'], ['Lean, hexagon / pentagon', '20.9° / 16.5°'], ['Joint face length', '192.7 / 187.7 mm'], ['Bow from pressure alone', '0.22 to 0.58 mm'], ['Fully stacked at design pressure', '0.35 to 0.78 mm of 1.0 allowed'], ['Hatch open, a fault case', '0.40 to 0.92 mm'], ['Stress from pressure alone', '48 to 68 MPa of 145 allowed'], ['Seat lip, hexagon and pentagon', '50 mm beyond the web'], ['Edge panes bear on the lip', '40.0 mm, about 37.5 after a 2.5 mm tolerance stack (assumed)']],
    decision: 'Depth set at 180 mm, the same depth as the secondary rib, so the pressure pane can rest on the rib flange. 140 and 160 mm were the earlier candidates. On 18 Dec Manos set the hexagon seat lip at 50 mm, the same as the pentagon\'s, with the edge of the pane where it was drawn: the edge panes bear 40 mm on it, twice the project\'s 20 mm rule, and the hexagon frames are about 37 kg lighter in all.',
    date: 'Decided by Manos, 5 Nov 2026; seat lip 18 Dec 2026',
    source: 'TRUTH Rev F draft, App. A and 10.4; Upgrade pass (9 Nov); Recheck of 27 Nov; Verified baseline (11 Dec, 3.12 of 18 Dec); Stacking note (11 Dec); Seat lip study (12 and 18 Dec); Rev F model (25 Dec)',
    open: ['Each figure is a range because the joints where the secondary ribs end on the frames and main ribs are not designed. The larger bow is with those joints rigid, as the station model has them; the smaller is with them as pins (runs of 11 Dec).', 'Under the load-case rule decided on 11 Dec the bow is checked at the design pressure with the thermal model\'s worst temperatures on top: 30 K across the facility and the pentagon 6 K colder than its hexagons, which is the direction that adds to the bow (runs of 11 Dec). The 1.0 mm limit is our own line. The old ± 120 °C band, which gave 0.90 mm and 1.03 mm with the hatch open, now belongs to the unpressurised case only.', 'The alloy that flies is not decided. Every check uses 6061-T6; the parameter file names 2219-T851 for flight, and a note of 9 Nov proposes 7050-T7451.', 'The bow and stress figures are from the station model with the 56.6 mm lip. The 50 mm lip was run on 18 Dec (24 station runs): the bow is the same with rigid joints and 1.3 to 1.4 % larger with pins, the frame stress changes by -0.8 to +2.8 %, and no verdict changes.', 'The Rev F parameter file (seat_lip_hex) and sheet RF-05 still give the hexagon lip as 56.6 mm and have to follow the decision of 18 Dec. This model has the 50 mm lip.']
  },
  mainrib: {
    name: 'Main rib (option B)',
    group: 'Structure',
    status: 'decided',
    what: 'Six spokes from the hub to the panel corners. They carry most of the pressure load toward the corner blocks. The cabin-side flange is two cap angles, bolted through the web after the glass is in.',
    facts: [['Section', 'I 400 × 100 × 25, web 8 mm'], ['Material', '6061-T6 in the analysis; flight alloy open'], ['Stress from pressure alone, at the corner block end', '94 to 115 MPa'], ['Fully stacked at design pressure', '102 to 123 MPa of 145 allowed'], ['Hatch open, a fault case', '124 to 150 MPa of 240 (yield)'], ['At the hub', '61 to 67 MPa'], ['Bracing', 'every rib crossing, about 562 mm']],
    decision: 'Option B replaced the 400 × 150 × 20 rib of Rev D; option A (450 × 150 × 25) is superseded. Its cabin-side flange is two angles bolted on after the glass is in. It must be braced sideways at every secondary rib crossing: braced, it has 8.4 times margin against sideways buckling; unbraced over 2.25 m it would buckle at 0.79 of ultimate.',
    date: 'Decided by Manos, 4 Nov 2026',
    source: 'Decision (4 Nov); TRUTH Rev F draft, App. A and 10.4; Verified baseline (11 Dec); Stacking note (11 Dec)',
    open: ['Each stress is a range because the joints where the secondary ribs end on the main ribs and frames are not designed. The lower value has them rigid, as the station model does; the higher has them as pins (runs of 11 Dec). The real joints lie between.', 'Since the decision of 11 Dec the open hatch is a fault case. It carries no factor, so the 124 to 150 MPa there is held to the 240 MPa yield strength and not to 145. That holds only with a second relief valve and a hatch the host agrees to keep shut.', 'If the rib is extruded and not machined from plate, its allowable is 131 MPa, not 145. The product form is not decided.', 'Stresses are from the 27 Nov station model with shear deformation; TRUTH 9.5 still carries the older 103 and 120 MPa. The stacked values are runs of 11 Dec with 30 K across the facility and the pentagon 12 K warmer than its hexagons, which is the direction that loads the rib.', 'The joint of the rib to its corner block is not designed. The stress quoted is the value at that end, where the rib\'s loads are largest, and the models have the rib built rigidly into the block. If that end could carry no bending, the design would fail, so the joint has to carry it.', 'Flange bolts: over the allowable as drawn. The cap angle bolts (3/8-24 at 90 mm pitch) were sized in October for an earlier rib, with the web thickened to 14.2 mm along the bolt line. In the 8 mm web that Rev F draws, the worst bolt carries 19 to 29 kN at design pressure against 16.6 kN allowed. That allowable rests on a bearing value of 217.5 MPa for 6061-T6, read from the handbook table on 11 Dec and proposed for the project, not yet accepted. On the handbook\'s value for dry bolts it is 18.5 kN, and the bolt is still over. With a 14.2 mm band the bolts pass, so the web band and the bolt pitch have to be redrawn.']
  },
  secrib: {
    name: 'Secondary ribs',
    group: 'Structure',
    status: 'decided',
    what: 'The k 4 grid inside each triangle of the panel: every triangle is split into 16 cells on a 562.5 mm pitch. Where the ribs land on the seam, the hardpoints sit.',
    facts: [['Section', 'I 180 × 60 × 10, web 5 mm'], ['Make', 'custom extrusion'], ['Grid', 'k 4, 562.5 mm pitch'], ['Flange floor', '58.2 mm, for the 20 mm glass bite'], ['Stress from pressure alone', '61 to 88 MPa'], ['Fully stacked at design pressure', '65 to 92 MPa of 131 allowed (extrusion)']],
    decision: 'The thin rib opens more of each hexagon to view. Its 60 mm flange is the floor set by the 20 mm glass bite rule. It supersedes the AA I 6 × 4.03 chosen on 25 Oct.',
    date: 'Decided by Manos, 2 Nov 2026',
    source: 'How thin the ribs can go (2 Nov); TRUTH Rev F draft, App. A; Verified baseline and stacking note (11 Dec)',
    open: ['The secondary ribs end at 54 places in a hexagon. The 18 six-way nodes have a designed joint. The 18 on the main ribs and the 18 on the frames have none; the shear tabs drawn at the main ribs are schematic and are not in the parts list.', 'The station model joins every one of those ends rigidly. Run with pins there, the main rib rises from 94 to 115 MPa, the load through a corner from 221 to 261 kN, and the frame bow falls from 0.58 to 0.22 mm (runs of 11 Dec). So those figures are ranges until the joints are designed.', '6061-T6 extrusions have a lower minimum strength than plate (262 against 290 MPa), which makes the allowable 131 MPa; the product form of each member is still to be fixed.']
  },
  hub: {
    name: 'Hub',
    group: 'Structure',
    status: 'proposal',
    what: 'The centre of the panel, where the main ribs meet. A machined star takes each rib web in a fork, and a star plate on each side splices the rib flanges.',
    facts: [['Core', '160 mm, six forks (five on a pentagon)'], ['Star plates', 'two, 25 mm, arms 100 mm wide'], ['Material', '2219, machined'], ['Bolts', '1/2-20 A286, 28 per rib end, 168 per hub'], ['Sized for', '1 atm at factor 2.0 (2 Nov, before the cabin went to 0.8 atm)']],
    decision: 'Sized on 2 Nov from the main rib end loads at the hub: ten bolts in each 25 mm flange and eight in the 8 mm web. It is the design recommended that day and carried in the Rev F parts library.',
    date: 'Rib joints, 2 Nov 2026',
    source: 'Rib joints (2 Nov); Rev F parts library (P-05, P-05A); Rev F model notes (11 Dec)',
    open: ['The star plate in the parts library has no slot for the rib web and would cut through it. The model draws the arms slotted, which is an inference that needs a decision.', 'On the docking pentagon a hatch ring takes the place of the hub. It is a concept and is not sized.']
  },
  node: {
    name: 'Star-plate node',
    group: 'Structure',
    status: 'proposal',
    what: 'The joint where six secondary ribs cross. Two star plates splice the rib flanges, one on the space side and one inside the section, and a machined core takes each rib web in a fork.',
    facts: [['Star plates', '12 mm 7075-T7351, six arms 60 mm wide'], ['Web core', 'machined 7075, about 90 mm across'], ['Bolts', '5/16-24 A286, close-tolerance, 18 per rib end'], ['Six-way nodes', '18 per hexagon, 360 in the hexagons'], ['Bolts in the whole grid', 'about 78,000']],
    decision: 'The bolted grid was recommended on 2 Nov over machining each hexagon as six one-piece sectors: it was estimated at about a third of the cost, a damaged rib segment is one part to replace, and the node can be made and tested first. The machined sector stays as the flight alternative, and the question is with Marco.',
    date: 'Recommended 2 Nov 2026',
    source: 'Rib joints (2 Nov); Rev F parts library (P-02, P-03); Rev F model notes (11 Dec)',
    open: ['Node stiffness against a continuous rib. The shell model assumes continuous ribs, so a test of one six-way node, or a model with the bolt stiffness in it, is owed.', 'Fatigue of the bolted joints under the pressure and thermal cycles, which sets a preload and a torque for every bolt.', 'The space-side star plate is 12 mm thick and stands through the plane given to the L6 shade, 2 to 5 mm outboard of the rib face. Found while drawing this model, 11 Dec.']
  },
  brace: {
    name: 'Main rib braces',
    group: 'Structure',
    status: 'proposal',
    what: 'A pair of stepped plates wherever secondary ribs cross a main rib. They hold the main rib\'s cabin-side flange against moving sideways.',
    facts: [['Part', 'P-11, two stepped plates, 90 mm wide'], ['Spacing', 'every rib crossing, about 562 mm'], ['Count', '18 pairs per hexagon, 15 per pentagon'], ['Braced, margin on sideways buckling', '8.4 times'], ['Unbraced over 2.25 m', 'buckles at 0.79 of ultimate']],
    decision: 'Bracing is a Rev F requirement that came with the option B main rib: its 100 mm flange would buckle sideways below ultimate load if it were left unbraced over its full length. The brace plate in the parts library is marked there as a proposal for review.',
    date: 'Requirement added in Rev F, 4–5 Nov 2026',
    source: 'TRUTH Rev F draft, 10.4 and open item 6; Rev F parts library (P-11); Rev F model notes (11 Dec)',
    open: ['The brace detail at the star-plate node is still to be drawn on sheets RE-05 and RE-06.']
  },
  L7: {
    name: 'L7 pressure pane',
    group: 'Glass',
    status: 'decided',
    what: 'The thick glass that holds the air in. It rests on the cabin face of the rib flanges, so pressure presses it onto its seat; light clamps only carry its weight and seat its butyl.',
    facts: [['Glass', 'BOROFLOAT 33'], ['Thickness', '21 mm'], ['Cell', '531 mm triangle, 5.50 kg with its corners cut'], ['Count', '96 per hexagon, 1,920 in all'], ['Stress at design pressure', 'about 7.5 MPa (estimate at real size)'], ['Upper value, station model', '8.4 MPa, 8.8 with the temperature band'], ['Closed form, pane on rigid seats', '6.1 MPa'], ['Weibull m needed', '7.0 ours / 7.7 NASA-style']],
    decision: '21 mm instead of 22 mm because 21 mm is SCHOTT\'s standard thickness in the 1,700 × 1,300 mm sheet; 22 mm would need container loads. The 35 MPa allowable is withdrawn until our own bar tests measure the strength. 708 mm cells stay the upside and 425 mm the fallback.',
    date: 'Decided by Manos, 5 Nov 2026 (cell size 23 Oct)',
    source: 'Glass at 21 mm (4 Nov); Decisions and updates (5 Nov); Verified baseline (11 Dec); Engineering analysis report (11 Dec); Rev F mass budget (11 Dec, not reviewed)',
    open: ['Glass strength is not known: nobody has measured the Weibull m for this glass. SCHOTT publishes only 25 MPa (5 % fractile, abraded). The bar tests (T0, 30 or more bars per condition) settle it.', 'The standard for the glass of a crewed module is NASA-STD-5018: a factor of 3.0 at the start of life and 1.4 at the end, a proof test of both faces of every pane, and a redundant pressure pane in every window. The Rev F drawings and this model have one pressure pane. On 11 Dec Manos decided that a second goes in and that the glass follows the standard. It is not drawn yet: glass or acrylic, its seat and its seal are open, and the choice of material waits on the bar tests. The mass budget of 11 Dec carries it as a placeholder: 10.5 t with its seating as 21 mm glass. Cast acrylic of about 27 mm would be about 3.0 t lighter, which is a hypothesis: it has not been run at this pane size.', 'The 8.4 to 8.8 MPa in the record is an upper value: the station model has the pane at the 562.5 mm grid size, on flexing ribs. The station rerun is to mesh the real 531 mm pane.', 'In the solid model 48 of the 96 panes in a hexagon are cut back where they meet a frame, the hub or a corner block. No Rev F document gives their outline, seat or seal, so the model infers them, and their stress has not been checked.']
  },
  clamp: {
    name: 'Pane clamps',
    group: 'Glass',
    status: 'proposal',
    what: 'Light clamps on the cabin side that hold each pressure pane on its seat. They never carry pressure. Drawn here as the corner clamp: one plate at each rib node, bearing on the corners of the panes round it.',
    facts: [['Corner clamp', 'P-08, one at each node'], ['Other form on record', 'clamp bar, a station every 140.6 mm'], ['Carry', 'pane weight, launch inertia, seal seating']],
    decision: 'Two forms are on record: a clamp at each node, and a bar with a station every quarter of the rib grid, so each pane edge gets three clamps between its ends. Neither is decided. The clamp force comes from tightening; the pane-at-launch model (PR1, 6 Nov) held.',
    date: 'Proposal, 24 Oct 2026; PR1 run 6 Nov',
    source: 'Rev E sizing (24 Oct); Pane at launch PR1 (6 Nov); Rev F parts library (P-08); Rev F model notes (11 Dec)',
    open: ['The corner clamp is listed at 100 mm across flats and misses the glass by 12 to 20 mm: the pane corners are cut back, so the glass starts 70 mm from the node centre. It would need about 180 mm, and the model draws 190 mm. The size needs a decision.', 'The clamp itself is not designed; launch vibration sets its squeeze.', 'Pack the panels face up, or rate the clamps for 6 g.']
  },
  L1: {
    name: 'L1 outer pane',
    group: 'Glass',
    status: 'decided',
    what: 'The outermost glass, facing space. It is replaceable from outside. The gap behind it is vented, so it carries no pressure.',
    facts: [['Glass', 'fused silica'], ['Thickness', '6 mm'], ['Position', '31 to 37 mm outboard of the rib face']],
    decision: 'In the restack the outer layers sit outboard of the outer rib flanges and go in from space, which is what lets L1 be changed from outside.',
    date: 'Restack answered by FEA 24 Oct; carried on the Rev F sheets',
    source: 'Glass access and seam shear (24 Oct); Open questions register (4 Nov), Q78',
    open: ['Debris and micrometeoroid impact on the outer layers has not been analysed.']
  },
  L4: {
    name: 'L4 solar layer',
    group: 'Glass',
    status: 'concept',
    what: 'A thin glass substrate carrying semi-transparent solar cells.',
    facts: [['Substrate', '3.3 mm BOROFLOAT'], ['Coating', 'concept stage'], ['Light through the whole stack', 'about 13 % with it, 45 % without (estimate, tint clear, both pressure panes)']],
    decision: 'Kept in the stack as a concept; no cell product is chosen. On 18 Dec Manos decided that the solar power layer stays in the glass panel.',
    date: 'Master Document, 27 Oct 2026; kept by Manos, 18 Dec 2026',
    source: 'HCSA Master Document (27 Oct), Section 8; Life support report (11 Dec, updated 25 Dec, not reviewed); Solar layer and still decision (18 Dec)',
    open: ['Whether every cell carries the solar layer, or the best viewing cells are left clear, is still open: the decision of 18 Dec kept the layer, not its coverage. From the project\'s own layer figures (the four clear panes, with both pressure panes, 74 %; solar layer 30 %; tint 60 % at its clearest) the life support report, updated on 25 Dec, estimates that the stack then passes about 13 % of visible light, about as dark as ordinary sunglasses. The sunlit Earth stays bright through that; the night side and the stars are about seven and a half times dimmer.', 'This explorer draws the view through the glass clearer than that estimate.']
  },
  L5: {
    name: 'L5 tint layer',
    group: 'Glass',
    status: 'concept',
    what: 'An electrochromic glass layer that can darken to cut glare and heat.',
    facts: [['Substrate', '3.3 mm BOROFLOAT'], ['Coating', 'concept stage'], ['Light through the whole stack', 'about 13 % tint clear, 1.1 % tint dark (estimate, both pressure panes)']],
    decision: 'Kept in the stack as a concept; no coating is chosen.',
    date: 'Master Document, 27 Oct 2026',
    source: 'HCSA Master Document (27 Oct), Section 8; Life support report (11 Dec, updated 25 Dec, not reviewed)',
    open: ['No coating is chosen. The light figures are an estimate from the project\'s own layer figures with the solar layer on (life support report, 11 Dec), not a measurement, and they are not reviewed.']
  },
  L6: {
    name: 'L6 shade',
    group: 'Glass',
    status: 'proposal',
    what: 'One shade per glass cell, in a plane with no rib webs, so a single window can be closed.',
    facts: [['Arrangement', 'one shade per cell'], ['Position', '2 to 5 mm outboard of the rib face'], ['Drawn here', '448 mm, the size that fits between the star plates']],
    decision: 'Answered from published sources on 24 Oct: one shade per cell. Where the shade parks is still for its owner to decide.',
    date: 'Q81, 24 Oct 2026',
    source: 'Third seal, seam bolt, corner block stock and shutter (24 Oct); Glass access (24 Oct)',
    open: ['Shade mechanism and parking position.', 'The stack gives the shade a plane but no outline. The 12 mm star plates on the space side of every rib crossing stand through that plane, so the shade has to be cut to clear them, or its plane has to move. Found while drawing this model, 11 Dec.']
  },
  seal: {
    name: 'Seam seals',
    group: 'Joint',
    status: 'decided',
    what: 'Two lines of butyl cord 14 mm apart on each seam face, with a cured RTV bead as the third seal. Drawn here as on the Rev F seam section.',
    facts: [['Cord', 'Parker BA500 butyl, 5.33 mm'], ['Seal lines', 'z′ 18 and 32 mm; RTV at 42'], ['Gland', '7.1 × 4.0 mm, 25 % squeeze'], ['Third seal', 'RTV566, cured on the ground'], ['Seal gap limit', '0.11 mm'], ['Seal requirement', '1.93 atm']],
    decision: 'Butyl replaced the fluorosilicone gaskets on 23 Oct, and Manos confirmed on 10 Dec that the old fluorosilicone line is retired. Gland decided 5 Nov.',
    date: 'Butyl 23 Oct; gland 5 Nov; confirmed 10 Dec 2026',
    source: 'TRUTH Rev F draft, App. A and 10.2; Verified baseline (11 Dec)',
    open: ['Loop corners: Parker wants an inside radius of 16 mm or more and the racetrack ends are R4.3 as drawn. Moving the bolt row failed the seam test, so the corner is to be solved at the corner block.', 'The cold seam run (D6) was done with fluorosilicone and has not been rerun with butyl.']
  },
  bolt: {
    name: 'Seam bolts',
    group: 'Joint',
    status: 'decided',
    what: 'One row of bolts through the two frame webs of every seam, in four bays of 3, 5, 5 and 3 between the corner blocks and the hardpoints. Their job is to clamp the seals, not to act as a fuse.',
    facts: [['Bolt', 'NAS6705U27, A286 160 ksi, 5/16-24'], ['Nut', 'Howmet KFN670'], ['Preload in the models', '4 kN'], ['Row', 'z′ 58 mm, 75 mm pitch'], ['Count', '16 per seam, 1,440 in all'], ['Pull the seal must hold', '2.67 kN per bolt (1.93 atm, pentagons 15 K warmer)'], ['Limit in the seam models', '3.75 kN (run of 5 Nov), 3.18 kN (run of 15 Nov)']],
    decision: 'The row stays at z′ 58: at z′ 70 the seal gap reached the limit. NAS9306C-06 was withdrawn because it is a blind fastener, and Manos confirmed on 10 Dec that the old locked line is retired.',
    date: 'Decided by Manos, 5 Nov 2026; confirmed 10 Dec',
    source: 'Decisions and updates (5 Nov); Rev E sizing (24 Oct); Verified baseline (11 Dec); Ansys test report (11 Dec)',
    open: ['The torque that gives 4 kN is not settled. The nut is self-locking and its running torque is not counted yet, so the 6.4 N·m in the test plan could give anything from no preload to about 6 kN. A tightening trial settles it.', 'Parts memo: the tension rating reads 45.5 kN in TRUTH and 41.3 kN by hand check; take the number from the NAS sheet.', 'The two seam models hold the slice differently and disagree on the limit. Seam test T1 is to show which is right.']
  },
  hardpoint: {
    name: 'Hardpoint fittings',
    group: 'Joint',
    status: 'open',
    what: 'Pinned fittings where the secondary ribs land on the seam, three per seam: a titanium lug through both frame webs in a two-cheek clevis, with three 40 mm pins. Drawn as a placeholder, not as a designed part.',
    facts: [['Per seam', '3, at 562.5, 1,125 and 1,687.5 mm'], ['In all', '270'], ['Depth, moved', '46 to 106 mm'], ['Load each', '72 to 97 kN (station model, runs of 11 Dec)'], ['Load in the fitting runs', '91 kN (station model, 4 Nov)']],
    decision: 'As drawn the fitting sat 64 mm deeper than the line of pull, so the frames hinged about it and the seal opened at 0.2 to 0.5 atm. Moving it onto the line of pull was agreed by Rick on 10 Nov.',
    date: 'HP1 runs 6–7 Nov; position agreed 10 Nov 2026',
    source: 'The hardpoint seal HP1 (6–7 Nov); Upgrade pass (9 Nov); Verified baseline (11 Dec); Ansys test report (11 Dec)',
    open: ['The fitting is not a part yet: it does not fit the 180 mm frame, its pins cannot be installed, and nothing fastens it to the frame. It carries about half of every seam\'s load, so the corner loads wait on its redesign.', 'The model keeps the decided position and layout and shrinks the body to stay inside the 180 mm frame, which the documented fitting does not do.', 'The load is a range because the joints where the secondary ribs end on the frames are not designed: 97 kN with them rigid, 72 kN with them as pins. Two secondary ribs land on each hardpoint, and the fitting as drawn in the library runs into them.', 'The seal beside the hardpoint passed by 1 % at 91 kN and has not been rerun at the load the station model gives now.']
  },
  block: {
    name: 'Corner block',
    group: 'Joint',
    status: 'decided',
    what: 'An angle-shaped block in each panel corner, swept along the leaning vertex line. The three blocks at a corner are pulled together across each joint face by Inconel ties, and the main rib lands on it.',
    facts: [['Legs', '230 mm long, 50 mm thick'], ['Depth', '400 mm'], ['Mass', '22.9 kg hexagon, 21.6 kg pentagon'], ['Count', '180 blocks in 60 nodes'], ['Node mass', '80.2 kg']],
    decision: 'Rebuilt on 9 Nov with its real leaning joint faces: two hexagon blocks and one pentagon block at a real vertex share no volume, and all 12 tie holes and 6 dowel holes meet on axis. On 11 Dec Manos kept the aluminium block, on the condition that the corner is run again once the rib joints are designed.',
    date: 'Node fits as of 9 Nov 2026; aluminium block kept by Manos, 11 Dec 2026',
    source: 'Upgrade pass on the Rev F package (9 Nov); Verified baseline (11 Dec); Stacking note (11 Dec)',
    open: ['Alloy not decided (2219 or 7050 proposed). The block stress at proof, 236 MPa, is at the yield of 6061-T6. It was read at the earlier 198 kN preload and has not been read at 180 kN.', 'No stress limit set for the block.', 'The joint of the main rib to the block is not designed. The block has a pocket for the rib and no fastener, and the corner models have the rib bonded into the block. The frame\'s end on the block is not drawn either.']
  },
  tie: {
    name: 'Corner ties',
    group: 'Joint',
    status: 'decided',
    what: 'Four 7/8-14 Inconel 718 ties across each joint face of every corner, preloaded so the faces stay shut at proof pressure. They join the three blocks to each other, not a rib to its block. Drawn at the buildable positions.',
    facts: [['Preload', '180 kN (53 % of yield)'], ['Count', '12 per corner, 720 in all'], ['Columns', '130 and 186 mm from the vertex line'], ['Cabin case at proof', '198.9 kN, faces open 0.57 mm'], ['Fully stacked, cabin case at proof', 'about 218 to 226 kN and 0.65 mm (estimate)'], ['Hatch open at proof, kept for the record', '212.0 kN, 0.77 mm'], ['Our limits', '227 kN and 0.8 mm'], ['Nut', 'multi-jackbolt tensioner class, proposed, not decided']],
    decision: 'Lowered from 198 to 180 kN after the 14–17 Nov corner runs; 170 and 190 kN also pass, so 180 holds with 10 kN either way. Not below: at 160 kN the faces open 0.81 mm with the hatch open. A tightening tolerance of ± 5 % is proposed. On 11 Dec Manos kept 180 kN and the aluminium corner, on the condition that the corner is run again once the rib joints are designed.',
    date: 'Decided by Manos, 17 Nov 2026; kept on 11 Dec 2026',
    source: 'Corner ties at 180 kN (17 Nov); Corner runs of 18 Nov; Tolerance runs of 27–28 Nov; Verified baseline (11 Dec); Stacking note (11 Dec)',
    open: ['Tie positions: the buildable block needs the columns at 130 and 186 mm, but every corner run so far has them at 87 and 143 mm. The rerun is owed.', 'The 0.8 mm and 227 kN limits are our own lines. The corner model has one mesh comparison, at 1 atm only, and none at proof, where the margins are a few hundredths of a millimetre. So the pass is provisional.', 'The fully stacked values are estimates added up from the corner runs, not runs: every tie at its lowest for the opening, one tie 10 % high for the load, and the upper end of the load with the corner 15 K warmer than when it was tightened. Since 11 Dec the open hatch is a fault case with no factor, so its run at proof is no longer a requirement. Three corner runs that would confirm the estimates are owed.', 'The corner runs took their load from a station model with rigid rib joints. With the undesigned secondary rib ends as pins, about 11 % more load reaches the corner. By estimate the faces then open about 0.75 mm and the worst tie is at its limit: about 224 kN of 227, or 228 to 232 kN with the corner 15 K warmer than when it was tightened. So the pass waits on the rib joint design, and the decision of 11 Dec is conditional on that rerun.', 'The ± 5 % tolerance is our assumption. NASA-STD-5020 rates measured stretch at ± 10 % and takes 5 % more for relaxation, and temperature after tightening moves a tie by an estimated 0.3 to 0.6 kN per kelvin. None of this is in the corner runs yet.', 'The 300 mm tie stud in the parts library touches the cap angle of the pentagon main rib. The model draws it 250 mm long; the length needs a decision.']
  },
  pentplate: {
    name: 'Pentagon panel',
    group: 'Structure',
    status: 'proposal',
    what: 'A solid aluminium panel on the same rib grid as the hexagons, closed by five plates where a hexagon has glass. Inside it is a greenhouse or a service panel connected to the mast.',
    facts: [['Face', '8.71 m²'], ['Glass', 'none'], ['Closure plates', 'PL-01, 10 mm 6061, five per pentagon'], ['Roles', 'greenhouse, service, solar, shield']],
    decision: 'Manos set the roles on 25 Oct: every pentagon but the docking one is the same part. TRUTH Rev D still has three builds, so this is a proposal until TRUTH follows.',
    date: 'Proposed by Manos, 25 Oct 2026',
    source: 'What the pentagons do (25 Oct); Rev F parts library (PL-01); Rev F model notes (11 Dec)',
    open: ['What sits where on the outer face (array, stowed shield, thrusters if any).', 'Which side of the ribs the closure plates go on (Q57). The model draws them on the pane seat.', 'The closure plate in the parts library is cut 10 mm from the edge line, which crosses the leaning joint plane. The model cuts it 66 mm in, clear of the frame web.', 'A pentagon colder than its hexagons opens the corner and adds to the frame bow; a warmer one raises the main rib stress. As designed, the thermal model puts a pentagon at most 0.3 K colder, and 11 to 13 K warmer where greenhouse heat is boxed in (re-run of 11 Dec).']
  },
  solar: {
    name: 'Pentagon solar array',
    group: 'Exterior',
    status: 'proposal',
    what: 'A solar array on the outer face of the pentagon, standing off the structure on an insulating blanket. Drawn as a concept: blanket, standoffs, substrate and cells.',
    facts: [['Stand-off', 'required'], ['Why', 'about 38–39 kN more on each corner per 10 K']],
    decision: 'An array bolted straight onto a pentagon could heat it far above the glass hexagons and overload the hexagon-to-pentagon corners, so it must stand off on a blanket. Size and layout are not set.',
    date: '25 Oct 2026; orbital thermal model 1 Nov',
    source: 'What the pentagons do (25 Oct); Orbital thermal model (1 Nov)',
    open: ['Array area, and whether the deployed shield shades it.']
  },
  shield: {
    name: 'Inflatable shield',
    group: 'Exterior',
    status: 'concept',
    what: 'A shield that stows flat on the outer face of a pentagon and inflates outward. Drawn here as its stowed pack only.',
    facts: [['Stowed', '50 to 80 mm deep (TRUTH Rev D)'], ['Deployed', '0.3 to 0.5 m out (TRUTH Rev D)'], ['Where', 'every pentagon in the 25 Oct proposal, three in TRUTH Rev D']],
    decision: 'Manos gave the shield three jobs on 25 Oct: cut the ultraviolet, stop heavy micrometeoroid strikes, and act as a balloon for repairs. As a light enclosure that only holds its shape, a balloon over a hexagon pulls about 39 kN at 3 kPa. Held at cabin pressure it would be a second pressure vessel, on frames and corners that are not designed for one.',
    date: 'Proposed by Manos, 25 Oct 2026',
    source: 'What the pentagons do (25 Oct); TRUTH Rev D',
    open: ['Whether the repair balloon is a light enclosure or holds pressure: 1.33 MN over a hexagon at 1 atm.', 'What shares the outer face with it, and whether the deployed shield shades the array.', 'Not sized, and no material is chosen.']
  },
  dock: {
    name: 'Docking pentagon and transfer lock',
    group: 'Exterior',
    status: 'concept',
    what: 'The facility docks to a 1 atm commercial station. Visitors cross through a small transfer lock, and the hatch on the station side stays shut while the pressures differ. Drawn as a concept envelope: a hatch ring in place of the hub, a lock with a hatch at each end, and a docking ring with an 800 mm passage.',
    facts: [['Host', '1 atm commercial station'], ['Hatch', '800 mm clear'], ['Equalising orifice', '2.3 to 2.9 mm'], ['Relief valves', 'two, independent, 5 cm² or more each'], ['Crossing', 'about 15 to 20 minutes']],
    decision: 'The cabin runs at 0.8 atm, which takes about 19 % of the load off the structure, so it cannot share air with a 1 atm host. The lock is a concept and is not sized (sheet RF-04). On 11 Dec Manos decided that an open hatch is a fault case: the structure is designed for 12.3 psia and counts on the hatch staying shut and on two independent relief valves.',
    date: '0.8 atm decided 4 Nov; signed by Rick 10 Nov 2026; open hatch a fault case, decided by Manos 11 Dec 2026',
    source: 'Decision (4 Nov); TRUTH Rev F draft, 5.5.4 and 12.6; Verified baseline 3.2 and stacking note (11 Dec)',
    open: ['The station operator\'s agreement to a hatch-shut interface has not been asked for. The load-case decision of 11 Dec rests on it: without it, 15.2 psia becomes the design pressure and the decision is open again.', 'The second relief valve is decided and not in TRUTH yet. The 5 cm² for each valve is the wording proposed for TRUTH.', 'Docking loads are not analysed.']
  },
  mast: {
    name: 'Central mast',
    group: 'Interior',
    status: 'proposal',
    what: 'A column on the axis between the two service pentagons, carrying power, water, air and plants. It carries no pressure load and slides at one end, because the shell stretches.',
    facts: [['Length', '9.65 m'], ['Shipping limit', '0.86 m across'], ['Finish', 'wood, with lit algae tubes and climbing plants'], ['Grab handles', 'every 40 cm, four sides'], ['Drinks ring', 'mid-height, 12 pouches']],
    decision: 'TRUTH disagrees with itself on where the column ends; the model follows Appendix A, the two service pentagons. Climbing plants and algae tubes are a concept.',
    date: 'Interior update, 5 Nov 2026',
    source: 'TRUTH Rev F draft, Section 15; Interior update (5 Nov); What the pentagons do (25 Oct); Life support report (11 Dec, not reviewed)',
    open: ['Strut mounts for the pods, and the mass of water and algae the mast carries.', 'Climbing plants on the mast are a concept, and nothing has been grown. Daylight reaches the mast in about 15.5 bursts a day, each about 57 minutes of light and 36 of dark, and published lettuce trials say that short cycles cost growth. The hypothesis in the life support report of 11 Dec is that climbers need a low light kept on through each eclipse. A bench trial is planned.']
  },
  drinks: {
    name: 'Drinks ring',
    group: 'Interior',
    status: 'proposal',
    what: 'A ring round the mast at mid-height: a rail of 12 drink pouches, each with a valved straw and a clip, a shelf, and a water and tea point.',
    facts: [['Pouches', '12, valved straw and clip'], ['With it', 'a shelf, a water and tea point'], ['Height', 'the middle of the room']],
    decision: 'Added with the pods in the interior update of 5 Nov: drinks come in pouches with a valved straw, and every pod has a clip for one.',
    date: 'Interior update, 5 Nov 2026',
    source: 'Interior update (5 Nov)',
    open: ['Fire rating of the pouches at 26 % oxygen.', 'Life support, the water system included, is at concept level: a first sizing exists (life support report, 11 Dec), it is not reviewed, and nothing is tested.']
  },
  pod: {
    name: 'Pod',
    group: 'Interior',
    status: 'proposal',
    what: 'One of six small lattice pods round the mast, three above the middle of the room and three below, each for one or two visitors, with its mouth turned out to the windows.',
    facts: [['Size', 'about 1.6 m tall, 1.5 m wide'], ['From the axis', '1.6 m'], ['Heights', '± 1.55 m'], ['Hung on', 'two struts, which carry the amber light strip'], ['Inside', 'seat, foot bar, hand rings, light, pouch clip']],
    decision: 'The form follows Marina\'s working images of 13 Oct, made much smaller (Manos, 5 Nov). A proposal until Marina confirms shape, size and count.',
    date: 'Manos, 5 Nov 2026',
    source: 'Interior update (5 Nov); TRUTH Rev F draft, Section 15',
    open: ['Shell material and mass, and how the pods come off for launch and service.', 'Fire rating of the cushions at 26 % oxygen.']
  },
  greenhouse: {
    name: 'Greenhouse and tasting tray',
    group: 'Interior',
    status: 'decided',
    what: 'The tasting garden: one enclosed unit in each of six pentagons, under electric grow lights and behind a window. The model still draws the open planters of the interior update of 5 Nov, with a tray of six clip-in cups of greens, herbs and microgreens in front of each, two grab handles and a foot loop.',
    facts: [['Garden pentagons', '6'], ['Each unit', '2 to 4 m², enclosed, behind a window'], ['Planted in all', '12 to 24 m²'], ['Tray, as drawn', '6 clip-in cups'], ['Alcove, as drawn', 'about 0.5 m']],
    decision: 'On 18 Dec Manos chose the enclosed garden, about a quarter to a half of each pentagon, so visitors taste fresh greens while the garden\'s humidity and heat stay out of the cabin. The Rev D garden, 90 to 150 m² open to the cabin, would need 9 to 18 kW of light and would put 180 to 600 L of water a day into the cabin air; the enclosed garden needs 1.2 to 2.9 kW while lit and gives off 24 to 96 L a day (life support report, 11 Dec, not reviewed). The pentagons are solid, so all the light is electric, from the arrays and from batteries through each eclipse.',
    date: 'Decided by Manos, 18 Dec 2026 (layout from the interior update of 5 Nov)',
    source: 'Interior update (5 Nov); What the pentagons do (25 Oct); Life support report (11 Dec, not reviewed); Garden decision (18 Dec)',
    open: ['The enclosed units are not drawn yet: the model still shows the open planters and trays of 5 Nov. Each unit\'s own lights, condenser and CO₂ feed follow the life support report of 11 Dec, which is not reviewed.', 'Life support is at concept level. A first sizing at the Rev F size exists (life support report, 11 Dec); it is not reviewed or accepted, and nothing is tested. The cabin does not share air with the host, so the facility needs an air system of its own.']
  },
  service: {
    name: 'Service panels',
    group: 'Interior',
    status: 'concept',
    what: 'Flat panels with doors over the rib bays of five pentagons: the two on the mast axis and the three that carry the shield in TRUTH Rev D.',
    facts: [['On', '5 pentagons'], ['Behind the doors', 'not designed']],
    decision: 'Manos set on 25 Oct that every pentagon is also a service panel connected to the central column. The panels are drawn to show that role; nothing behind them is designed.',
    date: 'Roles 25 Oct 2026; drawn as a concept 11 Dec',
    source: 'What the pentagons do (25 Oct); Rev F model notes (11 Dec)',
    open: ['What each panel holds, and how it is reached and serviced.']
  },
  rail: {
    name: 'Handrails',
    group: 'Interior',
    status: 'proposal',
    what: 'Rails with grip sleeves every 45 cm and a soft light strip whose colour says where the rail goes.',
    facts: [['White', 'hatch to mast'], ['Amber', 'mast to each pod, along its struts'], ['Green', 'to the greenhouses'], ['Blue', 'to the window perches']],
    decision: 'No rail crosses a pod mouth. The long ropes of the spring concept are gone.',
    date: 'Interior update, 5 Nov 2026',
    source: 'Interior update (5 Nov)'
  },
  perch: {
    name: 'Window perch',
    group: 'Interior',
    status: 'proposal',
    what: 'A place to hold still at a window: a ring bar, a padded rail to lean on and a foot loop. Three face the Earth and two face the sky.',
    facts: [['Earth-facing', '3'], ['Sky-facing', '2'], ['Light strip', 'blue']],
    decision: 'Placed in the Rev F model on five hexagons round the middle of the room, three on the Earth side and two on the sky side. The real positions are for the interior team.',
    date: 'Interior update, 5 Nov 2026',
    source: 'Interior update (5 Nov); Rev F model notes (11 Dec)'
  },
  other: {
    name: 'Model part',
    group: 'Rev F model',
    status: 'open',
    what: 'A part of the Rev F model file that this explorer has no card for yet. What the model file says about it is below.',
    facts: [],
    decision: '',
    date: '',
    source: 'Rev F model (11 Dec)'
  }
};

// [date, decision, who, status]
export const DECISIONS = [
  ['23 Oct', 'Glass cells of 531 mm on the k 4 grid; butyl seals with RTV as the third seal', 'Manos', 'decided'],
  ['24 Oct', 'Restack: the pressure pane goes in from the cabin, the outer layers from space, main rib caps bolt on', 'FEA, on the Rev F sheets', 'decided'],
  ['25 Oct', 'Pentagon roles: greenhouse, service, solar and shield; one docking pentagon', 'Manos', 'proposal'],
  ['2 Nov', 'Secondary ribs I 180 × 60 × 10', 'Manos', 'decided'],
  ['2 Nov', 'Bolted star-plate rib grid recommended over machined sectors; the question is with Marco', 'Rib joints note', 'proposal'],
  ['4 Nov', 'Main rib option B, I 400 × 100 × 25', 'Manos', 'decided'],
  ['4 Nov', 'Cabin at 0.8 atm with 26 % oxygen, a module for a 1 atm commercial station through a transfer lock', 'Manos; signed by Rick 10 Nov', 'decided'],
  ['5 Nov', 'Pressure pane 21 mm BOROFLOAT 33', 'Manos', 'decided'],
  ['5 Nov', 'Frame 180 mm, gland 7.1 × 4.0 mm, bolt NAS6705U27 at 4 kN in one row at z′ 58', 'Manos', 'decided'],
  ['5 Nov', 'Interior: six small pods round the mast, handles, rails and perches', 'Manos; Marina to confirm', 'proposal'],
  ['10 Nov', 'Leak before break withdrawn; factors 2.0 and 1.5; hardpoint moves onto the line of pull', 'Rick', 'decided'],
  ['17 Nov', 'Corner tie preload 180 kN', 'Manos', 'decided'],
  ['27–28 Nov', 'Tie tightening tolerance ± 5 %', 'From the tolerance runs', 'proposal'],
  ['10 Dec', 'Old locked lines retired: the fastener is NAS6705U27 and the seals are butyl', 'Manos', 'decided'],
  ['11 Dec', 'Load cases: tolerance and temperature stack on the 12.3 psia design pressure; the open hatch is a fault case with no factor; a second relief valve; 180 kN and the aluminium corner stay until the corner is rerun', 'Manos', 'decided'],
  ['11 Dec', 'A second pressure pane goes into every window and the glass follows NASA-STD-5018; glass or acrylic, and how it is seated, are not chosen and it is not drawn yet', 'Manos', 'decided'],
  ['11 Dec', 'The mass is to be cut; where the cuts come from is not worked out yet', 'Manos', 'decided'],
  ['18 Dec', 'Seat lip 50 mm on hexagons and pentagons, with the pane edge as drawn: the edge panes bear 40 mm on it', 'Manos', 'decided'],
  ['18 Dec', 'Tasting garden: one enclosed unit of 2 to 4 m² in each of the six garden pentagons, 12 to 24 m² in all, behind a window', 'Manos', 'decided'],
  ['18 Dec', 'The solar power layer stays in the glass panel, and the passive solar still for water stays in the baseline', 'Manos', 'decided']
];

export const OPEN_ITEMS = [
  'Glass strength: no measured Weibull m; the bar tests settle it.',
  'Corner: rerun with the ties at the buildable 130 and 186 mm, with a mesh check at proof and the loads that pinned rib joints would bring.',
  'Hardpoint fitting: redesign for the 180 mm frame.',
  'Corner block alloy and stress limit; the corner seal behind the 0.8 mm limit.',
  'Seal loop corners at the corner block.',
  'The load-case rule decided on 11 Dec is not in TRUTH yet. Its corner numbers are estimates until three corner runs confirm them, and the host station has not agreed to a hatch that stays shut.',
  'Preload on the hardware: tightening torque, settling and temperature after tightening are not yet in the checks.',
  'Mass: the Rev F mass budget (11 Dec, updated 25 Dec) is a planning estimate and is not reviewed. On it a single launch does not close. Manos decided on 11 Dec that the mass is to be cut; where the cuts come from, and the launch plan, are open. A plan of 18 Dec ranks possible cuts; only the seat lip is decided, and it is in the budget.',
  'The second pressure pane that NASA-STD-5018 asks for: decided on 11 Dec, not drawn yet. Glass or acrylic, its seat and its seal are open, and the choice of material waits on the bar tests.',
  'Secondary rib ends: 36 of the 54 in a hexagon have no designed joint. Until they do, the main rib stress, the frame bow, the hardpoint load and the corner load are ranges.',
  'Main rib joints: the rib\'s end on the corner block has no designed joint, and the bolts of its cabin-side flange are over the allowable in the 8 mm web as drawn.',
  'Five more points the Rev F model had to resolve to close: pane clamp size, hub star plate, corner tie stud length, pentagon closure plate and the outline of the cut panes. The seat lip decided on 18 Dec is drawn, but the parameter file and sheet RF-05 still give 56.6 mm.',
  'The alloy that flies: every check uses 6061-T6, and the parameter file names 2219-T851.',
  'Life support is at concept level: a first sizing exists (life support report, 11 Dec), it is not reviewed, and nothing is tested.',
  'Whether every glass cell carries the solar layer: with it the stack is estimated to pass about 13 % of visible light, without it about 45 % (both pressure panes, tint clear).'
];

export const STATUS = { decided: 'Decided', proposal: 'Proposal', concept: 'Concept', open: 'Open' };

// How firmly a part is drawn in the Rev F model file: [tag, what it means]. `explorer` marks the outer window layers,
// which the model file does not hold and this explorer draws itself.
export const DRAWN = {
  baseline: ['As documented', 'Drawn as documented at Rev F. Documented does not mean approved, and it is not a strength check.'],
  inferred: ['Inferred', 'The documents did not give this, or what they gave did not fit, so the modeller resolved it. It needs a decision.'],
  placeholder: ['Placeholder', 'Stands in for a part that is not designed yet.'],
  concept: ['Concept', 'Concept geometry. Not sized.'],
  explorer: ['Drawn by the explorer', 'Not in the model file. Drawn by this explorer from the window stack definition.']
};
