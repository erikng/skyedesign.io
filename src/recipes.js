const volume = [250,500,750,1000,1250,1500,1750,2000]
export const layouts = [[1,1],[2,1],[2,2],[3,2],[3,3],[4,4]]

// Preview the same round-tipped droppers and Glacial concentrates as the native apps.
export function settings(index,step,preset){
  if(!index){
    const [cols,rows]=layouts[step]
    return {mode:'Layout',max:layouts.length,cols,rows,name:'MX',value:cols+' × '+rows}
  }
  const ml=volume[step]
  const shared={mode:'Water',max:volume.length,ml,value:ml+' mL'}
  if(index===1){
    const ppm=[[36,36,9,9],[60,0,25,0]][preset]
    const drops=ppm.map((n,k)=>Math.round(n*(k<2?1:2)*(ml/4500)*.56))
    return {...shared,name:['Bright & Juicy','Light & Bright'][preset],
      data:['Calcium','Magnesium','Potassium','Sodium'].map((mineral,i)=>[mineral,drops[i]])}
  }
  const hard=ml*50/1000
  const buffer=ml*[.3,.5][preset]/1000
  const round=x=>String(Number(x.toFixed(3)))
  return {...shared,name:['Glacial / Light roast','Glacial / Tea'][preset],
    data:[['Hardness',round(hard)],['Buffer',round(buffer)],['Water',round(ml-hard-buffer)]]}
}
