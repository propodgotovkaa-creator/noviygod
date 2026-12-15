// Run with Node.js to create the offline edition next to this folder.
const fs=require('node:fs');
process.chdir(__dirname);
const read=file=>fs.readFileSync(file,'utf8');
const data=(file,type)=>'data:'+type+';base64,'+fs.readFileSync(file).toString('base64');
const css=read('style.css').replace('assets/Rubik-Bold.ttf',()=>data('assets/Rubik-Bold.ttf','font/ttf'));
const html=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('assets/square.webp',()=>data('assets/square.webp','image/webp'))
  .replace('<script src="town.js"></script>',()=>'<script>'+read('town.js')+'</script>')
  .replace('</body>',()=>'<!-- '+read('assets/OFL.txt').replaceAll('--','- -')+' -->\n</body>');
fs.writeFileSync('../Новогодний городок.html',html);
