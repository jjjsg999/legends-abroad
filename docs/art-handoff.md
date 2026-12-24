# Artwork handoff

For a Claude chat that makes the fighters' artwork while another chat builds the game. Read this whole file first.

## The job
Legends Abroad is a living-room fighting game for the browser, inspired by the feel of Little Fighter 2, with original fighters. The fighters are playable now with a simple look drawn by code. Your job is to replace that look with painted artwork, one fighter at a time.

**Start with one test: the Kung fu striker.** Get him painted, moving in the game and approved by the owner before touching the other three. If the test shows the method is wrong, say so early.

## What is decided
- **Style:** 90s anime sprites, like Little Fighter 2 Remastered. Short, big-headed bodies (about 2.5 heads tall) with serious faces. Oversized fists and big expressions, as in Pocket Fighter. Clean dark outlines, two or three flat tones per colour, no soft airbrushing, no photo look.
- **Method:** each fighter is about a dozen painted body parts on a skeleton. The game moves the parts, so there are no frame-by-frame drawings to make.
- **Sizes, joints and poses are fixed.** The fight is tuned to them. If one has to change, ask the owner to raise it in the build chat.
- **View:** everyone faces right, in three-quarter view. The game mirrors them to face left.
- **Light:** from the upper left.

## Hard rules
- No NSFW content, blood, gore or explicit violence, in pictures or in prompts.
- Original faces, names and outfits. Never put a real person's name, a film or game title, a character's name or a studio's name in a prompt. Describe the look in plain words.
- No art or code from Little Fighter 2 or from projects based on it.
- Never ask for an API key in chat, and never put one in this repo. The repo is public.

## The four fighters
Names are working names. The owner can change them.

| Folder | Fighter | Look | Avoid |
|---|---|---|---|
| `striker` | **Lok**, Kung fu striker. Young man, lean, quick | Swept-back black hair, shaved sides, small tied tail. Sleeveless jade-green vest with gold fastenings, black trousers, gold sash, white wraps on wrists and shins, black cloth shoes | Yellow tracksuit, nunchucks, bowl haircut, bare chest |
| `boxer` | **Duke**, Heavyweight boxer. Huge chest and arms, small legs | Cropped black hair with a bleached top, full beard, plaster across the nose. Purple trunks with a gold waistband, white boots, very large red gloves | Face tattoos, gold teeth, black trunks |
| `archer` | **Elin**, Olympic archer. Athletic woman, calm stare | Long auburn ponytail, white sun visor with a red stripe. White, red and blue team top, white leggings, red shoes, black chest guard and arm guard. Red recurve bow with a silver stabiliser rod, hip-length quiver on the back | Real team badges, flags, Olympic rings |
| `wizard` | **Alder**, Wizard. Young adult, sharp and aloof | Untidy silver hair with one frost-blue streak. Long midnight-blue coat, gold cuffs, plum waistcoat with gold buttons, brown boots. Plain wooden wand with an ice-blue glow | Round glasses, forehead scar, house scarf, school robe, pointed hat |

The outfits are a starting point from the build chat, and the owner has not signed them off. Agree the look before painting parts.

## What is in the repo
| Where | What |
|---|---|
| `art/reference/<fighter>-poses.png` | The fighter in 10 key poses, in the simple look |
| `art/reference/<fighter>-joints.png` | The same, with the joints shown |
| `art/reference/<fighter>-sheet.png` | Every body part laid out on flat pink. **This is what gets painted over** |
| `art/reference/<fighter>-sheet.json` | Where each part and its two joints are on that sheet |
| `tools/cut_sheet.py` | Cuts a painted sheet into parts and installs them |
| `public/art/<fighter>/` | Where finished parts go. The game picks them up by itself |
| `/artcheck?f=striker` | Page showing the painted fighter in every pose. Add `&bones=1` for joints, `&plain=1` for the simple look |

