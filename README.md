# Nyala

Fireworks and firecrackers, on your phone. Five small web toys, in casual Indonesian.

**Play: https://panambang.github.io/nyala/**

- **Lukis cahaya**: lean the phone against a glass, write in the air with a sparkler or a torch, and the line of light stays on the screen. Then a flash, everybody poses, and you get a photo and a short video. Without a camera you can draw in the sky with your fingers.
- **Foto jadi kembang api**: take a photo together and your faces appear in the sky, drawn by 20,000 sparks. The page then makes a short MP4 to share.
- **Kembang api nama**: open the link you got, light the fuse, and your name, the wish and the photo burst over the city as fireworks. (Making these gifts is private for now.)
- **Hitung mundur bareng**: everyone who opens the link sees the same countdown, and all phones go off at the same moment. Put up to six phones side by side and they become one long sky.
- **Siapa meledak?**: everyone puts a finger on one phone, the fuses burn, and one of them goes off.

Plain JavaScript, no framework and no build step. The sky and the particles are drawn with WebGL2, and every sound and song is made in the browser with Web Audio: there are no audio files. After the first visit it also works offline.

The names and the wish of a gift live only in its own link, after the `#`, so they are never sent to a server. A photo is too big for a link: the small spark picture made from it is encrypted on the phone (AES-GCM), kept online for 30 days, and the key travels only in the link, after the `#`. Anyone who has the link can open the gift.

Photos and videos made on the photo page and the light painting page stay on the phone: the picture is read in the browser, and the video is encoded there with WebCodecs. Browsers without it film the page while the show plays.

Light painting reads a tiny copy of each camera picture (90 by 160 cells), learns which lamps stand still, follows the ones that move, and joins them into smooth lines that are drawn with WebGL2.

The countdown needs no server of its own: each phone works out the exact time from the `Date` header of this site's own answers, and the whole show is a function of that time.

Songs: Jingle Bells, We Wish You a Merry Christmas, Silent Night, Auld Lang Syne and Happy Birthday are old, copyright-free tunes; "Nyala" is original.

Fonts: Alfa Slab One and Barlow (SIL Open Font License), Permanent Marker (Apache License 2.0).
