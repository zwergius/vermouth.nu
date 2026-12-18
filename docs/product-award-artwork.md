# Award artwork

Vermouth.nu confirmed permission to use the competition artwork. The files in
`static/awards/` are served locally. Match each medal to its competition, year,
result and product in `src/lib/data/products.ts`.

- **Spirits Selection 2017 Grand Gold** — [Organizer's medal](https://img.concoursmondial.com/medals/web/ssel2017-grand-gold-medal.png) for [Forzudo Rojo](https://results.spiritsselection.com/en/results/2017/112492-vermouth-forzudo).
- **Spirits Selection 2020 Gold** — [Organizer's medal](https://img.concoursmondial.com/medals/web/ssel2020-gold-medal.png) for [Forzudo Blanco](https://results.spiritsselection.com/en/results/2020/146517-vermouth-forzudo-blanco).
- **IWSC 2018 Silver Outstanding** — [Forzudo press kit, page 3](https://forzudo.es/wp-content/uploads/2019/10/dossier-vermouth-forzudo-esp-web.pdf#page=3), original embedded JPEG. `iwsc-2018-mask.svg` hides the white background around the medal and ribbon on both pages.
- **London Spirits Competition 2022 Bronze** — [Organizer's medal](https://londonspiritscompetition.com/cont/img/certificateImagery/LSC_BronzeMedal_2022.svg) for [Forzudo Rojo](https://londonspiritscompetition.com/en/winner-brands/spirits/2022/forzudo-food-drinks-s-l--2620/vermouth-forzudo-rojo-4906.htm) and [Forzudo Blanco](https://londonspiritscompetition.com/en/winner-brands/spirits/2022/forzudo-food-drinks-s-l--2620/vermouth-forzudo-blanco-4907.htm).
- **CINVE 2019 Silver** — [2019 medal artwork hosted by Jidvei](https://www.jidvei.ro/medalii/2019/Jidvei-medalie_CINVE-2019-Silver-Mysterium%20Cabernet%20Sauvignon%20Pinot%20Noir%20Syrah%202018%20-%20Copy.png) matched to [Meoriga’s announcement for Tabira](https://www.meoriga.com/3-premios-cinve-2019-para-vermut-esencia-tabira-esencia-27-semidulce-y-esencia-33-rosado-prieto-picudo/).

The grid and product pages use the competition medals above when available.
Vermouth.nu supplied the fallback medals and the points, trophy and star illustrations.
For 7 Artemisiæ, the supplied silver medal represents the [World Vermouth Awards result](https://www.worldvermouthawards.com/winner-vermouth/silver-56940-world-vermouth-awards-2025).

Only professional results are recorded in `products.ts`. Grid badges open external
sources in a new tab. Hovering or focusing the badge shows its result and issuer
in a native popover. Browsers with popovers but no native interest invokers
load the `interestfor` polyfill. The links also work without JavaScript.

When a product has published reviews and fewer than three professional results,
the grid shows the rounded Vermouth.nu rating inside a star. The hovercard shows
the average to one decimal place and the review count. The star links to the
selected variant's review section in the current tab.
