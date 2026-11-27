import {Path2D} from '@napi-rs/canvas';

// The silhouettes share a floor at y=180. Head pivots and accent contours are authored per character.
const designs={
 glass_widow:{
  placements:["window","doorway"],names:/\b(?:glass widow|veiled (?:woman|widow)|woman in a veil)\b/i,
  body:"M55 44Q37 47 28 62L15 117 25 123 37 94Q32 132 13 174Q43 184 112 177Q88 136 85 97L99 129 106 127 92 66Q87 49 67 44Z",
  head:"M43 41Q36 6 57 5Q79 2 83 28L86 63 72 75 40 66Z",
  accent:"M40 57Q52 78 65 68L56 48Q48 41 49 20Q55 11 63 15Q67 21 65 37L74 62Z",
  marks:"M48 26L55 24 55 28 48 29ZM57 25L62 26 62 28 57 29ZM54 39L60 41 60 43 54 42Z",
  contours:"M45 71Q45 106 28 149M73 77Q78 135 95 165M34 67Q27 76 24 95",
  pivot:[61,48],tone:"#424952",edge:"#899395",face:"#928c81",tilt:.07,tempo:38,size:1.10
 },
 pane_child:{
  placements:["window"],names:/\b(?:pane child|(?:small|little) child (?:behind|outside|at|against) (?:the |a )?(?:glass|window))\b/i,
  body:"M49 94Q38 90 28 96L17 91 14 76 11 76 10 91 7 82 4 83 6 100 27 113 39 109 39 131 49 135 46 160 40 179 55 179 60 156 67 179 82 179 74 164 75 134 83 127 80 106 96 113 114 98 116 83 113 82 109 91 108 76 105 77 104 92 94 98 76 93Z",
  head:"M37 65Q40 45 60 45Q81 46 84 66L81 80Q74 96 59 97Q44 95 38 81Z",
  accent:"M47 69Q62 70 75 60L79 70 75 85Q62 97 49 87Z",
  marks:"M51 72L56 70 58 72 53 74ZM65 69L71 66 72 69 67 71ZM61 82L67 80 68 82 61 84Z",
  contours:"M43 112L47 124 74 124M43 109L47 97M78 107L75 96M12 94L18 103M105 101L111 92",
  pivot:[60,91],tone:"#344247",edge:"#8c9a92",face:"#a19a83",tilt:.115,tempo:25,size:1.58
 },
 pale_passenger:{
  placements:["window","doorway"],names:/\b(?:pale passenger|pale (?:man|woman) with (?:a|an) (?:open|slack) (?:jaw|mouth))\b/i,
  body:"M50 47Q30 48 21 62L19 108 32 115 42 93 41 147 33 179 52 179 59 134 69 179 85 178 78 147 79 94 88 115 101 108 96 63Q87 49 70 47Z",
  head:"M44 41L40 22Q43 5 60 4Q80 3 81 23L78 38 75 51 63 62 51 56Z",
  accent:"M46 24Q52 9 67 11L77 21 75 43 66 55 56 52 48 40Z",
  marks:"M54 29L59 28 59 32 54 32ZM67 28L72 30 72 32 67 32ZM57 41Q63 36 69 41L68 49 62 52 58 48Z",
  contours:"M48 53L59 70 71 52M56 74L62 128M36 61L30 100",
  pivot:[60,50],tone:"#35434b",edge:"#73868a",face:"#b0aba0",tilt:.03,tempo:67,size:1.13
 },
 folded_man:{
  placements:["doorway","pursuit"],names:/\b(?:folded man|(?:bent|folded) (?:man|creature))\b/i,
  body:"M26 48Q34 36 58 40Q84 44 97 61L103 82 100 129 90 144 86 141 93 121 90 92 72 73 60 81 65 113 60 150 63 179 45 179 47 151 41 111 49 83 30 77 19 91 19 119 9 136 5 132 11 113 6 86Z",
  head:"M21 23Q28 14 40 22L43 38Q36 55 18 57L11 48 11 38Z",
  accent:"M16 37Q24 37 38 28L37 42 25 52 17 51Z",
  contours:"M28 46Q44 43 69 50L88 62M14 86L22 75M56 85L52 110 56 127M99 78L97 104",
  pivot:[29,43],tone:"#414043",edge:"#938582",face:"#80746b",tilt:.18,tempo:28,size:1.20
 },
 sack_walker:{
  placements:["pursuit","doorway"],names:/\b(?:sack walker|(?:hooded|sack-headed) (?:walker|figure|stranger))\b/i,
  body:"M45 43Q27 49 17 63L8 113 14 140 23 135 24 111 35 81 31 123 38 142 31 179 48 179 56 145 61 118 70 145 73 179 91 179 87 140 91 111 85 81 94 114 99 143 108 139 106 109 102 62Q92 45 75 44Z",
  head:"M41 43L40 20 49 7 63 1 80 12 83 42 74 52 48 51Z",
  accent:"M47 16L63 7 76 16 74 43 65 48 49 37Z",
  marks:"M60 12L63 13 64 40 61 41Z",
  contours:"M18 96L23 70 32 59M87 57L98 66 103 89M49 55Q48 90 41 109M72 56L69 116",
  pivot:[61,46],tone:"#3f3c36",edge:"#908779",face:"#786652",tilt:.085,tempo:43,size:1.10
 },
 jointed_crawler:{
  placements:["doorway","pursuit"],names:/\b(?:jointed crawler|(?:low|jointed) crawler|(?:four-limbed|four-legged) (?:creature|figure))\b/i,
  body:"M29 129L44 108Q67 95 88 112L103 125 115 162 111 177 103 177 104 165 91 145 76 143 71 157 81 170 78 179 66 175 61 156 57 142 50 144 40 158 34 178 26 179 26 171 32 148 20 151 14 170 4 179 0 171 8 157 12 139Z",
  head:"M17 109Q35 101 40 114L39 129 27 140 16 135 10 128Z",
  accent:"M14 123L23 112 36 114 33 127 24 133 16 130Z",
  contours:"M38 120Q64 99 83 113L91 126M17 143L12 157M36 150L41 140M102 145L108 161",
  pivot:[28,129],tone:"#434748",edge:"#858b81",face:"#837e71",tilt:.19,tempo:18,size:1.38
 },
 empty_coat:{
  placements:["doorway","pursuit","window"],names:/\b(?:empty coat|(?:headless|empty-coated) (?:figure|stranger))\b/i,
  body:"M53 29L58 39 63 31Q83 28 97 49L104 86 109 117 100 122 90 103 82 74 86 125 94 167 76 174 72 180 62 179 59 167 54 178 40 180 33 172 23 170 36 127 38 77 30 100 23 123 14 119 19 83 24 53Q36 34 53 29Z",
  accent:"M46 33Q60 30 73 32L68 44 58 53 50 44Z",
  marks:"M52 36L67 36 64 44 58 48Z",
  contours:"M42 39L35 61 54 85 60 170M75 38L84 63 65 83M36 129L30 164M77 129L85 159",
  pivot:[60,41],tone:"#363c3d",edge:"#8c9390",face:"#585e5d",tilt:.045,tempo:51,size:1.14
 },
 latch_shadow:{
  placements:["shadow"],names:/\b(?:latch shadow|long-fingered shadow)\b/i,
  body:"M44 63Q51 54 64 57L76 62 87 79 96 58 95 34 98 19 101 20 100 42 106 22 110 22 107 43 115 28 118 30 111 54 112 65 99 110 88 118 77 102 78 139 89 180 70 180 62 146 54 180 35 180 46 138 42 101 33 122 25 153 14 155 19 142 20 115 31 78Z",
  head:"M44 44Q41 10 57 7Q73 3 77 24L76 37 69 52 61 60 48 53Z",
  pivot:[59,56],tone:"#252a2c",edge:"#3d4243",tilt:.12,tempo:34,size:1.08
 },
 antler_shadow:{
  placements:["shadow","doorway"],names:/\b(?:antler shadow|(?:antlered|horned) (?:shadow|figure|creature))\b/i,
  body:"M48 65Q35 64 25 80L15 114 12 147 21 149 31 115 42 92 38 132 40 151 31 180 48 180 55 156 62 128 69 156 75 180 91 180 82 149 85 129 77 93 92 113 101 148 111 145 107 111 94 81Q84 65 70 66Z",
  head:"M47 43L38 37 22 30 11 16 13 12 24 23 29 25 24 8 29 7 37 27 47 35 42 19 46 18 54 38 65 38 73 15 78 15 74 33 85 28 90 8 96 8 92 25 98 23 108 12 111 16 101 29 84 37 73 45 69 59 61 68 52 61Z",
  contours:"M54 46L59 55 66 48M39 75L31 87 25 106M82 76L92 88",
  pivot:[60,66],tone:"#353936",edge:"#7b8075",tilt:.095,tempo:54,size:1.16
 },
 backward_guest:{
  placements:["pursuit","doorway","window"],names:/\b(?:backward guest|backward-facing (?:guest|figure|woman|man))\b/i,
  body:"M44 48Q24 53 21 73L18 115 22 139 32 136 34 95 43 83 36 124 44 148 44 166 35 173 35 180 55 180 59 150 62 127 69 156 72 179 94 179 94 173 84 163 84 145 85 121 80 84 90 112 90 136 102 138 103 111 98 65Q87 52 73 48Z",
  head:"M40 37Q34 18 47 8Q57 1 71 6Q85 10 88 27L79 30 86 38 79 43 72 55 56 51 52 57 46 51 46 41Z",
  accent:"M65 13Q75 12 82 24L77 32 81 37 73 41 71 50 65 47 67 36 64 30Z",
  marks:"M70 27L76 26 76 28 71 29Z",
  contours:"M59 57L60 75 57 92 61 112M31 66Q40 80 47 82M92 70Q83 76 75 83M45 150L50 167",
  pivot:[61,50],tone:"#414752",edge:"#939590",face:"#8f817a",tilt:.20,tempo:57,size:1.09
 }
};

const horrorCast=Object.freeze(Object.fromEntries(Object.entries(designs).map(([id,d])=>[id,Object.freeze({
 ...d,body:new Path2D(d.body),head:d.head?new Path2D(d.head):null,accent:d.accent?new Path2D(d.accent):null,
 marks:d.marks?new Path2D(d.marks):null,contours:d.contours?new Path2D(d.contours):null
})])));
export {horrorCast};
