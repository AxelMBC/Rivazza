# Centre the header's game name, larger, as "Telemetry for Assetto Corsa"

## 1. Header

- [x] 1.1 In `SessionHeader`, move the game name out of the title block into a centred `h1` ("Telemetry for" above a larger, heavier "Assetto Corsa"), lay the header out as a grid (stacked below `sm`, game row above title + pills from `sm`, three columns from `xl`), make the track title an `h2` shown only with a session, and drop the "Telemetry" placeholder
- [x] 1.2 Set the game line in Fira Sans Extra Condensed Black Italic (self-hosted `@fontsource/fira-sans-extra-condensed`, one face) as the `font-display` token, the nearest free match to the logo's type: "Assetto" in white, "Corsa" in a new `brand` token (the logo's red), the "Telemetry for" kicker in secondary ink between fading brand rules
- [x] 1.3 Move the header's own blue to the brand red: the session tags and the demo badge (brand border and tint, white text) and the click-mode dot; the replay status and the dashboard body keep the blue accent

## 2. Verification

- [x] 2.1 Run `/axl:verify`
- [x] 2.2 Open the dashboard at 1920×1080, 1366×650, 1024 px, ~800 px and 360 px wide, before and during a session: "Telemetry for Assetto Corsa" is centred and is the header's most prominent text, the track/car stay left and the pills right, nothing overlaps or overflows, "Corsa" reads red and the session tags, demo badge and click-mode dot are red
