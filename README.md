# Sular

A concept site for a six-room hotel that does not exist, in an old townhouse in Valletta, Malta. Scrolling opens the front of a 3D house and goes through it floor by floor, from breakfast on the roof to the well under the courtyard, while the day turns to night.

Live: https://sular-valletta.vercel.app

Design and build: Muhammad Aawaiz Ijaz

## How it works

Plain HTML, CSS and JavaScript. No framework and no build step: open the folder with any static server.

| File | Job |
|---|---|
| `js/scene.js`, `js/shaders.js` | WebGL2 renderer written for this house: baked daylight, evening and lamp light, glass, water |
| `js/tour.js` | Every camera position and the light for each hour, wide and tall screens |
| `js/booking.js` | Dates, rooms, extras, price and confirmation. Rooms that are taken go dark in the house |
| `js/app.js` | Scroll, menu, balcony colours, reduced motion and the version without 3D |
| `data/`, `tex/` | The model, its light and its materials. Phones get smaller files |

The house was modelled in Python and its light was baked with Blender Cycles. The room photographs are renders of the same model. Slower devices draw fewer pixels.

## Credits

- Type: Imbue and Ysabeau Office, SIL Open Font License.
- Mesh decoder: meshoptimizer by Arseny Kapoulkine, MIT.

The hotel, its rooms, its prices and its calendar are invented. Nothing on the site can be booked. Opening times and charges in Valletta were checked in December 2026.
