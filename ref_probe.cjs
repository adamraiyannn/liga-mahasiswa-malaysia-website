const fs=require('fs');
const html=fs.readFileSync('ref_index.html','utf8');
const m=html.match(/<script type="module" src="([^"]*IntroHeroTitle[^"]*)"/);
console.log('script:', m?m[1]:'none');
const css=(html.match(/<link rel="stylesheet" href="([^"]*Layout[^"]*)"/)||[null,null])[1];
console.log('css:', css);
const cspath=(html.match(/<link rel="canonical" href="([^"]+)"/)||[null,null])[1];
console.log('canonical:', cspath);
