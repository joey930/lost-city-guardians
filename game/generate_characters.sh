#!/bin/bash
# Generate character designs using Gemini API
API_KEY="AIzaSyDhrTc39USNVBk4X069IBlmj-TOJbsHlj4"
MODEL="gemini-2.5-flash-image"
OUT_DIR="/Users/joey/Documents/My Projects/IDM/game/public/characters"
mkdir -p "$OUT_DIR"

generate() {
  local name="$1"
  local prompt="$2"
  local outfile="$3"

  echo "Generating: $name..."

  RESPONSE=$(curl -s -X POST \
    "https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent" \
    -H "x-goog-api-key: ${API_KEY}" \
    -H "Content-Type: application/json" \
    -d "{
      \"contents\": [{
        \"parts\": [{\"text\": \"${prompt}\"}]
      }],
      \"generationConfig\": {
        \"responseModalities\": [\"TEXT\", \"IMAGE\"],
        \"imageConfig\": {
          \"aspectRatio\": \"1:1\"
        }
      }
    }")

  # Extract base64 image data
  echo "$RESPONSE" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for part in data.get('candidates', [{}])[0].get('content', {}).get('parts', []):
    if 'inlineData' in part:
        import base64
        img = base64.b64decode(part['inlineData']['data'])
        with open('${outfile}', 'wb') as f:
            f.write(img)
        print('OK: ${outfile}')
        break
else:
    print('ERROR: No image in response')
    print(json.dumps(data, indent=2)[:500])
"
}

STYLE="3D cartoon stylized chibi game character for a tower defense mobile game, full body, front-facing, on a transparent dark background, vibrant colors, detailed shading, similar to Clash Royale or Magic Arena character art style. The character should be standing in a heroic pose."

generate "Sophie" \
  "${STYLE} A teenage girl elf mage with long golden-blonde hair and warm brown eyes. She wears a blue and silver elven robe with a golden crest brooch. She has a glowing blue psychic orb floating above her raised hand. She looks determined and brave. Fantasy telepathic mage aesthetic." \
  "$OUT_DIR/sophie.png"

generate "Keefe" \
  "${STYLE} A teenage boy with messy spiky blonde hair and ice-blue eyes, with a mischievous smirk. He wears an orange and brown leather tunic with golden clasps. Orange emotion energy waves radiate from his hands. Rogue/empath aesthetic, charming and playful." \
  "$OUT_DIR/keefe.png"

generate "Fitz" \
  "${STYLE} A handsome teenage boy with short dark brown hair and striking teal-cyan eyes. He wears a teal and silver noble elven uniform with a high collar. He holds a glowing cyan crystal that emits a focused laser beam. Elegant and composed telepathic warrior." \
  "$OUT_DIR/fitz.png"

generate "Biana" \
  "${STYLE} A beautiful teenage girl with long dark brown hair and teal eyes. She wears a purple and violet elegant dress with shimmer effects. She is partially transparent/vanishing with sparkle particles around her. Vanisher/assassin aesthetic, graceful." \
  "$OUT_DIR/biana.png"

generate "Dex" \
  "${STYLE} A teenage boy with messy reddish-brown curly hair and hazel eyes, with freckles. He wears a green inventor's vest with pockets full of gadgets. He holds a glowing mechanical gear device in one hand and a wrench in the other. Tinker/inventor aesthetic." \
  "$OUT_DIR/dex.png"

generate "Tam" \
  "${STYLE} A teenage boy with jet-black hair with silver-white bangs/streaks falling over one eye. He wears a dark purple and black hooded cloak. Dark shadow wisps swirl around his hands and feet. Mysterious shadow-wielder, brooding and cool." \
  "$OUT_DIR/tam.png"

generate "Linh" \
  "${STYLE} A teenage girl with long jet-black hair with silver-white streaks, gentle kind eyes. She wears a light blue and aqua flowing robe. Water orbs and streams float gracefully around her hands. Serene hydrokinetic mage, gentle but powerful." \
  "$OUT_DIR/linh.png"

generate "Wylie" \
  "${STYLE} A young man with dark skin and short dark hair. He wears a golden and amber mage robe. Brilliant golden light beams and sparkles emanate from his outstretched hands. Flasher/light-wielder aesthetic, noble and strong." \
  "$OUT_DIR/wylie.png"

echo ""
echo "Done! Check: $OUT_DIR"
ls -la "$OUT_DIR"
