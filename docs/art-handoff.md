# Artwork handoff

For a Claude chat that makes the fighters' artwork while another chat builds the game. Read this whole file first.

## The job
Legends Abroad is a living-room fighting game for the browser, inspired by the feel of Little Fighter 2, with original fighters. The fighters are playable now with a simple look drawn by code. Your job is to replace that look with painted artwork, one fighter at a time.

**Start with one test: the Kung fu striker.** Get him painted, moving in the game and approved by the owner before touching the other three. If the test shows the method is wrong, say so early.

## What is decided
The owner rejected the first simple look (thick black outlines, round cartoon faces) as not like Little Fighter. The current one follows these rules, and so must the artwork:

- **Style:** 90s sprite art, like Little Fighter 2 and its Remastered version. Serious, sharp, a little tough. Not a children's cartoon, not a sticker, not chibi.
- **Body:** about 2.6 heads tall including hair. Broad shoulders, arms hanging clear of the body, loose clothes, big solid shoes.
- **Head:** a small, narrow face under a big shape of spiky hair. Eyes are dark slanted slits under strong brows, never big and round. Tiny nose and mouth.
- **Colour:** natural and slightly muted. Three flat tones per colour: shadow, base, light. Folds and muscles are drawn in a darker tone of the same colour.
- **Outlines: none on the parts.** The game adds one thin dark line around the whole body. Black lines around each part would show every joint.
- **Light:** from the upper front, so the back edge (the left side when facing right) is in shadow.
- **View:** everyone faces right, in three-quarter view. The game mirrors them to face left.
- **Method:** each fighter is about a dozen painted body parts on a skeleton. The game moves the parts, so there are no frame-by-frame drawings to make. It draws them small and enlarges them, so they look like sprites, and fine detail is lost. Paint clear shapes, not texture.
- **Sizes, joints and poses are fixed.** The fight is tuned to them. If one has to change, ask the owner to raise it in the build chat.

## Hard rules
- No NSFW content, blood, gore or explicit violence, in pictures or in prompts.
- Original faces, names and outfits. Never put a real person's name, a film or game title, a character's name or a studio's name in a prompt. Describe the look in plain words.
- No art or code from Little Fighter 2 or from projects based on it.
- Never ask for an API key in chat, and never put one in this repo. The repo is public.

## The four fighters
The owner chose the names Sing, Frank and Doctor. Kai is still a working name.

| Folder | Fighter | Look | Avoid |
|---|---|---|---|
| `striker` | **Sing**, Kung fu striker. Young man, lean, quick | Thick black hair swept back in spikes. White traditional Chinese jacket, hip length: high collar, four white knotted buttons down the front, wide sleeves with turned-back cuffs, two square hip pockets. Very loose black trousers ending above the ankle, white socks, black slip-on cloth shoes with pale soles. Second colours: slate blue jacket, charcoal trousers | Yellow tracksuit, nunchucks, bare chest, hats, chin-length hair |
| `boxer` | **Frank**, Heavyweight boxer. Huge chest and arms, thick neck | Close-cropped black hair, short beard, plaster across the nose. White button-up shirt, open at the neck, sleeves rolled to the forearm, curved hem worn loose over the trousers. Stone-coloured chinos, brown leather shoes. Bare hands, very large fists, no gloves. Second colours: light blue shirt, grey trousers, black shoes | Shaved head, face tattoos, yellow or bleached hair, gold teeth |
| `archer` | **Kai**, Olympic archer. Young man, calm stare | Plain charcoal cap with a curved brim over messy black hair. Navy short-sleeved team top, pale blue chest guard with a white edge on a black strap, bare forearms, coral-pink arm guard with two black straps on the bow arm. Grey trousers, white shoes, black quiver at the hip. **Bow: a modern takedown Olympic recurve**, described below. Second colours: rust top, blue bow | Any logo or maker's name, tattoos, blond hair, chin beard, team badges, flags, Olympic rings |
| `wizard` | **Doctor**, Wizard. A travelling physician who works with frost. Young adult, sharp and aloof | Long untidy silver hair with one ice-blue streak, clean-shaven. Long purple coat with silver edging and pale cuffs, dark waistcoat with silver buttons, cream neckcloth. Brown doctor's bag with a snowflake clasp at the hip, on a strap across the chest. Charcoal trousers, tall black boots. Plain wooden wand with an ice-blue glow. Second colours: green coat, brown hair | Anything taken from a film, comic or TV sorcerer or doctor. All his magic is ice: pale blue and white |

The clothes for Sing, Frank and Kai come from photos the owner supplied. The owner can attach them in the art chat, for clothes and gear only. **The faces and hair are our own:** never aim for the actor, the boxer or the athlete in the photos. This matters most for Sing and Frank, because their names and clothes together already echo two film characters. Keep Sing's spiky swept-back hair and Frank's cropped hair, beard and nose plaster. The photos are not in this repo, because they are other people's pictures. 

**The Doctor is an original design** by the build chat. The owner's own references for him showed a film character, which this game does not copy, so do not use them. If the owner wants him changed, change this design.

**Kai's bow,** from the owner's photo. It must read as sporting equipment, not a fantasy or hunting bow:
- A machined metal handle in bright pink, slightly wavy, with long cut-out windows.
- Two slim black limbs bolted to the ends of the handle, curling forward at the tips. A thin pale-red string.
- A sight on a black bar sticking out in front of the upper handle, with a small upright scale at its end.
- Below the grip: a long black rod pointing forward with a pink tip, and a shorter one angled back towards the archer with a silver weight.
- No wheels or cables (that would be a compound bow) and no maker's name.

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
