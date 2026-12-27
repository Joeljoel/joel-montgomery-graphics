# Summit Warden SFX: Opus 5.6 — private opt-in audition integration

19 approved recorded-effects renders are bundled unchanged. Four provisional fake-water takes were not bundled: warden_cannon_jet, warden_column, warden_downpour, warden_grenade_burst. Their live events use existing game-owned water effects. The rejected procedural Dot set is not used. Source and verification retained in the separate project authoring folder.

## Sources and licences
All are Freesound recordings whose saved creator page links [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/); I checked each page. Nothing was downloaded for this task. The project's copies are Freesound's public MP3 previews. Raw recordings are not included here.

| Recording | Used for | SHA-256 starts |
|---|---|---|
| [460922](https://freesound.org/people/jburunet/sounds/460922/) huh, jburunet | Hits 1, 2, 3, both efforts, exposed, defeat | e36f936d |
| [547209](https://freesound.org/people/MrFossy/sounds/547209/) pain grunt 09, MrFossy | Hit 1 | 0aeee713 |
| [547192](https://freesound.org/people/MrFossy/sounds/547192/) pain grunt 13, MrFossy | Effort 1 | 1faaafc2 |
| [621336](https://freesound.org/people/WelvynZPorterSamples/sounds/621336/) war cry 6, WelvynZPorterSamples | Hits 2, 4, defeat | 3648af54 |
| [621338](https://freesound.org/people/WelvynZPorterSamples/sounds/621338/) war cry 5, WelvynZPorterSamples | Hit 4, effort 2, exposed | 9acc8823 |
| [621343](https://freesound.org/people/WelvynZPorterSamples/sounds/621343/) war cry 2, WelvynZPorterSamples | Hit 3 | 3e5aabbf |
| [587442](https://freesound.org/people/SamsterBirdies/sounds/587442/) sheet metal drop, SamsterBirdies | His chest, pipes, steel hits | bf475e69 (WAV) |
| [587443](https://freesound.org/people/SamsterBirdies/sounds/587443/) scrap metal, SamsterBirdies | Rattle, arcing, glass | e1e2b98b (WAV) |
| [453334](https://freesound.org/people/kyles/sounds/453334/) heavy metal drag, kyles | Throat, overload, glass | 78e29ea8 (WAV) |
| [321480](https://freesound.org/people/dslrguide/sounds/321480/) metal scrape, dslrguide | Motor strain | 3738d885 (WAV) |
| [705743](https://freesound.org/people/felix.blume/sounds/705743/) dry sand steps, felix.blume | Spray, valves, slaps | e2aa187b |
| [521587](https://freesound.org/people/Fission9/sounds/521587/) boots on grass, Fission9 | Spray, slaps, thuds | 13657d6e |
| [637558](https://freesound.org/people/kyles/sounds/637558/) flip flops, kyles | Wet slaps | e20a1b4f |
| [485421](https://freesound.org/people/IENBA/sounds/485421/) wood floor steps, IENBA | Bubbles, thuds | e0d8f90f |

The last four come from the approved footstep set, `sfx-footstep-foley/input`.

## Source
`source/`: `prepare.sh` decodes the local recordings, `build.js` holds every cut, speed curve and layer, `lib.js` is the processing, `verify.js` the checks. Needs Node and FFmpeg.

## Installed renders (SHA-256)

- `warden_damage_01.wav`: `ee02a4b13a484279aba453ea4fd532ca9127ad3ceff925c9aa039ace2c3e21db`
- `warden_damage_02.wav`: `780827c1ae7ccb34fc5178490115edd78863a4ad81595d5c5ae080cd0ff1fe5b`
- `warden_damage_03.wav`: `e791481bdad4646242bd86eb6e3d27fe574118e58d48d94274425e71901abc2d`
- `warden_damage_04.wav`: `60d570db45e27dd78201fb64cc6208e83526e82c171360fde0ce4dc155735c6a`
- `warden_effort_01.wav`: `cb42fdb5ef0ce995cbec9d9459d87c2b1cbccac060692b1fcc1b0fe69de453fa`
- `warden_effort_02.wav`: `e15467f7541abe48bfbe1cad8b808ae6146b36b2844eceefb468cd9fbb9a5f0d`
- `warden_vulnerable.wav`: `99381f4c71929195311fe07f21fc6bf9a59ca78ca2fa4102488b578295a87f22`
- `warden_shutdown.wav`: `75b75feb683e0c872f0f52cb4756abc920465633534fd79230fcd6518f1b59e9`
- `warden_sweep_01.wav`: `798a962284ed3a5116ab038a32c195e49522c0c2aa6736c9c62516687c9012c1`
- `warden_sweep_02.wav`: `dd0fa13de9797ff820624fd6d54a60c1fe67b70a7f07d407f6fa57bb40c126c1`
- `warden_sweep_03.wav`: `f71b20fa0408de0ce49cf56dec6245a8b1d338546fd4d96ec115eb13f49fc934`
- `warden_arm_crash.wav`: `940e5e6dd34be197c21f19647b339c83b3ba0490fa67585155b2783d63d498df`
- `warden_grenade_toss.wav`: `f6d1b4713a5ba0ab4fc464d31962f5e2fedb74ec258301f5032e84d4b5fd0afc`
- `warden_grenade_land.wav`: `15499c1d4b1c50352e6d84f661c9d7987fc49fa518e8afe064ed4aadbf494cd2`
- `warden_grenade_reflect.wav`: `6f71e480aea6bd3c11a0d98cbb0e443596f069de41fd441b69ac76af8ff34b6c`
- `warden_panel_fry.wav`: `f9ac0395796e474d2e8dcc90c7b568f315fe074142bac99beb98657fdbb7ca23`
- `warden_cannon_flood.wav`: `b58f041b7f26f38600adf3c1e18d0f284886fd5db9b3acee2a68c989382a47fc`
- `warden_supply_break.wav`: `6f628289c9044695da5f7bff9083b2f5932a5b3d1b3db5d2438a5a8b3079a583`
- `warden_overload.wav`: `610b2fb7a94c7e775d2f2eaebffc99516bf9610445ef871c51759ce2dd21aee5`


## Summit escape wet slide debris cues — Opus 5.6
## Provenance

| Material | Source | Used in |
|---|---|---|
| Sheet metal drops | [587442](https://freesound.org/people/SamsterBirdies/sounds/587442/), SamsterBirdies, CC0 | heavy |
| Scrap metal crashing | [587443](https://freesound.org/people/SamsterBirdies/sounds/587443/), SamsterBirdies, CC0 | both |
| Metal scrape | [321480](https://freesound.org/people/dslrguide/sounds/321480/), dslrguide, CC0 | heavy |
| Steps on metal | [834029](https://freesound.org/people/IENBA/sounds/834029/), IENBA, CC0 | light |
| Steps on wood floor | [485421](https://freesound.org/people/IENBA/sounds/485421/), IENBA, CC0 | both |
| `water_cap_break_02`, `water_rev2_landing_01` | Existing approved game cues | both |
| `water_rev2_plunge_02` | Existing approved game cue | heavy |

- **The water is not a field recording.** Earlier project notes describe the game's water masters as filtered noise, and the pack has no licensed water recording. It sits below the metal in both cues.
- **The flume is not a fiberglass recording.** It is a hollow wood-floor step, slowed and equalized, with short reflections.
- No oscillator, noise generator, random numbers, AI audio, voice or music was used in this build. Nothing was downloaded.

Files debris_slide_heavy.wav and debris_slide_light.wav. Retail runtime contains only original processed one-shots. Editable composition retained in the project source.
