const menu=document.querySelector('nav'), toggle=document.querySelector('#toggle')
toggle.onclick=()=>toggle.setAttribute('aria-expanded',menu.classList.toggle('open'))
menu.onclick=()=>{menu.classList.remove('open');toggle.setAttribute('aria-expanded','false')}
document.querySelectorAll('.eye').forEach(b=>b.onclick=()=>{
 const input=b.previousElementSibling
 input.type=input.type==='password'?'text':'password'
 b.ariaLabel=input.type==='text'?'Скрыть пароль':'Показать пароль'
})
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
let flakes
function resize(){
 canvas.width=innerWidth;canvas.height=innerHeight
 flakes=Array.from({length:innerWidth/12},()=>[Math.random()*innerWidth,Math.random()*innerHeight,Math.random()*1.7+.4])
}
resize()
addEventListener('resize',resize)
function draw(){
 ctx.clearRect(0,0,innerWidth,innerHeight)
 for(const f of flakes){
 ctx.fillStyle='rgba(219,225,255,'+f[2]*.26+')'
 ctx.beginPath();ctx.arc(f[0]+Math.sin(f[1]/60)*10,f[1],f[2],0,7);ctx.fill()
 f[1]=(f[1]+f[2]*.17)%innerHeight
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(draw)
}
draw()
