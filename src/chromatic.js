// Each column reads top to bottom in the reflection, so a drag across
// the board sweeps across the spectrum and the light stays under your hand.
const hues=[3,15,29,45,84,130,154,169,186,201,218,237,255,277,308,334]
const hsl=(h,s,l,a=1)=>`hsl(${h} ${s}% ${l}% / ${a})`
export function lamp(col,row,cols,rows){
  const index=col*rows+row,count=cols*rows
  const hue=count===1?186:hues[Math.round(index*15/(count-1))]
  return {index,hue,heat:0,echo:0}
}

export function tickLight(cell,dt,paused){
  const lamp=cell.light
  if(paused){
    lamp.heat=lamp.echo=Number(cell.down)
    cell.age=2
    return
  }
  // Even a tap shorter than one frame gets the full attack. The reflected
  // light follows the key more slowly and persists past the spring return.
  if(cell.down||cell.age<.105)lamp.heat=1
  else lamp.heat*=Math.exp(-dt*3.9)
  lamp.echo+=(lamp.heat-lamp.echo)*(1-Math.exp(-dt*(lamp.heat>lamp.echo?19:5.4)))
  if(lamp.heat<.002)lamp.heat=0
  if(lamp.echo<.002)lamp.echo=0
}

export function edge(cell,light){
  const {hue,heat}=cell.light
  return hsl(hue,light?88:100,light?32:65,.52+.48*Math.sqrt(heat))
}

// Work in the same switch-local coordinates as the line drawing.
export function illuminate(ctx,cell,x,y,light,opacity){
  const {hue:h,heat}=cell.light
  const flash=heat*Math.exp(-cell.age*9)
  const strength=heat**.78
  ctx.save()
  ctx.translate(x,y)
  ctx.beginPath()
  ctx.roundRect(-.365,-.365,.73,.73,.069)
  const fill=ctx.createLinearGradient(0,-.36,0,.36)
  fill.addColorStop(0,hsl(h,100,light?47:61))
  fill.addColorStop(.36,hsl(h,100,light?46:51))
  fill.addColorStop(1,hsl(h,98,light?30:20))
  ctx.fillStyle=fill
  ctx.globalAlpha=opacity*Math.min(1,(light?.31:.184)+.09*cell.hover+(light?.69:.816)*strength)
  ctx.fill()
  if(heat>0){
    // A white core at contact cools into a saturated pool of light.
    const core=ctx.createRadialGradient(0,-.1,0,0,-.1,.44)
    core.addColorStop(0,hsl(h,100,99,(light?.8:.64)+.35*flash))
    core.addColorStop(.35,hsl(h,100,85,.47+.46*flash))
    core.addColorStop(.74,hsl(h,100,64,.25))
    core.addColorStop(1,hsl(h,100,50,0))
    ctx.fillStyle=core
    ctx.globalAlpha=opacity*strength
    ctx.fill()
  }
  ctx.restore()
}

export function halo(ctx,cell,x,y,light,opacity){
  if(!cell.light.heat)return
  const {hue:h,heat}=cell.light
  ctx.save()
  ctx.translate(x,y)
  ctx.globalCompositeOperation=light?'multiply':'lighter'
  const spill=ctx.createRadialGradient(0,0,.13,0,0,.94)
  spill.addColorStop(0,hsl(h,100,50,.32))
  spill.addColorStop(.48,hsl(h,100,50,.2))
  spill.addColorStop(1,hsl(h,100,50,0))
  ctx.globalAlpha=opacity*heat**.78*(light?.42:.87)
  ctx.fillStyle=spill
  ctx.fillRect(-.94,-.94,1.88,1.88)
  ctx.restore()
}

export function reflection(ctx,cells,cols,rows,light,opacity){
  ctx.save()
  ctx.translate(0,rows/2+.117+.028*cols)
  const slot=.94*cols/cells.length
  const w=Math.min(slot*.84,cols*.36)
  const height=cols*.102
  for(const cell of cells){
    const {hue:h,index,echo}=cell.light
    const x=(index-(cells.length-1)/2)*slot
    const length=height*(.039+.961*echo)
    ctx.globalAlpha=opacity*(.59+.41*echo)
    const bar=ctx.createLinearGradient(0,0,0,length)
    bar.addColorStop(0,hsl(h,100,light?34:79))
    bar.addColorStop(.28,hsl(h,100,light?40:58))
    bar.addColorStop(1,hsl(h,100,light?48:45,.32))
    ctx.fillStyle=bar
    ctx.beginPath()
    ctx.roundRect(x-w/2,0,w,length,Math.min(.018*cols,w*.12,length*.22))
    ctx.fill()
    if(echo>0){
      ctx.globalAlpha=opacity*echo
      ctx.fillStyle=hsl(h,100,light?31:86)
      ctx.fillRect(x-w*.45,0,w*.9,.005*cols)
    }
  }
  ctx.restore()
}
