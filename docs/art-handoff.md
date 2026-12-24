# Artwork handoff: plan first

> **Deferred on 24 December 2026.** The owner is happy with the look drawn in code. Do not start this work unless the owner asks for it again.

For a Claude chat that plans the artwork with the owner, while another chat builds the game. Read this whole file first.

**Your job is to agree a plan with the owner, not to start painting.** Finish with `art/plan.md`: what gets painted, in what order, with which tool, for how much, and what "good enough" looks like. Only then move on to making it.

## The game
Legends Abroad is a living-room fighting game for the browser, inspired by the feel of Little Fighter 2. A PC shows the fight and phones are the controllers. One person can also play alone on a phone. The first build is finished: four fighters, one rooftop arena, a three-fight cup.

See `art/reference/scene.png` (one moment from a fight, with all four fighters) and `art/reference/screens.png` (menu, fight, podium, phone menu).

## Do we need new artwork at all?
**No. The game is complete and playable as it is.** Everything on screen is drawn by code: Claude writes instructions for shapes, and the browser draws them. Claude cannot paint a picture.

| | Drawn by code (now) | Painted with an image tool |
|---|---|---|
| Good at | Clean shapes, instant changes, no cost, always fits the skeleton | Faces with character, cloth, muscle, light, rich backgrounds |
| Weak at | Expression, texture, depth. It reaches a limit however long Claude works on it | Staying consistent from piece to piece. Each change means another try |

So new artwork is an upgrade the owner can choose, piece by piece. Painted and code-drawn pieces work side by side.

**The clearest gap today:** the fighters now look like 90s sprites, but the rooftop and the hit effects are still flat cartoon shapes with thick outlines. They do not match. New artwork can fix that, and the build chat could also narrow the gap in code for free.

**Fighters are shown small.** A fighter is about 180 to 270 pixels tall on a full HD screen, and the game draws them at sprite resolution. Paint clear shapes, because fine detail disappears. Large pictures such as the arena and portraits show much more of the extra quality.

## The full range
| Artwork | How much | Seen | Can the game use it today? |
|---|---|---|---|
| **A. Four fighters** | 50 body parts, painted as 4 sheets, after 1 approved look each | All the time, small | Yes. Parts replace the code-drawn ones by themselves |
| **B. Second colours,** for two players with the same fighter | 4 more sheets, or a simple recolour | Sometimes | No, small change needed. Until then, two painted twins would look the same |
| **C. Rooftop arena, PC** | 3 layers: far sky and skyline, near buildings, rooftop with props | All the time, fills the screen | No, small change needed |
| **D. Rooftop arena, phone** | The same 3 layers, wider and lower. May be cut from C if planned for | Solo game | No, same change as C |
| **E. Portraits** | 4 pictures, head to waist | Fighter select, podium, name plates | No, small change needed |
| **F. Title** | 1 logo, 1 key picture | Opening screen | No, small change needed |
| **G. Effects** | About 8: hit star, dust, sparks, arrow, ice bolt, ice spikes, ice wall, snow | In flashes | No, small change needed |

Menus and buttons can stay as they are.

**Later, not now:** each new fighter is one look and one sheet. Each new arena is three layers. Co-op stages will also need enemies, bosses and story pictures. The co-op stages have not been designed, so do not plan their art yet.

## Suggested order
A starting point to discuss, not a decision.

0. **Play the game first.** If a fighter or the arena changes after a playtest, art made before it is wasted.
1. **One picture to set the direction.** Ask the image tool to repaint `scene.png` in 3 or 4 styles. It costs well under a dollar and shows how much better painted art would look, for fighters and arena together. The owner picks one, or decides the current look is good enough and stops here.
2. **Rooftop arena, PC.** The biggest area on the screen, no joints, and only three pictures.
3. **Sing, as the test fighter.** Joined-up body parts are the hard bit. If he works, the method works.
4. **The other three fighters.**
5. **Portraits, then title.** Easy once the looks are fixed.
6. **Effects, phone arena and second colours.**

It can stop after any step and the game still looks whole.

**Prompt for step 1, with `scene.png` attached:**
> Repaint this fighting game scene as 1990s Japanese arcade sprite art. Keep the same camera, layout, four fighters, poses and clothes. Rooftop basketball court at sunset in an Asian city, water towers, laundry lines and shop signs behind. Hand-painted pixel-art background with depth and warm evening light, muted natural colours. Fighters with small serious faces, spiky hair, broad shoulders, three-tone shading and one thin dark outline. The hit flash is a bright spark, no blood. No text or logos except simple shop signs.

## To settle with the owner
1. **How far to go:** only the arena, arena and fighters, or everything?
2. **Look:** visible pixels like the 90s games, or smooth and painted like a remaster?
3. **Who makes it:** an AI image tool, a human artist, or a mix? An artist usually costs far more, but is better at keeping 50 parts consistent.
4. **Tool and budget:** see below.
5. **Time:** how many evenings, and must anything be ready by a date?

## Image tool
The suggestion so far is Qwen-Image-Edit on Replicate. It takes several input pictures, is general purpose, and cost about US$0.04 a picture when last checked. At 100 tries for each fighter, that is about US$16 for all four. The owner has not confirmed it. Check today's version, price and commercial-use terms first, and compare one or two others on the step 1 picture.
- **For steps 1 to 3, no API key is needed.** The owner runs the prompts on the tool's own web page and attaches the results to the chat.
- **For larger batches,** a script is worth having. The key belongs in the settings of Claude Code on the owner's own computer.

## The style
The owner's words: 90s anime sprites, like Little Fighter 2 Remastered, with oversized fists and big expressions. An early version with thick black outlines and round cartoon faces was rejected. The fighters now follow these rules:

- **Style:** 90s sprite art, like Little Fighter 2 and its Remastered version. Serious, sharp, a little tough. Not a children's cartoon, not a sticker, not chibi.
- **Body:** about 2.6 heads tall including hair. Broad shoulders, arms hanging clear of the body, loose clothes, big solid shoes.
- **Head:** a small, narrow face under a big shape of spiky hair. Eyes are dark slanted slits under strong brows, never big and round. Tiny nose and mouth.
- **Colour:** natural and slightly muted. Three flat tones per colour: shadow, base, light. Folds and muscles are drawn in a darker tone of the same colour.
- **Light:** from the upper front, so the back edge (the left side when facing right) is in shadow.
- **View:** everyone faces right, in three-quarter view. The game mirrors them to face left.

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

## When the plan is agreed
- Write `art/plan.md` and show it to the owner.
- Fighters: follow `docs/art-parts-guide.md`. Sheets, joints and the cutting script are ready and tested, though not yet with real AI artwork.
- Anything the game cannot load yet (B to G): ask the owner to pass the request to the build chat, which will supply exact sizes and add the loading. The walking area of an arena must stay where it is, so do not paint a final arena before you have its template.

## Working beside the build chat
- Use a branch called `art`. Change only `public/art/`, `art/` and `tools/cut_sheet.py`.
- Leave `public/js/`, `src/` and the pages alone. The build chat is changing them. If one needs to change for the art, write down what and why for the owner to pass on.
- Pull `main` into `art` before each session. Merge to `main` only when the owner approves a fighter, because `main` publishes to the live game.
