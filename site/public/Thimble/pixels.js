// Hand-drawn icons in app order. Keep each
// drawing within 18 × 18 so its one-pixel outline fits the 20 × 20 canvas.
globalThis.pixelIcon = (() => {
  const palette = {
    '#':'#13283d', K:'#365175', s:'#8097b2', d:'#b5cee1', i:'#e1f4ff', w:'#fffefa',
    c:'#fff1ab', y:'#ffda4b', Y:'#f7a529', o:'#fa7628', a:'#99502f', h:'#543348',
    f:'#ffc488', p:'#ff9c86', r:'#ff5949', R:'#e92d41', b:'#a72646',
    l:'#a1fcff', t:'#39dedb', u:'#06b1c9', B:'#2375bd', g:'#65dc74', e:'#149364',
    V:'#c89aff', v:'#8664cf', j:'#543d9e', m:'#ff89c6', P:'#ed4495', M:'#ffd2ee'
  };
  const drawings = [
    // Flow
    `
.........wwwww
.......wwwwwwwww
......wwltttttww
.....wwlttuuttlww
....wwlttuuuuttlww
....wlttuuBBwwwww
...wwttuBw
...wlttuB
..wlttuBB
wwlttuBBBw....www
wlttuuBBBww..wwtw
lttuuuBBBBwwlwttlw
tuuuuuuBBBBBlltttu
uuBBuuuuuuuuuuuuB
.BBBBBBBBBBBBBBB
`,
    // Labyrinth
    `
yyyy..yyyyyyyyyyy
yyYY..YYyyyYYYYyy
yy######yy#####yy
yy######yy#####yy
yyyyyyy#yy#yyyyyy
yyYYYYY#YY#yyYYyy
yy#########yy##yy
yy#########YY##yy
yy#yyyyyyy#####yy
yy#yyYYYYY#####yy
yy#yy#####rrr##yy
yy#YY####rwwrr#yy
yy#######rwrRR#yy
yy#######rRRRb#yy
yyyyyyyyy#bbb##yy
YYYYYYYYY######YY
`,
    // Ink
    `
............rr
...........rppr
..........rprrrr
.........#prrrRRr
........iw#rrRRRb
.......#wwd#RRRb
......cy#dds#bb
.....cyyy#ss#
....cyyyYo##
...cyyyYoa#
..cyyyYoa#
.fyyyYoa#
.fayYoa#
.fca#a#
Kccfa#
#Kfa#
###
`,
    // Jelly
    `
......mmmmmm
....mmMMMMMMmm
...mMMwwMMMMMmm
..mMMwwmmmmMMmmm
..mMwwmmmmmmmmmmP
.mmMwmMmmmmmmmmmP
.mMmmmmmmmmmmmmmP
.mmmmmmPmmmmmmPmP
mmmmmmmPPmmmmPPmP
mmmmmmPPPmmmmPPmPP
mmmmmPPPPmmmPPPPPp
PmmmPPPPPmPPPPPPPb
PPPPPPPPPPPPPPPPbb
.bPPPbbPPPPPbbPPb
..bbb..bbbbb..bb
`,
    // Hunter
    `
........##
.....rrr##rrr
....rrrr##rrrr
...rrrww##wwrrr
..rrwwww##wwwwrr
.rrrwwwrrrrwwwrrr
.rrwwwrrrrrrwwwrR
.rrwwrrrwwrrrwwrR
#####rrwrrwrr#####
#####rrwrrwrr#####
.rrwwrrrwwrrrwwRR
.rrwwwrrRRRRwwwRR
.rrRwwwRRRRwwwRRR
..rRwwww##wwwwRR
...RRRww##wwRRR
....RRRR##RRRR
.....RRR##RRR
........##
`,
    // Orbit
    `
........ww
.......wwww
.......wwid
......wwiiid
......w####d
......w#lt#d
..r..ww#tB#dd..r
..r..ww####dd..r
..r.wwwiiiiidd.R
.rrwwwwdiididddRR
.rrwwddiRRiddddRR
rrrdd##dRRd##ssRRR
RRR##.KssKsK.##RRb
b#....######....#b
......or..ro
......oyyyyo
.......oyyo
........oo
`,
    // Racing
    `
....rrrrrrrrrr
...rr########rr
...r#illtuuuB#r
..r#illtuuuBBB#r
rrr#lltuuuuBBB#rrr
RRr#ltuuuuBBBB#rRR
.rrrrrriirriirrrR
rrrrrriirriirrrrRR
rppppriirriirppppR
#cww#rrrrrrrr#wwc#
#yyyR########Ryyy#
RRRR#K#KKKK#K#RRRR
#bbb##########bbb#
#KK#..........#KK#
####..........####
`,
    // Swarm
    `
.vv............vv
vvv...v....v...vvv
vVvv..vv..vv..vvVv
vVVvv.vvvvvv.vvVVv
vVj#vvjvvvvjvv#jVv
vjjj#jvvvvvvj#jjjv
jvjjjj#y##y#jjjjvj
jv..jj#y##y#jj..vj
j....j######j....j
.....jjw##wjj
.....j.vvvv.j
.......jvvj
........jj
`,
    // Dogfight
    `
......yyyyyyyy
.....cyyyyyyyyy
......YYYYYYYY
.......#.....#..i
rr.....#..lt.#..d
rrr....#.ltB.#..s
rRRY...#.ttB.#R#s
YYYYyyyyyyyyyRR#yo
.ooYYyycyyyyyRR#s
.....oYYYYYYYbb.s
.......#.....#..d
.....yyyyyyyyyy.i
......YYYYYYYY
.........#.#
........#d#d#
.........#.#
`,
    // Gino
    `
......hh..hh
.....haaahhahhh
....haaaaaaaaah
.rr.hhhhhhhhhhhh
.rrrppprrrrrrrrR
..RRrrrRRRRRRRRR
.RRhhhaahffffff
.rhhahhaaffffff
..hahffhafww#f#f
.haahfphffww#f#f
.ahhhffhfffffffff
hahahaaffpfhffhf
hahahhhppfffhhf
hhahh.hhpppppp
.hh..rRrrrrR
....rR#BBBBB#
...rrr#uuuuuB#
`,
    // Screen
    `
.wwwwwwwwwwwwwww
wwiiiiiiiiiiiiiiid
wi##############id
wi#wwyyttggmmrr#id
wi#wwyyttggmmrr#id
wi#wwyyttggmmrr#id
wi#wwyyttggmmrr#id
wi#wwyyttggmmrr#id
wi#wwyyttggmmrr#id
wi#iiiddssKKK###id
wi##############id
wiiiiiiiiiiiiiiiid
iddddddddddddKggdd
.ssssssssssssssss
......KKKKKK
.....ssssssss
....dddddddddd
`,
    // Grand Tilt Atoll
    `
..ggg....ggg
...egg..gge
....egegg
..ggggggggg
.gggegggeegg
ge..ggaheg.ge
...ge.fa.g...yyy
...e..fa.e..ycyyY
......Ya....yyyyY
......faa...yyyYY
.......fa....YYY
......cfaac
....cccyfayyy
..cccyyyyyyYYYcc
.lwwyyyyYYYYYYwwl
ttttwwllllllwwtttu
.uutttttttttttuuB
...uuBBBBBBBBuu
`,
  ];

  function icon(grid) {
    const lines = grid.trim().split('\n');
    const x0 = Math.floor((20 - Math.max(...lines.map(line => line.length))) / 2);
    const y0 = Math.floor((20 - lines.length) / 2);
    const pixels = Array.from({ length: 20 }, () => Array(20).fill('.'));
    lines.forEach((line, j) => [...line].forEach((color, i) => {
      if (color === '.') return;
      const x = x0 + i, y = y0 + j;
      pixels[y][x] = color;
      for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        if (pixels[y + b][x + a] === '.') pixels[y + b][x + a] = '#';
      }
    }));

    // Merge adjacent pixels into runs and draw one path per color.
    const paths = {};
    pixels.forEach((row, y) => {
      for (let x = 0; x < 20;) {
        const col = row[x];
        let end = x + 1;
        while (row[end] === col) end++;
        if (col !== '.') paths[col] = (paths[col] || '') + `M${x} ${y}h${end - x}v1H${x}z`;
        x = end;
      }
    });
    const shapes = Object.entries(paths).map(([key, d]) =>
      `<path fill="${palette[key]}" d="${d}"/>`
    ).join('');
    return `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${shapes}</svg>`;
  }

  const artwork = drawings.map(icon);
  return index => artwork[index] || '';
})();
