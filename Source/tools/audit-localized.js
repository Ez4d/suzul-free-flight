const fs=require('fs');const html=fs.readFileSync('web/index.html','utf8');
// strip data URIs for text audit
let clean=html.replace(/data:[^'"`]+/g,'DATA');
const bad=['Ses','Ayarlar','SERBEST','UÇUŞ','Uçuşa','km/sa','Duraklat','Göstergeleri','Kamera değiştir','Hızlanmak','Kapat','Gökyüzü','Hareket bulanıklığı','Rüzgâr','Müzik','Ana menü','Devam et','Gün batımı','Gündüz','Alacakaranlık','Yön vermek','Takip kamerası','Yakın kamera','Birinci şahıs','"KD"','"GD"','"GB"','"KB"','Oyun başlatılamadı','Serbest uçuş','uçuş'];
for(const b of bad){const i=clean.indexOf(b); console.log((i>=0?'FOUND ':'ok    ')+b+(i>=0?' @'+i+' '+JSON.stringify(clean.slice(i-40,i+60)):''));}
console.log('non-ascii chars remaining:', [...new Set([...clean].filter(c=>c.charCodeAt(0)>127))].map(c=>`${c} U+${c.charCodeAt(0).toString(16)}`).join(', '));
const tail=clean.slice(clean.indexOf('window.pauseFlight')-30, clean.indexOf('window.pauseFlight')+460); console.log('\nhelper snippet:',tail);
