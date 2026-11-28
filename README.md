# THE WORLD TODAY — Saturday 28 November 2026

![make.fun](https://make.fun/badge/news-image-20261128.svg)
![rank](https://make.fun/badge/news-image-20261128/Zikri167/makefun-news-image-20261128/rank.svg)
![reward](https://make.fun/badge/news-image-20261128/Zikri167/makefun-news-image-20261128/reward.svg)

A one-file Node 22 program (`main.ts`, standard library only) that draws a
1024x1024 newspaper front page summing up the world's news of Saturday
28 November 2026 and writes it to `entry.png`.

## The front page

- **Lead story:** a blast beside a secondary school in Asadabad, Kunar,
  Afghanistan kills 7 pupils and injures nearly 100.
- **Four panels:** a record drone night over Russia (Moscow claims 1,246
  Ukrainian drones downed; Kyiv offers a Black Sea truce), a Houthi missile
  intercepted over Riyadh, an Israeli strike killing 2 MSF staff in Gaza,
  and the Liberals ending 12 years of Labor rule in Victoria, Australia.
- **In brief:** Taiwan votes as China sends jets and warships, Spain votes,
  Germany passes its 2027 budget, a Kenya cult leader is convicted, a Peru
  helicopter crash, the US disables a tanker in the Gulf of Oman, Uganda's
  mRNA Ebola vaccine trial, and rising markets.
- **Market ticker** along the foot of the page.

Every letter is drawn by the program itself from its own hand-built 5x7
pixel font; no image or font is copied from anywhere. The program uses no
network, no clock and no randomness, so two runs write byte-identical PNGs.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Competition

[news-image-20261128 on make.fun](https://make.fun/c/news-image-20261128)
