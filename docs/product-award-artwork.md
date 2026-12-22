# Award artwork

Vermouth.nu confirmed permission to use the competition artwork. The files in
`static/awards/` are served locally. Match each medal to its competition, year,
result and product in `src/lib/data/products.ts`.

- **World Vermouth Awards 2025 Silver** — [7 Artemisiæ, Sweet Vermouth](https://www.worldvermouthawards.com/winner-vermouth/silver-56940-world-vermouth-awards-2025). The medal comes from the upper right of the product photo supplied by Vermouth.nu, saved as a lossless WebP.
- **Spirits Selection 2017 Grand Gold** — [Organizer's medal](https://img.concoursmondial.com/medals/web/ssel2017-grand-gold-medal.png) for [Forzudo Rojo](https://results.spiritsselection.com/en/results/2017/112492-vermouth-forzudo).
- **Spirits Selection 2020 Gold** — [Organizer's medal](https://img.concoursmondial.com/medals/web/ssel2020-gold-medal.png) for [Forzudo Blanco](https://results.spiritsselection.com/en/results/2020/146517-vermouth-forzudo-blanco).
- **IWSC 2018 Silver Outstanding** — [Forzudo press kit, page 3](https://forzudo.es/wp-content/uploads/2019/10/dossier-vermouth-forzudo-esp-web.pdf#page=3). The SVG embeds the original JPEG and clips it to the medal and ribbon, preserving the white lettering.
- **London Spirits Competition 2022 Bronze** — [Organizer's medal](https://londonspiritscompetition.com/cont/img/certificateImagery/LSC_BronzeMedal_2022.svg) for [Forzudo Rojo](https://londonspiritscompetition.com/en/winner-brands/spirits/2022/forzudo-food-drinks-s-l--2620/vermouth-forzudo-rojo-4906.htm) and [Forzudo Blanco](https://londonspiritscompetition.com/en/winner-brands/spirits/2022/forzudo-food-drinks-s-l--2620/vermouth-forzudo-blanco-4907.htm).
- **CINVE 2019 Silver** — [2019 medal artwork hosted by Jidvei](https://www.jidvei.ro/medalii/2019/Jidvei-medalie_CINVE-2019-Silver-Mysterium%20Cabernet%20Sauvignon%20Pinot%20Noir%20Syrah%202018%20-%20Copy.png) matched to [Meoriga’s announcement for Tabira](https://www.meoriga.com/3-premios-cinve-2019-para-vermut-esencia-tabira-esencia-27-semidulce-y-esencia-33-rosado-prieto-picudo/).

The grid and product pages use the competition medals above when available.
Vermouth.nu supplied the fallback medals and the points, trophy and star illustrations.

Only professional results are recorded in `products.ts`. Grid cards show linked
icons without permanent labels. Professional badges open external sources in a
new tab. Hovering or focusing a badge shows its result and issuer
in a native popover. Browsers with popovers but no native interest invokers
load the `interestfor` polyfill. The links also work without JavaScript.

The grid and product pages show every professional result in the order listed
in `products.ts`. Put medals and prizes first, followed by standalone scores.
A medal awarded with points stays a single result.

For products with published reviews, the grid shows the Vermouth.nu star last
on every size. Round the published average independently for each display.
The star shows the nearest whole number. Its hovercard shows the review count
and up to one decimal place, omitting trailing zeros (e.g. `4,3/5` or `5/5`).
The star links to the selected variant's review section in the current tab.
