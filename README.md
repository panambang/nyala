# Nyala

Fireworks and firecrackers, on your phone. Four small web toys, in casual Indonesian.

**Play: https://panambang.github.io/nyala/**

- **Foto jadi kembang api**: take a photo together and your faces appear in the sky, drawn by 20,000 sparks. The page then makes a short MP4 to share.
- **Kembang api nama**: write a name and a wish, send the link, and both burst over the city as fireworks.
- **Hitung mundur bareng**: everyone who opens the link sees the same countdown, and all phones go off at the same moment. Put up to six phones side by side and they become one long sky.
- **Siapa meledak?**: everyone puts a finger on one phone, the fuses burn, and one of them goes off.

Plain JavaScript, no framework and no build step. The sky and the particles are drawn with WebGL2, and every sound and song is made in the browser with Web Audio: there are no audio files. After the first visit it also works offline.

A gift lives only in its own link, after the `#`, so it is never sent to a server.

Photos and videos stay on the phone too: the picture is read in the browser, and the video is encoded there with WebCodecs. Browsers without it film the page while the show plays.

The countdown needs no server of its own: each phone works out the exact time from the `Date` header of this site's own answers, and the whole show is a function of that time.

Songs: Jingle Bells, We Wish You a Merry Christmas, Silent Night, Auld Lang Syne and Happy Birthday are old, copyright-free tunes; "Nyala" is original.

Fonts: Alfa Slab One and Barlow (SIL Open Font License), Permanent Marker (Apache License 2.0).
