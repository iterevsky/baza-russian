// Петербургский экслибрис. Рисунок собирается один раз, без шрифтов и внешних изображений.
const ink='#103f37', deep='#092f2b', moss='#225149', jade='#5f8876', mint='#a6b79a';
const brass='#c39755', gold='#e6be77', pale='#f6dca3', paper='#ffedc1';
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const round=n=>Math.round(n*10)/10;
const path=(d,stroke=gold,w=1,fill='none')=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+w+'" fill="'+fill+'"/>';
const group=(transform,s)=>'<g transform="'+transform+'">'+s+'</g>';
const mirrored=(x,s)=>s+group('translate('+2*x+' 0) scale(-1 1)',s);
const star=(x,y,r)=>group('translate('+x+' '+y+') scale('+r+')',path('M0 -1Q.06 -.07 .65 0Q.06 .07 0 1Q-.06 .07 -.65 0Q-.06 -.07 0 -1Z','none',0,pale));

function sky(){
 const sun=repeat(36,i=>{
  const y=1+i*2.7,arc=Math.sqrt(87**2-(y-87)**2);
  return path('M'+round(-arc)+' '+round(y)+'H'+round(arc),i%4===0?gold:brass,round(1.6-.018*i));
 });
 const rays=repeat(61,i=>{
  const angle=i*3-90,len=i%10===0?20:i%5===0?11:4;
  return group('rotate('+angle+')',path('M0 -94v-'+len,i%5===0?gold:brass,.7));
 });
 const clouds=path('M39 128h74m-60-4h17m-10-4h39m-13-4h36m-18-5h26m-19-5h26m-16-5h38M306 114h71m12 5h-67m12 5h68m-59 4h23M316 110h27M65 89h42m-49 4h35M330 72h30m-16 4h38',jade,.9)+
 path('M63 116q7-6 17-3q9-10 22-6q9-11 21-10h26M294 103h30q11-10 27-1q10-1 18 7h18M47 133h43m274-1h57',mint,.8);
 const birds=path('M87 69q9 0 14 5q4-9 16-11q-12 5-15 13q-6-5-15-7ZM109 78q8 0 11 4q3-7 12-8q-10 4-11 10q-6-4-12-6ZM314 65q6-1 10 3q3-7 11-9q-7 4-10 11q-5-4-11-5Z',pale,.5,pale);
 return group('translate(225 141)',rays+path('M-91 3A91 91 0 0 1 91 3',gold,1.2)+group('translate(0 -87)',sun))+
 clouds+birds+star(158,39,5)+star(295,24,3.9)+star(69,100,3)+star(361,89,5)+star(107,47,2.5)+star(315,93,2.4);
}

function skyline(){
 const roofs=repeat(18,i=>{
  const x=50+i*19,y=145-(i*7)%17;
  return group('translate('+x+' '+y+')',
   path('M0 24V0l4-4h5v-4h2v4h4l5 4v24',jade,.8,ink)+path('M0 0h19M2 3h15',mint,.68)+
   path('M3 6v3m4-3v3m4-3v3m4-3v3m-12 3v3m4-3v3m4-3v3m4-3v3',jade,1.5));
 });
 const shore=mirrored(225,path('M37 156h28l5-5h26l6 3h20v-7h18v-4h57v19H37',mint,.9,ink)+
  path('M53 159h138m-87-4h33m-13-5h13m6-3h37m-39 3h28',brass,.8)+
  path('M54 155v-6l3-2 2 2v6m8-2v-8m12 5v-8m24 10v-7m29 0v-22m-2 6 2-5 2 5',gold,.8));
 const spire=path('M111 144v-17l4-4v-7l2-4 1-23 1 23 2 4v7l4 4v17',gold,.9,ink)+
  path('M112 128h12m-9-5h6m-6-6h6M114 131v9m4-9v9m4-9v9M118 92v-5l6 2-6 1',brass,.85);
 const dome=path('M310 145v-19h2q0-9 8-12v-6 6q8 3 8 12h2v19M311 126h18m-18 3h18m-14 2v11m5-11v11m5-11v11',mint,.9,ink);
 return roofs+spire+dome+shore;
}

