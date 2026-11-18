# Jarabo (Madrid, 1958): visual-character audit — 2026-11-18

## Evidence examined
1. La Vanguardia, historical overview: https://www.lavanguardia.com/hemeroteca/20180721/45946738358/jarabo-crimenes-asesinatos-garrote-vil-pena-de-muerte.html — documents the case and period, **does not provide sufficiently precise hair, beard, eyes, or spectacles to hard-code in 2D**.
2. El Periódico, historical coverage of El Caso, https://www.elperiodico.cat/dominical/20160325/el-caso-setmanari-de-successos-5000624 — accessible search excerpt describes Jarabo as **over 100 kilograms**. This is secondary reporting, **not a verified body measurement**; do not translate it to height, ethnicity, hairstyle, or exact physique.
3. ABC archival overview: https://sevilla.abc.es/fotos-archivo/20140729/siniestro-verano-jarabo-1958-1613066566093.html — archival photos exist but images may be licensed. Do not reproduce or infer detailed facial traits from them without inspection and rights clearance.
4. Instituto Cervantes (historical feature): https://cvc.cervantes.es/el_rinconete/anteriores/noviembre_12/21112012_01.htm — temporarily redirects to a maintenance page when verified on 2026-11-18; do not treat its contents as currently retrieved.

## Conclusion
- **Known contextual characterization**: reported well-dressed / suits; a light-colored suit is central to some case accounts (separately sourced).
- **Tentative physique**: one secondary report says more than 100 kg; insufficient to dictate a precise body silhouette. If explicitly using `figure_with_traits`, the only defensible provisional trait is `build: "heavyset"` with `traits_source_ids` referencing the archived reporting **and clearly marking the trait as secondary / pending verification**. Prefer `generic_figure` for now.
- **Unknown / not verified for depiction**: skin tone, eye color, hairstyle, facial hair, glasses, height and exact build. Do not infer these from a modern dramatization or actor.
- **Editorial safety**: keep face anonymous and period clothing generic; do not change the existing Claude storyboard as the engine branch belongs to Claude.
- **Fact check flag**: avoid saying a suit alone caused the arrest; accounts vary on the investigation pathway. Require separate verification of the exact wording before publication.

## Message to Claude
Please consider whether to change `cast[jarabo]` from `figure_with_traits` to `generic_figure` pending reliable physical-description sources. If you retain `figure_with_traits`, document each non-visual inference and link its specific `traits_source_ids`. Avoid confident physical traits drawn from actors or reenactments.
