# Painting a fighter's parts

How to turn a fighter's approved look into parts the game can use. Agree the plan first: see `docs/art-handoff.md`, which also has the style, the hard rules and each fighter's look.

Start with Sing, the Kung fu striker. Get him painted, moving in the game and approved by the owner before touching the other three.

## Rules for parts
- **Outlines: none on the parts.** The game adds one thin dark line around the whole body. Black lines around each part would show every joint.
- **Method:** each fighter is about a dozen painted body parts on a skeleton. The game moves the parts, so there are no frame-by-frame drawings to make. It draws them small and enlarges them, so they look like sprites, and fine detail is lost. Paint clear shapes, not texture.
- **Sizes, joints and poses are fixed.** The fight is tuned to them. If one has to change, ask the owner to raise it in the build chat.

## What is in the repo
| Where | What |
|---|---|
| `art/reference/<fighter>-poses.png` | The fighter in 10 key poses, in the simple look. The right proportions and feel to build on |
| `art/reference/<fighter>-joints.png` | The same, with the joints shown |
| `art/reference/<fighter>-sheet.png` | Every body part laid out on a flat background: pink, or green for the archer because his bow is pink. **This is what gets painted over** |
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
Archer also: `back` (quiver), `prop` (bow, without its string), `farForeArm` (arm guard). Wizard also: `skirt` (coat tail), `prop` (wand), `back` (doctor's bag).
- Any missing part falls back to the simple look, so parts can arrive one by one.
- The far arm and leg reuse the near ones, shaded darker. For a different far limb, add `farUpperArm`, `farForeArm`, `farHand`, `farThigh`, `farShin` or `farFoot`.
- Limbs need rounded ends that run past each joint, or gaps show when they bend.

### First prompts to try
**Look (step 1), with `striker-poses.png` attached:**
> 1990s arcade fighting game sprite art, one full-body character, three-quarter view facing right, relaxed kung fu guard with one hand forward, like the first figure in the reference. Keep the reference's proportions: about two and a half heads tall, broad shoulders, small narrow face, big shoes. Lean young man, original face, dark slanted eyes under strong brows, serious. Thick black hair swept back in spikes. White traditional Chinese jacket, hip length, with a high collar, four knotted cloth buttons, two square hip pockets and wide sleeves with turned-back cuffs. Very loose black trousers ending above the ankle, white socks, black slip-on cloth shoes. Three flat tones per colour, folds in a darker tone of the same colour, light from the upper right, one thin dark outline around the figure only. Natural, slightly muted colours. Plain light background, no text.

**Parts sheet (step 2), with `striker-sheet.png` and the chosen look attached:**
> Repaint the first image in the art style and outfit of the second image. Keep every body part in exactly the same position, size and angle, separate from the others, on the same flat solid pink background. Four heads in the top row, in order: calm, in pain, knocked out with crossed eyes, shouting. Three flat tones per colour, light from the upper right. No black outlines around the parts. Do not join the parts together. No shadows on the background, no text.

## The test is done when
- The striker is fully painted, with no simple-look parts left.
- All 10 poses look right on `/artcheck`, and a solo fight runs without gaps or pink edges.
- The owner has said yes to the look.
- `art/notes.md` records the tool, the prompts that worked, the number of tries and the cost, so the other three go faster.
