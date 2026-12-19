export const roots=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B']

// Intervals are semitones above the chosen root, excluding the next octave.
export const scales=[
  ['Major',           [0,2,4,5,7,9,11]],
  ['Minor',           [0,2,3,5,7,8,10]],
  ['Major pentatonic',[0,2,4,7,9]],
  ['Minor pentatonic',[0,3,5,7,10]],
  ['Blues',           [0,3,5,6,7,10]],
  ['Harmonic minor',  [0,2,3,5,7,8,11]],
  ['Dorian',          [0,2,3,5,7,9,10]],
  ['Mixolydian',      [0,2,4,5,7,9,10]]
]

export function noteFor(i,cols,rows,root,scale){
  const steps=scales[scale][1]
  const index=(rows-1-Math.floor(i/cols))*cols+i%cols
  // For a seven-note scale, the two eight-pad groups share their middle
  // tonic. Five- and six-note scales keep climbing without skipping notes.
  const shared=steps.length===7&&rows===4&&index>=8
  const step=shared?index-1:index
  const base=rows<3?60:48
  const midi=base+root+12*Math.floor(step/steps.length)+steps[step%steps.length]
  return {hz:440*2**((midi-69)/12),bright:index>=8}
}

export function tuning(){
  const panel=document.querySelector('#tuning')
  const button=document.querySelector('#key')
  let root=0,scale=0
  function position(){
    if(!panel.matches(':popover-open'))return
    const pad=12,b=button.getBoundingClientRect()
    const w=panel.offsetWidth,h=panel.offsetHeight
    const left=Math.min(innerWidth-w-pad,Math.max(pad,b.left-16))
    const top=b.top-h-pad>0?b.top-h-5:Math.min(innerHeight-h-pad,b.bottom+5)
    panel.style.left=left+'px'
    panel.style.top=Math.max(pad,top)+'px'
  }
  function read(){
    root=Number(panel.querySelector('[name=root]:checked').value)
    scale=Number(panel.querySelector('[name=scale]:checked').value)
    const selected=roots[root]+' '+scales[scale][0].toLowerCase()
    const short=selected.replace('major pentatonic','maj. pent.').replace('minor pentatonic','min. pent.').replace('harmonic minor','harm. minor')
    button.textContent=innerWidth>=1200?selected:short
    button.title=selected
    button.setAttribute('aria-label',button.textContent+', change key and scale')
    position()
  }
  read()
  panel.addEventListener('change',read)
  panel.addEventListener('toggle',position)
  window.addEventListener('resize',read)
  window.addEventListener('scroll',position,{passive:true})
  return (i,cols,rows)=>noteFor(i,cols,rows,root,scale)
}