function cathedral(){
 // Барабан, золочёный купол и две угловые звонницы.
 const bell=path('M160 159v-26h-2v-3h4v-13h-2v-2h2q0-8 7-9v-4h3v4q7 1 7 9h2v2h-2v13h4v3h-2v26Z',gold,1,ink)+
  path('M163 115h15q0-7-7-8q-7 1-8 8Z','none',0,brass)+
  path('M170.5 102v-8m-2 3h4m-11 20h19m-18 13h17m-14-12v10m3 0v-6q3-6 5 0v6m3-10v10m-14 7h16m-14 4v17m5-17v17m5-17v17',pale,.95);
 const drum=path('M190 159v-26l4-3v-26h-3v-4h3q1-26 26-35v-3h1V51l2-4h4l2 4v11h1v3q25 9 26 35h3v4h-3v26l4 3v26Z',gold,1.35,ink)+
 path('M225 46V35m-3 4h6m-7 13h8m-5 2v6m2-6v6m-8 3h14M194 99q3-28 30-33h2q27 5 30 33Z',gold,1)+
 path('M196 98q6-24 28-30q-9 7-10 30Z','none',0,brass)+
 mirrored(225,repeat(5,i=>path('M224 66Q'+(219-i*5)+' 75 '+(221-i*6)+' 99',i<2?pale:i===2?ink:gold,.95)))+
 path('M225 67V99M192 101h66m-67 3h68m-65 3h62M194 126h62m-64 3h66',pale,1.1)+
 repeat(13,i=>group('translate('+(195+5*i)+' 109)',path('M0 0v16m-1.25-16h2.5m-2.5 16h2.5',i>8?brass:pale,1.25)+path('M1.6 3v10',jade,.7)));
 const face=path('M175 164v-24h-3v-2l53-18 53 18v2h-3v24Z',gold,1.25,deep)+
 path('M175 137h100m-92-2 42-12 42 12ZM174 141h102m-99 2h96M171 164h108m-103-3h98',pale,1.15)+
 path('M195 133h11l7-3 5 2 7-5 9 5 3-3 9 4h9',brass,1.6)+
 repeat(12,i=>group('translate('+round(181+i*8)+' 145)',
  path('M-2.3 0h4.6M-1 1v13m-1.5 0h5',pale,1.65)+path('M1 1v12',brass,1.05)));
 return mirrored(225,bell)+drum+face;
}

function river(){
 const bridge=mirrored(225,path('M34 170h82v-6h23v-3h86v16h-86v-2h-26v2H34',jade,.9,ink)+
  path('M54 167l62-1m6-4h15m4-4h84M32 170h80m22-3h91',mint,.9)+
  path('M64 177q24-11 48 0m5 0q20-14 40 0m3 0q25-16 50 0m3 0q12-9 24 0',gold,1.1)+
  path('M39 178h186M54 181h99m41 0h31',mint,1));
 const ripples=repeat(58,i=>{
  const y=181+(i*7)%23,x=97+((i*53)%230);
  return path('M'+x+' '+y+'h'+(3+(i*11)%17),x>194&&x<245?gold:jade,.75+i%3*.12);
 });
 return bridge+path('M80 179h290l-18 27H97Z','none',0,ink)+ripples+
 path('M42 182h49m-28 4h56m249-5h36m-57 4h44m-190 5h24m-3 6h37m-47-11h19m-43 15h23',mint,.75);
}

function book(){
 const half=path('M220 263Q149 217 38 240L80 190Q154 167 220 200Z',gold,1.1,deep)+
 path('M220 275Q139 235 17 252L72 194L220 224Z',gold,1.3,deep)+
 path('M18 255Q131 237 209 275m-185-22 2 3m6-4 2 3M36 241Q143 213 220 264L220 271Q139 225 26 247Z',brass,.95,ink)+
 repeat(7,i=>path('M'+(26+i*2)+' '+(247-i*2.5)+'Q'+(145+i*2)+' '+(226-i*4)+' 220 '+(271-i*2.2),i%2===1?gold:mint,.95))+
 path('M220 260C175 218 104 211 38 235L84 181C137 164 189 173 220 203Z',paper,1.4,moss)+
 path('M220 259C183 215 122 202 49 225L91 177Q173 150 220 205Z',pale,1.7,ink)+
 path('M220 258C187 213 138 194 60 215L103 172C146 159 202 172 220 205Z',paper,1.35,moss)+
 path('M220 258C194 214 143 187 69 207L110 166C151 157 207 174 220 207Z',paper,1.6,ink)+
 path('M218 252Q173 192 79 203L113 169Q185 159 218 207Z',jade,.65,moss)+
 repeat(11,i=>path('M'+(113-i*2.7)+' '+(172+i*2.6)+'Q'+round(174-i*.7)+' '+(166+i*2.5)+' 214 '+(207+i*3.4),i%4===0?mint:jade,.8))+
 path('M104 174L63 213M99 174L56 218m30-34-41 45m35-36-43 45m32-33-36 36',gold,.9);
 const ribbon=path('M271 215Q283 210 296 208L327 282L313 278L304 290Z',pale,1,brass)+
 repeat(7,i=>path('M'+(272.5+i*.8)+' '+(216+i*1.8)+'l22-6',ink,round(1.35-i*.16)))+
 path('M275 215L305 284M293 209L322 278',deep,1)+path('M277 215L305 279m-14-69 28 66',pale,.75);
 return path('M64 269h70m-88-5h40m246 3h55m-24-5h39M99 274h42m129 0h64M179 290h82m-67 4h52',jade,.75)+
 mirrored(220,half)+path('M207 275q13 12 26 0m-26-4q13 15 26 0m-24-4q11 10 22 0M220 204v55',gold,1.55)+ribbon;
}
const cover='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 320" aria-hidden="true" focusable="false" fill="none" stroke-linecap="round" stroke-linejoin="round">'+group('translate(-5 0)',sky()+skyline()+cathedral()+river())+book()+'</svg>';
export function courseArt(){return cover}
