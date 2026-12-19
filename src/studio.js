import {design} from './scenes.js'
import {settings} from './recipes.js'

const $=s=>document.querySelector(s)
const root=document.documentElement
const sections=[...document.querySelectorAll('.story > *')]
const links=[...document.querySelectorAll('.project')]
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const theme=$('#theme'),play=$('#motion'),surface=$('#gesture')
const labels=[
  'Send a wave through the Skye mark',
  'Fidget switches',
  'Dispense a mineral drop',
  'Swirl the concentrate into the water'
]
let page=0,stopped=motion.matches
root.classList.add("ready")
const art=design($('canvas'))
if(!art){
  $('.field').remove()
  play.remove()
}

function choices(index){
  const section=sections[index]
  const step=Number(section.querySelector('.amount').value)
  const preset=Number(section.querySelector('.recipe')?.value||0)
  const state=settings(index-1,step,preset)
  const amount=index===1?step:step*2+preset
  if(index===3){
    section.querySelector('output').textContent=state.data.map(([name,n])=>n+'\u00a0mL\u00a0'+name.toLowerCase()).join(' · ')
  }
  return amount
}
function pause(stop){
  stopped=stop
  root.classList.toggle('paused',stop)
  play.title=stop?'Play motion':'Pause motion'
  play.setAttribute('aria-label',play.title)
  surface.disabled=stop&&!page
  art?.pause(stop)
}
function show(next,animate=true){
  page=next
  if(page)root.dataset.project=sections[page].id
  else delete root.dataset.project
  links.forEach((link,i)=>{
    if(i+1===page){
      link.setAttribute('aria-current','true')
      link.setAttribute('aria-label',sections[page].getAttribute('aria-label')+', back to Skye Design')
      link.setAttribute('href','#studio')
    }else{
      link.removeAttribute('aria-current')
      link.removeAttribute('aria-label')
      link.setAttribute('href','#'+sections[i+1].id)
    }
  })
  sections.forEach((s,i)=>{s.hidden=page!==i})
  surface.setAttribute('aria-label',labels[page])
  surface.disabled=stopped&&!page
  const section=sections[page]
  if(animate&&!stopped){
    section.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
      {duration:460,easing:'cubic-bezier(.2,.75,.2,1)'})
  }
  const value=page?choices(page):0
  if(animate)art?.setPage(page,value)
  if(animate&&window.scrollY>0)window.scrollTo(0,0)
}
function byLocation(){
  return Math.max(0,sections.findIndex(s=>s.id===location.hash.slice(1)))
}
function navigate(next){
  if(page===next)return
  history.pushState(null,'',next?'#'+sections[next].id:'#studio')
  show(next)
}
for(const [i,link] of [$('#home'),...links].entries()){
  link.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    e.preventDefault()
    navigate(i===page?0:i)
  })
}
window.addEventListener('hashchange',()=>show(byLocation()))
window.addEventListener('keydown',e=>{
  if(document.querySelector('#tuning:popover-open'))return
  if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('select,input,textarea'))return
  if(e.key==='Escape'&&page)navigate(0)
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    navigate((page+(e.key==='ArrowRight'?1:3))%4)
  }
})
$('.story').addEventListener('change',e=>{
  if(page&&e.target.matches('select')){
    const amount=choices(page)
    art?.change(amount)
  }
})
motion.addEventListener('change',()=>pause(motion.matches))
play.addEventListener('click',()=>pause(!stopped))
theme.addEventListener('click',()=>{
  const light=root.classList.toggle('light')
  theme.setAttribute('aria-pressed',String(light))
  art?.paper(light)
})
show(0,false)
pause(stopped)
if(byLocation())show(byLocation())
