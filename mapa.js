const en=document.documentElement?.lang==='en'
const $ = (selector, root = document) => root.querySelector(selector)
const all = (selector, root = document) => [...root.querySelectorAll(selector)]

function mapDirectory(section,signal){
  const open=$('.map-open',section)
  const directory=$('.map-directory',section.parentElement)
  const close=$('button',directory)
  const dialog=document.createElement('dialog')
  // Nunca retirar da página uma ligação que alguém já está a usar.
  if(typeof dialog.showModal!=='function'||directory.contains(document.activeElement))return
  dialog.className='map-dialog'
  dialog.setAttribute('role','dialog')
  dialog.setAttribute('aria-modal','true')
  dialog.setAttribute('aria-labelledby','map-list-title')
  const placeholder=document.createComment('map-directory')
  directory.before(placeholder)
  signal?.addEventListener('abort',()=>{
    stopPositioning()
    placeholder.replaceWith(directory)
    close.hidden=open.hidden=true
    dialog.remove()
  },{once:true})
  section.append(dialog)
  dialog.append(directory)
  close.hidden=open.hidden=false
  const viewport=window.visualViewport
  let frame=0
  function position(){
    const rect=section.getBoundingClientRect()
    const x=viewport?.offsetLeft||0,y=viewport?.offsetTop||0
    const width=viewport?.width||innerWidth,height=viewport?.height||innerHeight
    const desktop=innerWidth>=1024
    const top=Math.max(y,rect.top)
    const visible=Math.min(y+height,rect.bottom)-top
    const panelHeight=desktop?Math.min(height,Math.max(300,visible)):height*.75
    const panelWidth=desktop?Math.min(380,width):width
    const panelTop=desktop?Math.max(y,Math.min(top,y+height-panelHeight)):y+height-panelHeight
    const left=desktop?Math.max(x,Math.min(rect.right-panelWidth,x+width-panelWidth)):x
    dialog.style.setProperty('inset',`calc(${panelTop}px + env(safe-area-inset-top, 0px)) auto auto calc(${left}px + env(safe-area-inset-left, 0px))`)
    dialog.style.setProperty('width',`calc(${panelWidth}px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))`)
    dialog.style.setProperty('height',`calc(${panelHeight}px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))`)
  }
  function schedulePosition(event){
    if(event?.target instanceof Node&&dialog.contains(event.target))return
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(dialog.open)position()})
  }
  function stopPositioning(){
    window.removeEventListener('scroll',schedulePosition,true)
    window.removeEventListener('resize',schedulePosition)
    viewport?.removeEventListener('scroll',schedulePosition)
    viewport?.removeEventListener('resize',schedulePosition)
    if(frame)cancelAnimationFrame(frame)
    frame=0
  }
  open.addEventListener('click',()=>{
    dialog.showModal()
    position()
    window.addEventListener('scroll',schedulePosition,{capture:true,passive:true})
    window.addEventListener('resize',schedulePosition,{passive:true})
    viewport?.addEventListener('scroll',schedulePosition,{passive:true})
    viewport?.addEventListener('resize',schedulePosition,{passive:true})
    close.focus({preventScroll:true})
  },signal?{signal}:undefined)
  close.addEventListener('click',()=>dialog.close())
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
  // showModal repõe o foco nativamente. Não o roubar se já houve outro Tab.
  dialog.addEventListener('close',()=>{
    if(dialog.open)return
    stopPositioning()
    if(document.activeElement===document.body)open.focus()
  })
  dialog.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return
    const last=all('li:not([hidden]) a',directory).at(-1)||close
    if(e.target===(e.shiftKey?close:last)){
      e.preventDefault()
      const target=e.shiftKey?last:close
      target.focus()
    }
  })
}
function centerMapCard(card,behavior){
  // Older browsers ignore container and would scroll the entire page.
  const row=card.parentElement
  let nearest=false
  const probe=document.createElement('div')
  probe.scrollIntoView({get container(){nearest=true;return 'nearest'}})
  if(nearest)card.scrollIntoView({inline:'center',block:'nearest',behavior,container:'nearest'})
  else row.scrollBy({left:card.getBoundingClientRect().left+card.offsetWidth/2-row.getBoundingClientRect().left-row.clientWidth/2,behavior})
}
const mapCredits=`<small class="map-credits"><a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ${en?'Terrain':'Relevo'}: <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen/Terrarium (AWS Open Data)</a> · <a href="https://maplibre.org/">MapLibre</a></small>`
const ZOOM_CARTAO = 11.5
const locale=en?{}:{
  'Map.Title':'Mapa de atividades',
  'Marker.Title':'Ponto no mapa',
  'NavigationControl.ZoomIn':'Ampliar o mapa',
  'NavigationControl.ZoomOut':'Reduzir o mapa',
  'NavigationControl.ResetBearing':'Arrasta para rodar o mapa ou clica para voltar a apontar para norte',
  'FullscreenControl.Enter':'Abrir em ecrã inteiro',
  'FullscreenControl.Exit':'Sair do ecrã inteiro',
  'Popup.Close':'Fechar',
  'CooperativeGesturesHandler.MobileHelpText':'Usa dois dedos para mover o mapa',
  'CooperativeGesturesHandler.WindowsHelpText':'Mantém a tecla Ctrl premida e usa a roda do rato para ajustar a escala do mapa',
  'CooperativeGesturesHandler.MacHelpText':'Mantém a tecla ⌘ premida e usa a roda do rato para ajustar a escala do mapa'
}
function probeWebGL(){
  let canvas
  try{canvas=document.createElement('canvas')}catch{return null}
  for(const type of ['webgl2','webgl']){
    let gl
    try{gl=canvas.getContext(type)}catch{continue}
    if(!gl)continue
    // Libertar apenas o contexto de teste. A extensão é opcional.
    try{gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
    return type
  }
  return null
}
function pointContent({name,google}){
  const title=document.createElement('strong')
  title.textContent=name
  const actions=document.createElement('div')
  actions.className='map-popup-actions'
  const link=document.createElement('a')
  link.href=google
  link.target='_blank'
  link.rel='noopener'
  link.textContent='Google Maps'
  link.setAttribute('aria-label',`Google Maps · ${name} (${en?'opens in a new window':'abre numa nova janela'})`)
  actions.append(link)
  return {title,actions,link}
}
const canStart=section=>!section.classList.contains('map-failed')&&!section.dataset.loaded
let loadingMapLibre
export async function initMaps(sections,fail,signal) {
  if(!sections.some(canStart))return
  const contextType=loadingMapLibre?.contextType??probeWebGL()
  if(!contextType){fail();return}
  if(!loadingMapLibre&&(!window.maplibregl||(document.head.querySelector&&!document.head.querySelector('link[href="/vendor/maplibre/maplibre-gl.css"]')))){
    const css=document.createElement('link')
    css.rel='stylesheet'
    css.href='/vendor/maplibre/maplibre-gl.css'
    const script=document.createElement('script')
    script.src='/vendor/maplibre/maplibre-gl.js'
    const assets=window.maplibregl?[css]:[css,script]
    signal?.addEventListener('abort',()=>{assets.forEach(asset=>asset.remove?.());loadingMapLibre=null},{once:true})
    const ready=Promise.all(assets.map(asset=>new Promise((resolve,reject)=>{
      asset.onload=resolve
      asset.onerror=reject
      document.head.append(asset)
    }))).catch(error=>{assets.forEach(asset=>asset.remove?.());throw error}).finally(()=>{if(loadingMapLibre?.ready===ready)loadingMapLibre=null})
    loadingMapLibre={contextType,ready}
  }
  // Mesmo com o JS disponível, o CSS pode estar pendente e o prazo pode expirar.
  if(loadingMapLibre)await loadingMapLibre.ready
  // O MapLibre não tenta WebGL 1 se a chamada a WebGL 2 lançar uma exceção.
  const canvasContextAttributes=contextType==='webgl'?{contextType}:undefined
  for(const section of sections){
    if(signal?.aborted)return
    if(!canStart(section))continue
    if(!window.maplibregl){fail();return}
    section.dataset.loaded='true'
    let map,credits
    signal?.addEventListener('abort',()=>{
      map?.remove()
      credits?.remove()
      delete section.dataset.loaded
      delete section.dataset.tiles
      delete section.dataset.idle
    },{once:true})
    try{
      const data=JSON.parse($('.map-data',section).textContent)
      const small=section.classList.contains('small-map')
      const sheetMode=matchMedia('(max-width: 767px)')
      const center=small?(section.dataset.mapCenter?.split(',').map(Number)||[-8.16,40.13]):(sheetMode.matches?[-8.245,40.11]:[-8.16,40.13])
      const home=section.hasAttribute('data-map-home')
      const palette=getComputedStyle(section)
      const color=name=>palette.getPropertyValue('--'+name).trim()
      const forest=color('surface-0'),land=color('surface-2'),shade=color('map-shade')
      const styleUrl='https://tiles.openfreemap.org/styles/liberty'
      const container=$('.map-canvas',section)
      if(small)container.inert=true
      map=new maplibregl.Map({container,canvasContextAttributes,style:null,center,zoom:small?13:(sheetMode.matches?9:11),pitch:small&&!sheetMode.matches?55:35,bearing:0,cooperativeGestures:true,pixelRatio:Math.min(devicePixelRatio,2),locale,attributionControl:false,fadeDuration:0})
      // Aplicar a paleta antes de o MapLibre desenhar o primeiro mosaico.
      map.setStyle(styleUrl,{transformStyle:(_,style)=>{
        tintLayers(style.layers)
        return style
      }})
      section.insertAdjacentHTML('afterend',mapCredits)
      credits=section.nextElementSibling
      map.addControl(new maplibregl.NavigationControl({visualizePitch:true}))
      // Nas fichas, o painel taparia o quarto botão da coluna da direita.
      map.addControl(new maplibregl.FullscreenControl(small?{}:{container:section}),small?'top-left':undefined)
      const markers=[]
      const motion=matchMedia('(prefers-reduced-motion: reduce)')
      const duration=ms=>motion.matches?0:ms
      let sheet,sheetSizes,selection,sheetPadding,expanded,pending
      const popup=new maplibregl.Popup({anchor:'bottom',closeOnClick:false,maxWidth:'280px',focusAfterOpen:!small})
      const clearSheet=()=>{
        sheetSizes.disconnect?.()
        const details=$('.map-sheet-details',sheet)
        if(details){
          details.onblur=null
          details.removeAttribute('tabindex')
        }
        sheet.hidden=true
        sheet.removeAttribute('aria-label')
        sheet.replaceChildren()
        sheetPadding=undefined
      }
      const dismiss=(keepGroup=null)=>{
        const previous=selection
        selection=null
        expanded=keepGroup
        if(pending){
          map.off('moveend',pending)
          pending=null
        }
        map.stop()
        if(previous){
          previous.item.el.classList.remove('is-active')
          previous.item.el.removeAttribute('aria-current')
          previous.item.listButton?.removeAttribute('aria-current')
          if(sheet&&!sheet.hidden){
            clearSheet()
            map.setPadding({bottom:0})
          }
          if(popup.isOpen())popup.remove()
        }
        layoutPins()
      }
      const closeCard=()=>{
        const previous=selection
        const target=previous&&previous.opener===previous.item.listButton?previous.opener:(previous?.item||expanded)
        // A primeira tecla desfaz a seleção, a segunda recolhe o grupo.
        dismiss(previous?.fromGroup ? previous.item.origin : null)
        const button=target?.group||target?.el||target
        // Durante a abertura da janela o foco pode ainda estar no próprio botão.
        if(small&&button===document.activeElement)revealSmallPin(target)
        else if(small)button?.focus({preventScroll:true})
        else button?.focus()
      }
      popup.on('close',()=>{if(selection)closeCard()})
      const moveToCard=(camera,fly)=>{
        if(fly)camera.zoom=Math.max(map.getZoom(),14)
        // MapLibre's reduced-motion flyTo drops the camera offset.
        if(fly&&duration(600))map.flyTo({...camera,duration:600})
        else map.easeTo({...camera,duration:duration(350)})
      }
      const positionSheetPin=fly=>{
        sheetPadding=sheet.offsetHeight
        const camera={center:selection.item.feature.geometry.coordinates,padding:{bottom:sheetPadding}}
        moveToCard(camera,fly)
      }
      const measureSheetText=()=>{
        const details=$('.map-sheet-details',sheet)
        if(details.scrollHeight>details.clientHeight){
          if(details.getAttribute('tabindex')!=='0')details.setAttribute('tabindex','0')
        }else if(document.activeElement!==details)details.removeAttribute('tabindex')
      }
      const openSheet=(item,fly)=>{
        if(!sheet){
          sheet=document.createElement('div')
          sheet.className='map-sheet map-popup'
          // A bússola termina a 144 px do topo. Reservar ainda 4 px de intervalo e 8 px de margem inferior.
          sheet.style.maxHeight='min(55%, calc(100% - 156px))'
          sheet.setAttribute('role','dialog')
          map.getContainer().append(sheet)
          sheetSizes=new ResizeObserver(()=>{
            if(!selection||sheet.hidden)return
            measureSheetText()
            if(sheet.offsetHeight!==sheetPadding)positionSheetPin()
          })
          signal?.addEventListener('abort',clearSheet,{once:true})
        }
        sheet.setAttribute('aria-label',item.el.getAttribute('aria-label'))
        const {title,actions}=pointContent(item.feature.properties)
        const details=document.createElement('div')
        details.className='map-sheet-details'
        // Deixar espaço para Fechar e acomodar três linhas no mapa de 300 px.
        details.style.minHeight='48px'
        details.style.paddingBlock='6px'
        details.append(title)
        details.onblur=measureSheetText
        details.addEventListener('keydown',event=>{
          if(event.key.startsWith('Arrow'))event.stopPropagation()
        })
        const close=document.createElement('button')
        close.type='button'
        close.className='map-sheet-close'
        close.setAttribute('aria-label',en?'Close':'Fechar')
        close.textContent='×'
        close.addEventListener('click',closeCard)
        sheet.replaceChildren(close,details,actions)
        sheet.hidden=false
        // As linhas podem crescer sem mudar a altura disponível no painel.
        sheetSizes.observe(sheet)
        sheetSizes.observe(details)
        sheetSizes.observe(title)
        measureSheetText()
        close.focus({preventScroll:true})
        positionSheetPin(fly)
      }
      function revealSmallPin(item,afterMove){
        if(!section.dataset.ready||container.inert||selection||!item.el.matches(':focus-visible'))return
        const center=item.marker.getLngLat()
        const {x,y}=map.project(center)
        const box=container.getBoundingClientRect()
        // A projeção pode oscilar por milionésimos de píxel junto ao limite.
        const tolerance=0.00001
        // O número visível com o foco ultrapassa os 22 px do botão e os 4 do anel.
        const radius=22+4
        const number=$('span',item.el)
        const label=number.getBoundingClientRect()
        const clipped=Math.min(x,y,box.width-x,box.height-y)<radius-tolerance||label.right>box.right+tolerance
        const cx=box.left+x,cy=box.top+y
        const cornerRadius=el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)
        const covered=!clipped&&all('.maplibregl-ctrl-group',container).some(group=>{
          const rect=group.getBoundingClientRect()
          if(cy-radius>=rect.bottom||cy+radius<=rect.top||cx-radius>=rect.right||
            Math.max(cx+radius,label.right)<=rect.left)return false
          const corner=cornerRadius(group)
          // As zonas livres nos cantos arredondados não tapam o marcador.
          function overlaps(left,top,right,bottom,r){
            const sum=corner+r
            const dx=Math.max(rect.left-right+sum,0,left-rect.right+sum)
            const dy=Math.max(rect.top-bottom+sum,0,top-rect.bottom+sum)
            return Math.hypot(dx,dy)<sum-tolerance
          }
          return overlaps(cx-radius,cy-radius,cx+radius,cy+radius,radius)||
            overlaps(label.left,label.top,label.right,label.bottom,cornerRadius(number))
        })
        if(clipped||covered)map.jumpTo({center})
        // A inércia já em curso pode levar o ponto para fora depois do Tab.
        else if(afterMove&&map.isMoving())map.once('moveend',afterMove)
      }
      for(const [i,feature] of data.features.entries()){
        const el=document.createElement('button');el.className='map-marker';el.type='button';el.setAttribute('aria-label',section.hasAttribute('data-map-home')?feature.properties.name:feature.properties.label)
        const number=document.createElement('span')
        number.textContent=String(i+1)
        el.append(number)
        const root=document.createElement('div')
        root.className='map-pin-root'
        // Sem papel explícito, MapLibre cria um botão à volta dos nossos botões.
        root.setAttribute('role','group')
        // Só o próprio mapa deve receber os atalhos de deslocação e zoom.
        root.addEventListener('keydown',event=>{
          if(event.key.startsWith('Arrow')||['+','=','-'].includes(event.key))event.stopPropagation()
        })
        root.append(el)
        const marker=new maplibregl.Marker({element:root,anchor:'center',subpixelPositioning:true,opacity:'1',opacityWhenCovered:'1'})
          .setLngLat(feature.geometry.coordinates).addTo(map)
        const item={marker,root,feature,el,i}
        markers.push(item)
        if(small){
          const check=()=>revealSmallPin(item)
          const cancel=()=>map.off('moveend',check)
          const reveal=()=>{
            cancel()
            revealSmallPin(item,check)
          }
          el.addEventListener('focus',reveal)
          el.addEventListener('blur',cancel)
          el.addEventListener('click',cancel)
          map.on('resize',reveal)
        }
        el.addEventListener('click',()=>select(item,el,item.radius>0))
      }
      const status=$('.map-status',section)
      const row=$('.map-cards',section)
      motion.addEventListener('change',()=>{
        if(!motion.matches)return
        map.stop()
        if(selection?.item.listButton)centerMapCard(selection.item.listButton.parentElement,'instant')
      },signal?{signal}:undefined)
      const visible=()=>markers.filter(item=>!item.root.hidden)
      function fitPoints(){
        const bounds=new maplibregl.LngLatBounds()
        for(const item of visible())bounds.extend(item.feature.geometry.coordinates)
        map.fitBounds(bounds,{padding:{top:80,right:82,bottom:174,left:48},maxZoom:14,duration:0})
      }
      function enableHome(){
        const filters=$('.map-filters',section.parentElement)
        const chips=all('button',filters)
        const entries=all('.map-directory li',section.parentElement)
        // Depois de aproximar um cartão, o próximo ponto pode ficar fora do mapa.
        section.addEventListener('focusin',event=>{
          if(!event.target.matches('.map-marker:focus-visible'))return
          const item=markers.find(m=>m.el===event.target||m.group===event.target)
          if(!item)return
          if(map.isMoving())map.stop()
          const {x,y}=map.project(item.origin.marker.getLngLat())
          const margin=32+item.radius
          if(x<margin||x>section.clientWidth-margin-60||y<margin+60||y>section.clientHeight-margin-row.offsetHeight){
            map.jumpTo({center:item.origin.feature.geometry.coordinates,padding:{bottom:110}})
          }
        },signal?{signal}:undefined)
        all('.map-card',row).forEach((card,i)=>{
          const item=markers[i]
          const button=$('button',card)
          item.listButton=button
          button.addEventListener('click',()=>select(item,button,true),signal?{signal}:undefined)
        })
        for(const chip of chips)chip.addEventListener('click',()=>{
          for(const other of chips)other.setAttribute('aria-pressed',String(other===chip))
          for(const item of markers){
            const hide=chip!==chips[0]&&item.feature.properties.category!==chip.textContent
            item.root.hidden=item.listButton.parentElement.hidden=entries[item.i].hidden=hide
          }
          if(!selection||selection.item.root.hidden)dismiss()
          fitPoints()
          layoutPins()
          if(selection)centerMapCard(selection.item.listButton.parentElement,'instant')
          else row.scrollLeft=0
          const count=visible().length
          status.textContent=en?(count===1?'1 location':count+' locations'):count===1?'1 ponto':count+' pontos'
        },signal?{signal}:undefined)
        mapDirectory(section,signal)
        filters.hidden=row.hidden=false
        // Só agora os marcadores já têm os respetivos cartões e ações.
        $('.map-canvas',section).removeAttribute('inert')
      }
      // Keep each marker anchored to its PDF point. Only an open group
      // borrows the other buttons, using the first member as its origin.
      let signature=''
      function layoutPins(){
        const points=markers.map(item=>map.project(item.marker.getLngLat()))
        const remaining=new Set(visible()),groups=[]
        for(const first of remaining){
          remaining.delete(first)
          const group=[first]
          for(const member of group){
            const a=points[member.i]
            for(const candidate of remaining){
              const b=points[candidate.i]
              if(Math.hypot(a.x-b.x,a.y-b.y)<44){
                remaining.delete(candidate)
                group.push(candidate)
              }
            }
          }
          groups.push(group.sort((a,b)=>a.i-b.i))
        }
        if(expanded&&!selection&&groups.some(g=>g.length===1&&g[0]===expanded))expanded=null
        const next=groups.map(g=>g.map(m=>m.i).join(',')+(g.length>1&&g.includes(expanded)?'*':'')).join('|')
        if(next===signature)return
        signature=next
        const focused=markers.find(item=>item.el===document.activeElement||item.group===document.activeElement)
        for(const item of markers){
          item.root.replaceChildren()
          item.root.removeAttribute('aria-label')
          item.root.classList.remove('is-expanded')
          item.el.style.removeProperty('transform')
          item.group=null
          item.origin=item
          item.radius=0
        }
        for(const group of groups){
          const [first]=group,{root}=first
          const names=group.map(m=>m.el.getAttribute('aria-label')).join(', ')
          const label=group.length===1?names:group.length+(en?' map locations · ':' pontos no mapa · ')+names
          if(group.length===1){root.append(first.el);continue}
          if(!group.includes(expanded)){
            const button=document.createElement('button')
            button.type='button'
            button.className='map-marker map-group'
            button.textContent=String(group.length)
            button.setAttribute('aria-label',(en?'Show ':'Mostrar ')+label)
            for(const item of group)item.group=button
            button.addEventListener('click',()=>{
              dismiss()
              expanded=first
              layoutPins()
              first.el.focus({preventScroll:true})
              const {x,y}=map.project(first.marker.getLngLat())
              const margin=first.radius+24
              if(x<margin||x>section.clientWidth-margin-60||y<margin+54||y>section.clientHeight-margin-135){
                const camera={center:first.feature.geometry.coordinates,padding:{bottom:110}}
                if(duration(300))map.easeTo({...camera,duration:300})
                else map.jumpTo(camera)
              }
            })
            root.append(button)
            continue
          }
          root.classList.add('is-expanded')
          root.setAttribute('aria-label',en?'Nearby locations':'Pontos próximos')
          const radius=Math.max(46,Math.ceil(24/Math.sin(Math.PI/group.length)))
          group.forEach((item,index)=>{
            item.origin=first
            item.radius=radius
            const angle=index*2*Math.PI/group.length
            const line=document.createElement('i')
            line.style.width=radius+'px'
            line.style.transform=`rotate(${angle}rad)`
            item.el.style.transform=`translate(${radius*Math.cos(angle)}px,${radius*Math.sin(angle)}px)`
            root.append(line,item.el)
          })
        }
        if(focused)(focused.group||focused.el).focus({preventScroll:true})
        if(selection&&popup.isOpen())positionPopup(selection.item)
      }
      function positionPopup(item){
        popup.setLngLat(item.origin.feature.geometry.coordinates).setOffset([0,-16-item.radius])
      }
      function select(item,opener,fly){
        const fromGroup=opener===item.el&&item.radius>0
        dismiss(item)
        selection={item,opener,fromGroup}
        item.el.classList.add('is-active')
        item.el.setAttribute('aria-current','true')
        item.listButton?.setAttribute('aria-current','true')
        if(home){
          centerMapCard(item.listButton.parentElement,duration(600)?'smooth':'instant')
          if(opener===item.el)item.el.focus({preventScroll:true})
          if(opener===item.listButton){
            const camera={center:item.feature.geometry.coordinates,zoom:Math.max(map.getZoom(),ZOOM_CARTAO),padding:{bottom:110}}
            if(duration(600))map.flyTo({...camera,duration:600})
            else map.jumpTo(camera)
          }
          return
        }
        if(sheetMode.matches){openSheet(item,fly);return}
        // O movimento pode terminar de imediato ou depois de uma mudança de modo.
        const initialFocus=document.activeElement
        const openPopup=()=>{
          if(pending!==openPopup||sheetMode.matches)return
          pending=null
          layoutPins()
          positionPopup(item)
          const {title,actions,link}=pointContent(item.feature.properties)
          const card=document.createElement('article')
          card.className='map-popup'
          title.style.paddingInlineEnd='32px'
          card.append(title,actions)
          popup.setDOMContent(card).addTo(map)
          if(document.activeElement===initialFocus)link.focus({preventScroll:true})
        }
        pending=openPopup
        map.once('moveend',pending)
        const camera={center:item.feature.geometry.coordinates,offset:[0,Math.round(section.clientHeight*.27)]}
        moveToCard(camera,fly)
        if(pending&&!map.isMoving()){
          map.off('moveend',pending)
          pending()
        }
      }
      section.addEventListener('keydown',event=>{
        if((selection||expanded)&&event.key==='Escape'&&!event.defaultPrevented&&!event.target.closest('dialog')){
          event.preventDefault()
          closeCard()
        }
      },signal?{signal}:undefined)
      document.addEventListener('click',event=>{
        if(!selection&&!expanded)return
        if(event.detail===0&&!section.parentElement.contains(event.target))return
        const inside=event.target.closest('.map-marker,.maplibregl-popup,.map-sheet,.maplibregl-ctrl,.map-card,.map-open,.map-dialog,.map-filters')
        if(!inside||!section.parentElement.contains(inside))dismiss()
      },signal?{capture:true,signal}:true)
      if(small)sheetMode.addEventListener('change',()=>{
        const focus=document.activeElement
        const inside=sheet?.contains(focus)||(popup.isOpen()&&popup.getElement().contains(focus))
        if(inside||selection?.item.el===focus)closeCard()
        else dismiss()
      },signal?{signal}:undefined)
      if(home){
        map.resize()
        fitPoints()
        map.on('sourcedata',event=>{
          if(event.source?.type==='vector'&&event.tile?.state==='loaded')section.dataset.tiles='true'
        })
        map.on('movestart',()=>delete section.dataset.idle)
        map.on('idle',()=>{section.dataset.idle='true'})
        map.on('move',layoutPins)
        map.on('idle',layoutPins)
        layoutPins()
      }
      function tintLayers(layers){
        const waterFill=color('blue'),river=color('sky'),road=color('green'),line=color('on-forest-line'),text=color('on-dark')
        for(const layer of layers){
          const {id,type}=layer
          const water=/water|river|lake|ocean/i.test(id)
          const paint=(key,value)=>{
            layer.paint??={}
            layer.paint[key]=value
          }
          // O fundo Natural Earth aparece quando se afasta o mapa (zoom inferior a 7).
          if(type==='raster')paint('raster-brightness-max',.2)
          if(type==='fill-extrusion')paint('fill-extrusion-color',land)
          if(type==='circle'){
            paint('circle-color',road)
            paint('circle-stroke-color',forest)
          }
          if(type==='background')paint('background-color',forest)
          if(type==='fill'){
            const park=/park|land/i.test(id)
            if(layer.paint){
              delete layer.paint['fill-pattern']
              delete layer.paint['fill-outline-color']
            }
            paint('fill-color',water?waterFill:park?land:forest)
            paint('fill-opacity',water?.25:park?.12:.08)
          }
          if(type==='line'){
            const major=/motorway|trunk|primary/i.test(id)&&!/_link/i.test(id)
            const casing=/_casing$/i.test(id)
            paint('line-color',water?river:major?road:line)
            paint('line-opacity',water?.32:casing?.25:major?.42:.3)
            paint('line-width',water?.7:major?1:.55)
            if(major&&casing)paint('line-blur',1.8)
          }
          if(type==='symbol'){
            if(/shield/i.test(id))paint('icon-opacity',0)
            paint('text-color',text)
            paint('text-halo-color',forest)
            paint('text-halo-width',1.5)
          }
        }
      }
      let sourceFailed=false
      map.once('load',()=>{
        if(section.classList.contains('map-failed'))return
        if(home&&sourceFailed&&!section.dataset.tiles){fail();return}
        try{
          const layers=map.getStyle().layers||[]
          map.addSource('terrain',{type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],tileSize:256,maxzoom:15,encoding:'terrarium'})
          if(section.classList.contains('map-failed'))return
          map.setTerrain({source:'terrain',exaggeration:1.9})
          if(section.classList.contains('map-failed'))return
          map.addLayer({id:'terrain-hillshade',type:'hillshade',source:'terrain',paint:{'hillshade-exaggeration':0.9,'hillshade-shadow-color':shade,'hillshade-highlight-color':land,'hillshade-accent-color':forest}},layers.find(layer=>layer.type==='symbol')?.id)
        }catch{fail();return}
        if(section.classList.contains('map-failed'))return
        if(home)enableHome()
        // A primeira disposição volta a inserir o botão. Fazê-la antes do foco
        // evita um segundo evento de foco a meio da abertura do detalhe.
        if(small)layoutPins()
        section.dataset.ready='true'
        if(small)container.inert=false
      })
      map.on('error',event=>{
        if(!section.dataset.ready){
          if(home&&(event.tile||event.sourceId))sourceFailed=true
          else fail()
        }
      })
    }catch{fail()}
  }
}
