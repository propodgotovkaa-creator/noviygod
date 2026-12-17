// Run with Node.js to create the offline edition next to this folder.
const fs=require('node:fs');
process.chdir(__dirname);
const read=file=>fs.readFileSync(file,'utf8');
const data=(file,type)=>'data:'+type+';base64,'+fs.readFileSync(file).toString('base64');
const css=read('style.css').replace('assets/Rubik-Bold.ttf',()=>data('assets/Rubik-Bold.ttf','font/ttf'));
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="style\.css(?:\?v=\d+)?">/,()=>'<style>'+css+'</style>')
  .replace(/assets\/[a-z]+\.webp/g,path=>data(path,'image/webp'))
  .replace('assets/adeste.mp3',()=>data('assets/adeste.mp3','audio/mpeg'))
  .replace(/<script src="([a-z]+\.js)(?:\?v=\d+)?"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>')
  .replace('</body>',()=>'<!-- '+read('assets/OFL.txt').replaceAll('--','- -')+' -->\n</body>');
fs.writeFileSync('../Новогодний городок.html',html);