## Steps for the striker
1. **Agree the look.** Make 3 or 4 versions of one full-body picture in the Ready pose, using `striker-poses.png` as the guide. The owner picks one. Save it as `art/style/striker.png`.
2. **Paint the parts sheet.** Give the image tool two pictures: `striker-sheet.png` for layout and the chosen picture for style. Ask it to keep every part's place, size and angle, and the flat pink background.
3. **Install it.** `python3 tools/cut_sheet.py striker painted.png`
4. **Check it.** `npm install`, `npm run dev`, then open `/artcheck?f=striker`. Look for gaps at elbows, knees and neck, parts at the wrong size, and pink edges. Then play a solo fight at `/solo`.
5. **Repair single parts.** Repaint only what is wrong. One part can be replaced on its own: put the file in the folder and set its two points in `parts.json`.
6. **Show the owner** the pose page and a fight, side by side with the simple look.

If the tool will not keep the sheet's layout, make the parts one at a time instead. For each, `parts.json` needs the file name and two points in pixels: `from` (the joint it hangs from) and `to` (its other end). The game does the sizing and turning, so parts can be any size.

```json
{ "foreArm": { "file": "foreArm.png", "from": [84, 20], "to": [84, 104] } }
```

### Parts
Needed: `head`, `headHurt`, `headOut` (knocked out), `headShout`, `torso`, `upperArm`, `foreArm`, `hand`, `thigh`, `shin`, `foot`.
Archer also: `back` (quiver), `prop` (bow, without its string), `farForeArm` (arm guard). Wizard also: `skirt` (coat tail), `prop` (wand).
- Any missing part falls back to the simple look, so parts can arrive one by one.
- The far arm and leg reuse the near ones, shaded darker. For a different far limb, add `farUpperArm`, `farForeArm`, `farHand`, `farThigh`, `farShin` or `farFoot`.
- Limbs need rounded ends that run past each joint, or gaps show when they bend.

### First prompts to try
**Look (step 1), with `striker-poses.png` attached:**
> 1990s anime fighting game character, full body, three-quarter view facing right, fists up in a kung fu ready stance like the first figure in the reference. Short stylised proportions, about two and a half heads tall, large fists, serious determined face. Lean young man with swept-back black hair, shaved sides and a small tied tail. Sleeveless jade-green vest with gold fastenings, gold sash, loose black trousers, white cloth wraps on wrists and shins, black cloth shoes. Clean dark outlines, flat cel shading in two or three tones, light from the upper left. Plain light background, one character, no text.

**Parts sheet (step 2), with `striker-sheet.png` and the chosen look attached:**
> Repaint the first image in the art style and outfit of the second image. Keep every body part in exactly the same position, size and angle, separate from the others, on the same flat solid pink background. Four heads in the top row, in order: calm, in pain, knocked out with crossed eyes, shouting. Clean dark outlines, flat cel shading. Do not join the parts together. No shadows on the background, no text.

## Image tool
The suggestion so far is Qwen-Image-Edit on Replicate: it takes several input pictures, is general purpose and costs a few US cents a picture. The owner has not confirmed it. Check today's version, price and commercial-use terms before recommending it.
- **For the striker test, no API key is needed.** The owner runs the prompts on the tool's own web page and attaches the results to the chat.
- **For all four fighters,** a script is worth having. The key belongs in the settings of Claude Code on the owner's own computer.

## Working beside the build chat
- Use a branch called `art`. Change only `public/art/`, `art/` and `tools/cut_sheet.py`.
- Leave `public/js/`, `src/` and the pages alone. The build chat is changing them. If one needs to change for the art, write down what and why for the owner to pass on.
- Pull `main` into `art` before each session. Merge to `main` only when the owner approves a fighter, because `main` publishes to the live game.

## The test is done when
- The striker is fully painted, with no simple-look parts left.
- All 10 poses look right on `/artcheck`, and a solo fight runs without gaps or pink edges.
- The owner has said yes to the look.
- `art/notes.md` records the tool, the prompts that worked, the number of tries and the cost, so the other three go faster.
