'use strict'
const en=document.documentElement?.lang==='en'
const contactPath=en?'/en/contact/':'/contactos/'
const catalogPath=en?'/en/activities/':'/atividades/'
const ptActivity=path=>en && /^\/atividades\/[a-z0-9-]+\/(?:[?#]|$)/.test(path)
const $ = (selector, root = document) => root.querySelector(selector)
const all = (selector, root = document) => [...root.querySelectorAll(selector)]
function navigation() {
  const button = $('.toggle')
  const header = $('.main-header')
  const menu = $('#menu')
  function openMenu(open) {
    button.setAttribute('aria-expanded', String(open))
    button.setAttribute('aria-label', en ? (open?'Close menu':'Open menu') : open ? 'Fechar menu' : 'Abrir menu')
    header.classList.toggle('open', open)
  }
  button.addEventListener('click', event => {
    const opening = !header.classList.contains('open')
    openMenu(opening)
    if (opening) {
      menu.scrollTop=0
      if (event.detail===0) $('#menu a').focus({preventScroll:true})
    }
  })
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) openMenu(false)
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      e.preventDefault()
      openMenu(false)
      button.focus({preventScroll:true})
    }
  })
  const mobile=matchMedia('(max-width: 950px)')
  $('a[href="#topo"]').addEventListener('click',()=>{
    if (mobile.matches) requestAnimationFrame(()=>window.scrollTo({top:0}))
  })
  // Corrigir o foco depois da deslocação nativa, sem mover a ficha ao percorrer o menu.
  function showFocus() {
    const target=document.activeElement
    if (!mobile.matches || document.fullscreenElement || !target?.matches(':focus-visible') ||
        target.closest('.skip,.call-dock,dialog,.maplibregl-pseudo-fullscreen') ||
        target.matches('[tabindex="-1"]')) return
    const rect=target.getBoundingClientRect()
    if (menu.contains(target)) {
      const bounds=menu.getBoundingClientRect()
      if (rect.top<bounds.top+6) menu.scrollTop+=rect.top-bounds.top-6
      else if (rect.bottom>bounds.bottom-6) menu.scrollTop+=rect.bottom-bounds.bottom+6
      return
    }
    if (header.contains(target)) return
    const top=Math.max(0,header.getBoundingClientRect().bottom)
    const bottom=innerHeight-($('.call-dock')?.offsetHeight || 0)
    if (rect.height<=bottom-top && (rect.top<top+6 || rect.bottom>bottom-6))
      target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  }
  document.addEventListener('focusin', e => {
    if (!header.contains(e.target)) openMenu(false)
    if (mobile.matches) requestAnimationFrame(showFocus)
  })
  let width
  window.addEventListener('resize',()=>{
    if(document.activeElement===document.body)return
    const next=innerWidth
    if (mobile.matches && (width!==next || header.classList.contains('open'))) requestAnimationFrame(showFocus)
    width=next
  })
  const actions=$('.actions')
  const order=()=>{
    const active=document.activeElement
    const secondary=active?.closest('.mobile-links a')
    openMenu(mobile.matches && menu.contains(active))
    if(mobile.matches) menu.before(actions)
    else menu.after(actions)
    // A mudança de ordem no DOM desfoca os elementos que foram movidos.
    if (!mobile.matches && secondary) {
      const equivalent=all('a[href]').find(link=>{
        if (menu.contains(link) || link.href!==secondary.href || !link.getClientRects().length || link.closest('[inert], [aria-hidden="true"]')) return false
        const rect=link.getBoundingClientRect()
        return rect.top>=0 && rect.bottom<=innerHeight && rect.left>=0 && rect.right<=innerWidth
      })
      if (equivalent) equivalent.focus({preventScroll:true})
      else $('#menu a').focus({preventScroll:true})
    }
    else if (!mobile.matches && active===button) $('#menu a').focus({preventScroll:true})
    else if (actions.contains(active)) active.focus({preventScroll:true})
  }
  mobile.addEventListener('change',order)
  order()
}
function photoKeys(element, move, controls) {
  element.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
    if (event.target?.isContentEditable || (event.target!==element && !event.target?.matches?.(controls))) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    move(event.key === 'ArrowLeft' ? -1 : 1)
  })
}
// Sem src no HTML, o navegador pode mostrar os cartazes sem pedir vídeo.
function homeFilms() {
  const banner=$('.hero-video')
  if (!banner) return
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const mobile=matchMedia('(max-width:740px)')
  const posters=all('.hero-photo source[media]')
  const steps=all('[data-clip-seek]')
  let index=0
  function select(i) {
    index=i
    $('.scene-count [aria-hidden]').textContent='0'+(i+1)+' / 0'+steps.length
    const link=$('.clip-link')
    const {clipLabel,clipUrl}=steps[i].dataset
    const pt=ptActivity(clipUrl)
    link.textContent=clipLabel+(pt?' (PT)':'')
    link.href=clipUrl
    if(en) {
      if(pt) link.lang=link.hreflang='pt-PT'
      else {
        link.removeAttribute('lang')
        link.removeAttribute('hreflang')
      }
    }
    $('.scene-count').style.setProperty('--progress',((i+1)*100/steps.length)+'%')
  }
  banner.ontimeupdate=()=>{
    const i=steps.findLastIndex(step=>Number(step.dataset.clipSeek)<=banner.currentTime)
    if(i>=0 && index!==i) select(i)
  }
  for(const video of [banner,...all('[data-film]')]) {
    const hero=video===banner
    const button=hero?$('[data-video-toggle]'):$('[aria-controls="'+video.id+'"]')
    const controls=hero?$('.cinema'):button
    // O cartaz já está no HTML. Deixar o navegador dispor a página antes
    // de pedir o filme e evitar a transferência ao entrar por uma âncora.
    let visible=typeof IntersectionObserver!=='function'
    let stopped=false
    let waiting=hero
    const sync=()=>{
      button.setAttribute('aria-label',en?(video.paused?'Play video':'Pause video'):video.paused?'Reproduzir vídeo':'Pausar vídeo')
      if(hero){
        $('.icon-play',button).hidden=!video.paused
        $('.icon-pause',button).hidden=video.paused
      } else button.classList.toggle('playing',!video.paused)
    }
    function update(){
      if(!hero && !video.isConnected)return
      controls.hidden=motion.matches || video.hidden
      if(motion.matches){
        video.pause()
        if(video.hasAttribute('src')){
          video.removeAttribute('src')
          video.load()
        }
        return
      }
      if(!visible || document.hidden || stopped || video.hidden) return video.pause()
      if(waiting)return
      const src=hero?(mobile.matches?video.dataset.srcMobile:video.dataset.srcDesktop):video.dataset.film
      if(video.getAttribute('src')!==src){
        if(hero)video.poster=posters[mobile.matches?0:1].srcset
        video.src=src
      }
      video.play().catch(sync)
    }
    video.onplay=video.onpause=sync
    video.onerror=()=>{
      controls.hidden=true
      if(hero) {
        video.hidden=true
        for(const poster of posters)poster.remove()
      }
      else {
        const poster=document.createElement('img')
        poster.src=video.poster
        poster.alt=video.getAttribute('aria-label')
        poster.className='film-poster'
        video.replaceWith(poster)
        stopped=true
      }
    }
    button.onclick=()=>{
      stopped=!video.paused
      waiting=false
      update()
    }
    if(hero){
      // O cartaz tem prioridade. Um gesto pode antecipar o arranque automático.
      const start=()=>{
        if(!waiting)return
        waiting=false
        update()
      }
      const afterLoad=()=>{
        if(window.requestIdleCallback)window.requestIdleCallback(start,{timeout:500})
        else requestAnimationFrame(start)
      }
      if(document.readyState==='complete')afterLoad()
      else window.addEventListener('load',afterLoad,{once:true})
      const move=delta=>{
        if(motion.matches || video.hidden)return
        start()
        if(!video.src)return
        select((index+delta+steps.length)%steps.length)
        // Antes dos metadados, currentTime define o ponto de arranque.
        video.currentTime=Number(steps[index].dataset.clipSeek)
      }
      for(const step of all('[data-step]'))step.onclick=()=>move(Number(step.dataset.step))
      photoKeys(controls,move,'button[data-step]')
    }
    if(typeof IntersectionObserver==='function'){
      new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting
        update()
      }).observe(video)
    }
    motion.addEventListener('change',update)
    if(hero)mobile.addEventListener('change',update)
    document.addEventListener('visibilitychange',update)
    sync()
    update()
  }
}
const filterNames=en?{
  agua:'Water',motor:'Off-road',terra:'Land',grupos:'Groups',vantours:'Van tours',
  alugueres:'Hire',packs:'Packages',refeicoes:'Meals',ateliers:'Workshops',
  'caminhada-aquatica':'River walking',multiatividades:'Multi-activity',canoagem:'Canoeing',
  caminhadas:'Hiking','caminhadas-estrela':'Serra da Estrela hikes',
  ate3h:'Up to 3 h',meiodia:'Half day',dia:'Full day',ate25:'Up to €25',
  '25a50':'Over €25 to €50',mais50:'Over €50',familias:'For families'
}:{}
const catalogFilters = new Map()
for (const [param,labels] of Object.entries({
  tipo:{
    agua:'Água',motor:'Motor & Buggy',terra:'Terra',grupos:'Grupos',vantours:'Passeios de carrinha','4x4':'4×4',buggy:'Buggy',
    alugueres:'Alugueres',packs:'Packs',refeicoes:'Refeições',ateliers:'Ateliers',
    'caminhada-aquatica':'Caminhada aquática',paintball:'Paintball',multiatividades:'Multiatividades',
    canyoning:'Canyoning',canoagem:'Canoagem',caminhadas:'Caminhadas','caminhadas-estrela':'Caminhadas Serra da Estrela'
  },
  filtro:{
    ate3h:'Até 3 h',meiodia:'Meio dia',dia:'Dia inteiro',ate25:'Até 25 €',
    '25a50':'Mais de 25 € até 50 €',mais50:'Mais de 50 €',familias:'Para famílias'
  }
})) {
  for (const [id,label] of Object.entries(labels)) catalogFilters.set(id,{param,label:filterNames[id]??label})
}
// Mantém a codificação original dos outros parâmetros. Serializar tudo de novo
// pode trocar %20 por + e criar uma entrada de histórico só por premir «Limpar».
function setFilterQuery(link,keys,pair) {
  const search=link.search
  const parts=search?search.slice(1).split('&').filter(part=>{
    const params=new URLSearchParams('?'+part)
    return !keys.some(key=>params.has(key))
  }):[]
  if (pair) parts.push(pair)
  const next=parts.length?'?'+parts.join('&'):''
  if (next!==search) link.search=next
}
function filters() {
  const buttons = all('button[data-filter]')
  if (!buttons.length) return
  const cards = all('.collection [data-category]')
  // Sem preço, a ficha e o pedido por WhatsApp são ligações independentes.
  const cardLink=card=>card.href?card:$('.card-name',card)
  const more = $('#ver-mais')
  const quick=all('[data-quick]')
  for(const button of quick) button.onclick=()=>{
    const id=button.getAttribute('aria-pressed')==='true'?'todas':button.dataset.quick
    buttons.find(b=>b.dataset.filter===id).click()
  }
  const strip = $('.page-home .collection .filters')
  const intros = all('[data-intro]')
  const expand = $('#ver-todas')
  const extra = $('.filter-extra')
  const result = $('#resultado')
  const mobile = expand && matchMedia('(max-width:639px)')
  const limit = 12
  let currentFilter
  // Depois de pedida, a lista completa mantém-se durante esta visita, mesmo
  // ao regressar a entradas do histórico anteriores ao pedido.
  let expanded=Boolean(expand && history.state?.expanded)
  function rememberExpanded() {
    expanded=true
    if (!history.state?.expanded) history.replaceState({...history.state,expanded:true},'',location.href)
  }
  const allowed = id => catalogFilters.has(id) && buttons.some(b=>b.dataset.filter===id)
  function updatePreview() {
    // O contador inclui todos os resultados. Só a lista inicial é abreviada.
    const preview=mobile.matches && currentFilter==='todas' && cards.length>limit && !expanded
    expand.hidden=!preview
    if (currentFilter==='todas') cards.slice(limit).forEach(card=>card.hidden=preview)
  }
  function show(filter) {
    delete document.documentElement.dataset.filter
    document.documentElement.classList.add('filtered')
    buttons.forEach(b => {
      const pressed=String(filter===b.dataset.filter)
      if (b.dataset.filter!=='limpar' && b.getAttribute('aria-pressed')!==pressed) b.setAttribute('aria-pressed',pressed)
    })
    if(more){
      $('#resultados').classList.toggle('bento',filter==='todas')
      for(const b of quick)b.setAttribute('aria-pressed',String(filter===b.dataset.quick))
    }
    const intro=intros.find(p=>p.dataset.intro===filter)??intros.find(p=>p.dataset.intro==='todas')
    intros.forEach(p=>p.hidden=p!==intro)
    const origin=filter==='todas'?'':'de='+filter
    let count=0
    cards.forEach((card,i) => {
      const price=Number(card.dataset.preco||0)
      const link=cardLink(card)
      const excluded = filter === 'todas' ? Boolean(more && i>=6)
        : filter==='caminhadas' ? !card.dataset.hiking
        : filter==='caminhadas-estrela' ? card.dataset.hiking!==filter
        : card.dataset.topic===filter ? false
        : filter === 'canoagem' ? card.dataset.route!==filter && !link.pathname.startsWith('/atividades/canoagem-')
        : filter === 'canyoning' ? card.dataset.route!==filter && !link.pathname.startsWith('/atividades/canyoning-')
        : ['ate3h','meiodia','dia'].includes(filter)?!card.dataset.tempos?.split(' ').includes(filter)
        : filter==='ate25'?!(price>0&&price<=25)
        : filter==='25a50'?!(price>25&&price<=50)
        : filter==='mais50'?!(price>50)
        : filter==='familias'?card.dataset.familia!=='true'
        : filter==='motor'?!['4x4','buggy'].includes(card.dataset.category)
        : filter==='terra'?!['terra','4x4','buggy'].includes(card.dataset.category)
        : card.dataset.category !== filter
      // Na lista abreviada, updatePreview trata os restantes de uma só vez.
      if (!(expand && filter==='todas' && i>=limit) && card.hidden!==excluded) card.hidden=excluded
      if (origin || link.search) setFilterQuery(link,['de'],origin)
      if (!excluded) count++
    })
    if (extra && filter!==currentFilter) extra.open=Boolean(extra.querySelector('[aria-pressed=true]'))
    const initial=currentFilter===undefined
    currentFilter=filter
    if (expand) updatePreview()
    const label=catalogFilters.get(filter)?.label ?? (en?(more?'Highlights':'All'):more?'Destaques':'Todas')
    const message=`${label} · ${count} ${en?(count===1?'activity':'activities'):count===1?'atividade':'atividades'}`
    if (result.textContent!==message) result.textContent=message
    // Mostrar a seleção de uma ligação direta sem deslocar a página até à faixa.
    if (strip && (filter!=='todas' || (!initial && strip.scrollLeft)) && strip.scrollWidth>strip.clientWidth) {
      const active=buttons.find(b=>b.dataset.filter===filter).getBoundingClientRect()
      const bounds=strip.getBoundingClientRect()
      if (active.left<bounds.left+8) strip.scrollLeft+=active.left-bounds.left-8
      else if (active.right>bounds.right-8) strip.scrollLeft+=active.right-bounds.right+8
    }
  }
  let lastSearch
  function selection() {
    lastSearch=location.search
    const params=new URLSearchParams(lastSearch)
    show(params.getAll('filtro').find(allowed)??params.getAll('tipo').find(allowed)??'todas')
  }
  buttons.forEach(b=>b.addEventListener('click',()=>{
    const filter=b.dataset.filter
    const option=catalogFilters.get(filter)
    if (option && b.getAttribute('aria-pressed')==='true') return
    const url=new URL(location.href)
    setFilterQuery(url,['filtro','tipo'],option && option.param+'='+filter)
    if (url.href!==location.href) {
      history.pushState({...history.state,...(expanded?{expanded:true}:{})},'',url)
      selection()
    }
    if (filter==='limpar' && extra) {
      extra.open=false
      $('.filter-extra summary').focus()
    }
  }))
  if (expand) {
    const links=$('.catalog-links')
    const top=$('.collection .section-top')
    function layoutFilters() {
      const active=document.activeElement
      // Ao rodar o ecrã, não esconder o cartão que o utilizador está a ler.
      if (mobile.matches && cards.indexOf(en?active?.closest('.activity-card'):active)>=limit && buttons[0].getAttribute('aria-pressed')==='true')
        rememberExpanded()
      // Só a primeira disposição lê a seleção. Rodar mantém a escolha em «Mais filtros».
      if (currentFilter===undefined) selection()
      else updatePreview()
      const focusedLink=links.contains(active)
      if (mobile.matches && focusedLink) extra.open=true
      if (mobile.matches) extra.append(links)
      else top.after(links)
      // Mover os atalhos no DOM retira-lhes o foco.
      if (focusedLink) active.focus({preventScroll:true})
      else if (!mobile.matches && active===expand) cardLink(cards[limit]).focus()
    }
    mobile.addEventListener('change',layoutFilters)
    layoutFilters()
    expand.addEventListener('click',()=>{
      rememberExpanded()
      updatePreview()
      cardLink(cards[limit]).focus()
    })
  } else selection()
  window.addEventListener('popstate',()=>{
    if (expand && (expanded || history.state?.expanded)) rememberExpanded()
    // Navegar entre âncoras não deve fechar o painel nem repetir o anúncio.
    if (location.search===lastSearch) return
    const active=document.activeElement
    selection()
    let target=active
    if (extra && !extra.open && extra.contains(active)) target=$('.filter-extra summary')
    else if ((active?.hidden && (active===expand || cards.includes(active))) || (en && active?.closest('.activity-card[hidden]')))
      target=buttons.find(b=>b.getAttribute('aria-pressed')==='true')
    if (target!==active) target.focus({preventScroll:true})

    const collection=$('.collection')
    if (!collection || !target || target===document.body) return
    const inside=collection.contains(target)
    if (!inside && !location.hash) return
    const href=location.href
    // O restauro nativo pode animar a página para lá do foco. Aplicar a regra
    // antes de sair de popstate e deixar o navegador escolher a posição.
    const style=document.documentElement.style
    const behavior=style.scrollBehavior
    const instant=inside && behavior!=='auto'
    if (instant) style.scrollBehavior='auto'
    requestAnimationFrame(()=>{
      if (inside) requestAnimationFrame(checkOutline)
      if (location.href!==href) return
      // Repor a âncora pode focar o body ou a própria grelha de resultados.
      const current=document.activeElement
      if (location.hash && current!==target && (current===document.body || current===$(':target')))
        target.focus({preventScroll:true})
    })
    function checkOutline() {
      if (instant) style.scrollBehavior=behavior
      if (location.href!==href || document.activeElement!==target || !target.matches(':focus-visible')) return
      const rect=target.getBoundingClientRect()
      const container=target.closest('.filter-types,.page-home .filters')
      const row=container && container.scrollWidth>container.clientWidth && container.getBoundingClientRect()
      const top=Math.max(0,$('.main-header').getBoundingClientRect().bottom)
      if (rect.top<top+6 || rect.bottom>innerHeight-6 ||
          (row && (rect.left<row.left+6 || rect.right>row.right-6)))
        target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    }
  })
}
function chooser(){
  const form=$('.chooser form'), data=$('#chooser-data'), result=$('.chooser-result')
  const categories=$('.chooser [data-categories]'), status=$('.chooser-result [role=status]')
  if(!form||!data||!result||!categories||!status)return
  let items
  try{
    const [fields,...rows]=JSON.parse(data.textContent)
    items=rows.map(row=>Object.fromEntries(fields.map((key,i)=>[key,row[i]])))
  }catch{return}
  if(items.length<2||items.some(a=>!a?.path||!a.name||!a.photo))return

  // O ritmo serve para ordenar sugestões. Só a ficha indica o grau de dificuldade.
  function pace(a){
    if(a.type==='canoagem' && a.level==='Iniciação')return 'calmo'
    if(a.type==='4×4' || a.key==='empresas')return 'calmo'
    if(a.type==='caminhada'){
      if(['Fácil','Fácil a média'].includes(a.level))return 'calmo'
      if(a.level==='Média')return 'moderado'
    }
    if(['caminhada-aquatica','Buggy'].includes(a.type) || ['orientacao','tesouro'].includes(a.key))return 'moderado'
    if(['canyoning','paintball'].includes(a.type) || ['espeleologia','escalada'].includes(a.key))return 'intenso'
  }
  function varied(list){
    const first=[], rest=[], seen=new Set()
    for(const a of list){
      if(seen.has(a.type))rest.push(a)
      else first.push(a)
      seen.add(a.type)
    }
    return first.concat(rest)
  }
  function suggest({companhia,ritmo,meio}){
    const family=companhia==='familia', team=companhia==='empresa'
    // A gruta publica uma idade só para a visita curta. Não usar escalões de preço.
    const minimum=a=>a.age??(a.key==='espeleologia'?parseInt(a.ageNote):NaN)
    const matches=[], alternatives=[]
    for(const a of items){
      if(meio!=='tanto' && meio!==a.element)continue
      if(pace(a)!==ritmo)continue
      const group=a.type==='paintball' || ['empresas','orientacao','tesouro'].includes(a.key)
      const age=minimum(a)
      if(family && age>12)continue
      if(group && !team && !(family && age<=12))continue
      if((team && !group) || (family && !Number.isFinite(age)))alternatives.push(a)
      else matches.push(a)
    }
    if(family)matches.sort((a,b)=>minimum(a)-minimum(b))
    if(meio==='agua'){
      const hours=a=>Number(a.duration?.match(/^(?:Cerca de |About )?(\d+)(?:(?: a |–)\d+)? h$/i)?.[1]??Infinity)
      if(team)alternatives.sort((a,b)=>hours(a)-hours(b))
      if(companhia==='casal')matches.sort((a,b)=>hours(a)-hours(b))
    }
    // Uma de cada modalidade antes de repetir. Completar só até ao mínimo de duas.
    const chosen=varied(matches).slice(0,3)
    if(chosen.length<2)chosen.push(...varied(alternatives).slice(0,2-chosen.length))
    return chosen.map(a=>({a,alternative:alternatives.includes(a)}))
  }

  const text=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
  function card({a,alternative},companhia,sizes){
    const price=en?(a.priceLabel??'Price on request'):a.pricePending?'Pede o preço':a.priceLabel??'Preço sob consulta'
    const reason=alternative?en?(companhia==='familia'?'Alternative · ask about the minimum age':'Alternative · check the requirements for your group')
      :(companhia==='familia'?'Alternativa · pergunta pela idade mínima':'Alternativa · confirma as condições para o teu grupo'):''
    const duration=a.duration?(en?'Duration · ':'Duração · ')+a.duration:''
    const age=a.ageNote?(en?'Minimum age · ':'Idade mínima de ')+a.ageNote+'.':''
    const details=[alternative && companhia==='familia'?'':age,a.details].filter(Boolean).join(' ')
    // Reutilizar as variantes da grelha.
    const sources=$(`.featured #nome-${a.key}`)?.closest('.activity-card')?.querySelector('img')?.srcset
    const responsive=sources ? ` srcset="${text(sources)}" sizes="${sizes}"` : ''
    const ask=en && !a.priceLabel ? $('#preco-'+a.key+' .ask-price') : null
    const pt=ptActivity(a.path)
    return `<article class="activity-card">
      <img src="${text(a.photo)}" width="${a.width}" height="${a.height}" alt="" loading="lazy"${responsive}>
      <h3>${text(a.name)}</h3>${reason?`<p><strong>${reason}</strong></p>`:''}
      <p>${text(price)}</p>
      ${duration?`<p>${text(duration)}</p>`:''}
      ${details?`<p>${text(details)}</p>`:''}
      <a href="${text(a.path)}"${pt?' hreflang="pt-PT" lang="pt-PT"':''}>${en?'View activity':'Ver atividade'}${pt?' (PT)':''}<span class="sr"> · ${text(a.name)}</span></a>
      ${ask?ask.outerHTML:''}</article>`
  }
  // Manter o estado no DOM e anunciar uma vez a contagem e os nomes.
  function removeCards(){
    all('article',result).forEach(article=>article.remove())
  }
  function clear(){
    removeCards()
    if(status.textContent)status.textContent=''
  }
  form.addEventListener('submit',e=>{
    e.preventDefault()
    const values=Object.fromEntries(new FormData(form))
    const suggestions=suggest(values)
    removeCards()
    // Alternativa a sizes=auto (colunas de 210 px, intervalo de 16 px).
    const wide=suggestions.length===3?'(min-width: 743px) min(30vw, 510px), ':''
    const sizes='auto, (max-width: 500px) 90vw, '+wide+'min(45vw, 772px)'
    result.insertAdjacentHTML('beforeend',suggestions.map(item=>card(item,values.companhia,sizes)).join(''))
    status.textContent=`${suggestions.length} ${en?'suggestions':'sugestões'}. ${suggestions.map(({a})=>a.name).join('. ')}`
  })
  form.addEventListener('change',clear)
  form.addEventListener('reset',clear)
  form.hidden=false
  categories.hidden=true
}
// Cada barra ocupa o espaço da própria faixa, sem alterar os pontos de encaixe.
function stripProgress(){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  for(const strip of all('.hero-track,.page-home .filters,.filter-types,.map-cards,.map-filters')){
    let native
    function draw(){
      const width=strip.scrollWidth
      if(motion.matches || !width)return
      const left=Math.max(0,Math.min(strip.scrollLeft,width-strip.clientWidth))
      strip.style.setProperty('--fraction',(strip.clientWidth+left)/width)
    }
    function measure(){
      const width=strip.clientWidth
      const enabled=!motion.matches && width>0 && strip.scrollWidth>width+1
      strip.classList.toggle('progress-strip',enabled)
      if(!enabled)return
      strip.style.setProperty('--strip-gap',(parseFloat(getComputedStyle(strip).columnGap)||0)+'px')
      if(native===undefined){
        // Alguns motores aceitam a sintaxe mas não ligam o pseudo-elemento à faixa.
        native=CSS.supports('animation-timeline:scroll(nearest inline)')
        if(native){
          strip.classList.add('native-progress')
          native=strip.getAnimations({subtree:true}).some(a=>
            a.animationName==='strip-progress' && a.timeline?.source===strip)
        }
        if(!native){
          strip.classList.remove('native-progress')
          strip.addEventListener('scroll',draw,{passive:true})
        }
      }
      if(native)strip.style.setProperty('--fraction',width/strip.scrollWidth)
      else draw()
    }
    motion.addEventListener('change',measure)
    if(typeof ResizeObserver==='function'){
      const sizes=new ResizeObserver(measure)
      sizes.observe(strip)
      // Também deteta filtros do mapa e mudanças de largura da letra.
      for(const item of strip.children)sizes.observe(item)
    }else{
      measure()
      window.addEventListener('resize',measure)
    }
  }
}
function reveals(){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  if(motion.matches||typeof IntersectionObserver!=='function')return
  const sections=all('main section:not(.hero,.collection,.faq)').filter(el=>!el.querySelector('section.faq'))
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting){
      entry.target.classList.add('revealed')
      observer.unobserve(entry.target)
    }
  },{threshold:0,rootMargin:'0px 0px -8% 0px'})
  function showAll(){
    observer.disconnect()
    for(const el of sections) el.classList.add('revealed')
  }
  // Uma secção fora do ecrã ou um observador sem notificações não pode ocultar conteúdo.
  setTimeout(showAll,2500)
  for(const el of sections){
    el.classList.add('reveal')
    observer.observe(el)
  }
  // Só entram elementos vistos primeiro abaixo do ecrã. O preço tem a sua
  // própria entrada, mesmo quando o cartão é mais alto do que a área visível.
  const below=new WeakSet()
  const arrivals=new IntersectionObserver(entries=>{
    const arriving=[]
    let previous,delay=0
    for(const entry of entries){
      const {target,isIntersecting,boundingClientRect}=entry
      if(!isIntersecting){
        if(boundingClientRect.top>=innerHeight) below.add(target)
        continue
      }
      arrivals.unobserve(target)
      if(target.matches('img')){
        target.classList.add('in-frame')
        continue
      }
      if(target.matches('.amount')){
        target.classList.add('popping')
        setTimeout(()=>target.classList.remove('popping'),1100)
        continue
      }
      if(!below.has(target) || target.matches(':focus-within'))continue
      const sameRow=previous && previous.target.parentElement===target.parentElement &&
        Math.abs(previous.boundingClientRect.top-boundingClientRect.top)<2
      delay=sameRow?Math.min(delay+50,150):0
      previous=entry
      target.style.setProperty('--delay',delay+'ms')
      target.classList.add('arriving')
      arriving.push(target)
    }
    // A animação termina por si. Limpar também se o navegador a cancelar.
    if(arriving.length) setTimeout(()=>{
      for(const el of arriving){
        el.classList.remove('arriving')
        el.style.removeProperty('--delay')
      }
    },1100)
  },{threshold:0,rootMargin:matchMedia('(min-width:720px)').matches?'0px':'0px 0px -76px 0px'})
  const targets='h2:not(.sr),.activity-card,.story,.local-card,.photo-grid .tile,.amount'
  const photos='.group-feature>img,.feature-image img,.programme-photo img,.practical figure img'
  for(const el of all('main :is('+targets+','+photos+')')){
    arrivals.observe(el)
  }
  // O valor final fica sempre acessível. Só os quadros intermédios são decorativos.
  const counters=all('[data-count]').map(el=>{
    const visual=document.createElement('span')
    visual.setAttribute('aria-hidden','true')
    visual.textContent='0'
    el.before(visual)
    el.classList.add('sr')
    return {el,visual}
  })
  const start=performance.now()
  let frame
  function finish(){
    cancelAnimationFrame(frame)
    for(const {el,visual} of counters){
      el.classList.remove('sr')
      visual.remove()
    }
  }
  function tick(now){
    const t=Math.max(0,(now-start)/650)
    if(t>=1){finish();return}
    for(const {el,visual} of counters) visual.textContent=String(Math.round(Number(el.dataset.count)*t))
    frame=requestAnimationFrame(tick)
  }
  if(counters.length)frame=requestAnimationFrame(tick)
  motion.addEventListener('change',()=>{
    arrivals.disconnect()
    showAll()
    finish()
  },{once:true})
}
// Só os cinco públicos do diretório. A origem da campanha não identifica o público.
const audiences=new Map([
  ['geral',{legacy:'general',title:en?'General enquiry':'Pedido geral'}],
  ['grupo',{legacy:'groups',title:en?'Group enquiry':'Pedido para o grupo'}],
  ['escola',{legacy:'schools',title:en?'School enquiry':'Pedido para a escola'}],
  ['empresa',{legacy:'companies',title:en?'Company enquiry':'Pedido para a empresa'}],
  ['familia',{legacy:'families',title:en?'Family enquiry':'Pedido para a família'}]
])
function requestAudience(params=new URLSearchParams(location.search)) {
  const local=params.getAll('publico'), legacy=params.getAll('audience')
  if(local.length+legacy.length) {
    if(local.length+legacy.length!==1) return 'geral'
    if(local.length) return audiences.has(local[0])?local[0]:'geral'
    return [...audiences].find(([,option])=>option.legacy===legacy[0])?.[0]??'geral'
  }
  if(['/grupos/','/en/groups/'].includes(location.pathname)) return 'grupo'
  if(['/escolas/','/en/schools/'].includes(location.pathname)) return 'escola'
  if(['/empresas/','/en/companies/','/team-building-perto-de-coimbra/'].includes(location.pathname)) return 'empresa'
  if(location.pathname==='/atividades-com-criancas-gois/') return 'familia'
  const from=params.getAll('de')
  if(document.body.dataset.activity && from.length===1) {
    if(from[0]==='familias') return 'familia'
    if(from[0]==='grupos') return 'grupo'
  }
  return 'geral'
}
function retainAudience() {
  const params=new URLSearchParams(location.search)
  const audience=requestAudience(params)
  const general=audience==='geral'
  const subject=audiences.get(audience).title
  const panel=$('.request-audience')
  if(general && !panel && location.pathname!=='/como-reservar/') return
  const sheet=$('a[data-request], [data-chosen] a')
  if(panel) {
    for(const a of all('[data-audience]',panel)) {
      const id=a.dataset.audience
      const query=new URLSearchParams()
      if(sheet) query.set('atividade',sheet.dataset.request)
      if(id!=='geral') query.set('publico',id)
      a.href=contactPath+(query.size?'?'+query:'')+'#pedido'
      if(id===audience) {
        a.setAttribute('aria-current','page')
        $('summary',panel).firstChild.textContent=subject+' '
        $('p',panel).textContent=a.dataset.hint
      }
    }
    panel.hidden=false
  }
  if(sheet) {
    // O nome e o caminho vêm do modelo da ficha, nunca do texto da consulta.
    if(!general || ['/empresas/','/en/companies/'].includes(sheet.pathname)) sheet.search='?publico='+audience
    if(panel) sheet.setAttribute('aria-label',sheet.textContent.trim()+(en?' · Back to activity':' · Voltar à ficha'))
  }
  const context=general?'':en?' '+subject+'.':' '+subject.replace(/^Pedido /,'O pedido é ')+'.'
  if(!general) {
    const support=[contactPath,'/como-reservar/','/perguntas-frequentes/','/condicoes/','/seguro/']
    const guides=['/precos-grupos-jovens/','/packs-em-gois/','/refeicoes/','/ateliers/','/alugueres/',
      '/fichas-preparacao/','/preparar-a-atividade/','/preparar-atividade-aquatica/']
    // O público inferido do filtro deixa de se aplicar quando mudas de filtro.
    const fromFilter=document.body.dataset.activity && !['/empresas/','/en/companies/'].includes(location.pathname) &&
      !params.has('publico') && !params.has('audience')
    // Ao definir a.search, retainActivity pode ter convertido endereços relativos em absolutos.
    for(const a of all('a[href]:not([href^="#"], .sheet-list details > a, .request-audience a)')) {
      if((a.hreflang && a.closest('.languages')) || a.origin!==location.origin || (fromFilter && a.pathname===catalogPath)) continue
      if(!support.includes(a.pathname) && !guides.includes(a.pathname) &&
         !a.pathname.startsWith('/atividades/') && !a.pathname.startsWith(catalogPath) && !a.matches('.sheet-list li > a')) continue
      if(!new URLSearchParams(a.search).has('publico'))
        a.search+=(a.search?'&':'?')+'publico='+audience
    }
    if(document.body.dataset.activity) {
      for(const a of all('a[href^="https://wa.me/351961787772?text="]'))
        a.search+=encodeURIComponent(context)
    }
  }
  if(!sheet && general) return
  if(![contactPath,'/como-reservar/'].includes(location.pathname)) return
  const topic=sheet?.textContent.trim() || $('h1').textContent.trim()
  const text=subject+' · '+topic
  const message=en?'Hello! I’d like to know more about '+(sheet?'“'+topic+'”':'your activities')+'.'+context
    :(sheet?'Olá, quero saber mais sobre «'+topic+'».'
    :'Olá! Vi a página «'+topic+'» e gostava de pedir informações.')+context
  for(const a of all('.practical-top .trail a, .call-dock a, footer a[href^="mailto:"]')) {
    if(a.protocol==='mailto:') a.search='?subject='+encodeURIComponent(text)+(en?'&body='+encodeURIComponent(message):'')
    if(a.hostname==='wa.me') a.search='?text='+encodeURIComponent(message)
  }
}
function privacy() {
  const id=document.body.dataset.clarity
  const key='tsa.analytics.v1'
  const fallbackKey='tsa.analytics.v1.tab-refusal'
  const panel=$('#cookies')
  const state=$('#cookies-state')
  let opener
  function validChoice(value) {
    return value==='yes' || value==='no' ? value : null
  }
  function readChoice() {
    try { if (sessionStorage.getItem(fallbackKey)==='no') return 'no' } catch {}
    try { return validChoice(localStorage.getItem(key)) } catch { return undefined }
  }
  let consent=readChoice()
  let temporary=false
  let deniedHere=false
  function analytics() {
    if (!id || consent!=='yes' || $('#clarity-js') || !/^https?:$/.test(location.protocol)) return
    const fields='form, input, select, textarea, [contenteditable]'
    function mask(el) {
      if (el.dataset.clarityMask!=='true') el.dataset.clarityMask='true'
    }
    all(fields).forEach(mask)
    new MutationObserver(records=>{
      for (const {addedNodes} of records) {
        for (const node of addedNodes) {
          if (node.nodeType!==1) continue
          if (node.matches(fields)) mask(node)
          node.querySelectorAll(fields).forEach(mask)
        }
      }
    }).observe(document.body,{childList:true,subtree:true})
    // Guarda decisões tomadas enquanto o script ainda está a carregar.
    if (!window.clarity) {
      window.clarity=function(){ (window.clarity.q=window.clarity.q||[]).push(arguments) }
    }
    const script=document.createElement('script')
    script.async=true
    script.id='clarity-js'
    script.src='https://www.clarity.ms/tag/'+id
    document.head.append(script)
  }
  function updateState(value) {
    if(en) {
      const choice=value==='yes'?'You accepted analytics.':value==='no'?'You declined analytics.'
        :value===undefined?'We couldn’t read your preference.':'You haven’t chosen whether to allow analytics yet.'
      state.textContent=choice+(temporary?' We couldn’t save your choice. Your previous preference may apply when you reload, follow a link or open another tab. Please check your settings.':'')
      return
    }
    const choice=value==='yes' ? 'Aceitaste a análise de navegação.'
      : value==='no' ? 'Recusaste a análise de navegação.'
      : value===undefined ? 'Não foi possível ler a tua preferência.'
      : 'Ainda não escolheste se aceitas a análise.'
    state.textContent=choice+(temporary ? ' Não foi possível guardá-la. Ao recarregares, navegares ou abrires outro separador, a preferência anterior pode voltar a aplicar-se; verifica a tua escolha.' : '')
  }
  function showPanel(origin=document.activeElement) {
    // A própria janela não recebe storage. Reler só para apresentar a preferência.
    opener=origin
    updateState(temporary ? consent : readChoice())
    panel.hidden=false
    panel.showModal()
  }
  function closePanel() {
    const restore=panel.contains(document.activeElement)
    const target=opener
    opener=null
    panel.close()
    panel.hidden=true
    if (!restore) return
    if (target?.isConnected && target!==document.body) target.focus?.()
    if (document.activeElement===target && target?.isConnected) return
    // Se a origem desapareceu ou deixou de aceitar foco, retoma no documento.
    const body=document.body
    const tabindex=body.getAttribute('tabindex')
    body.setAttribute('tabindex','-1')
    body.focus()
    if (tabindex===null) body.removeAttribute('tabindex')
    else body.setAttribute('tabindex',tabindex)
  }
  panel.addEventListener('cancel',e=>{ e.preventDefault(); closePanel() })
  all('[data-cookies]').forEach(button=>button.addEventListener('click',()=>{
    showPanel(button)
  }))
  $('.close-consent').addEventListener('click',closePanel)
  all('[data-choice]').forEach(button=>button.addEventListener('click',()=>{
    consent=button.dataset.choice
    try {
      localStorage.setItem(key, consent)
      temporary=false
      try { sessionStorage.removeItem(fallbackKey) } catch {}
    } catch {
      temporary=true
      try {
        if (consent==='no') sessionStorage.setItem(fallbackKey,'no')
        else sessionStorage.removeItem(fallbackKey)
      } catch {}
    }
    if (consent==='no' && $('#clarity-js')) {
      window.clarity?.('consentv2',{analytics_Storage:'denied',ad_Storage:'denied'})
      deniedHere=true
      if (!temporary) { closePanel(); location.reload(); return }
    } else if (consent==='yes') {
      if (deniedHere) {
        window.clarity?.('consentv2',{analytics_Storage:'granted',ad_Storage:'denied'})
        deniedHere=false
      }
      analytics()
    }
    if (temporary) updateState(consent)
    else closePanel()
  }))
  window.addEventListener('storage',e=>{
    if (e.key!==key && e.key!==null) return
    if (temporary) return
    try { if (e.storageArea && e.storageArea!==localStorage) return } catch { return }
    try { sessionStorage.removeItem(fallbackKey) } catch {}
    consent=validChoice(e.newValue)
    temporary=false
    if (panel.open) updateState(consent)
    if(consent!=='yes' && $('#clarity-js')) {
      window.clarity?.('consentv2',{analytics_Storage:'denied',ad_Storage:'denied'})
      location.reload()
    }
    else if(consent==='yes') analytics()
    else if(consent===null && id && !panel.open) showPanel()
  })
  if (!consent && id) showPanel()
  analytics()
}
function lazyMaps() {
  const sections=all('[data-map]')
  if(!sections.length)return
  const loadingText=(en?'Loading map…':'A carregar o mapa…')
  const connection=navigator.connection
  let started=false,attempt=0,timer,controller
  const load=()=>{
    if(started)return
    started=true
    const current=++attempt
    // As miniaturas no fim da faixa horizontal ficam prontas ao abrir o mapa.
    for(const image of all('.map-cards img')) image.loading='eager'
    controller=new AbortController()
    const signal=controller.signal
    const fail=()=>{
      if(signal.aborted||current!==attempt)return
      if(sections.every(section=>section.dataset.ready)){
        clearTimeout(timer)
        status.textContent=(en?'Map loaded.':'Mapa carregado.')
        return
      }
      clearTimeout(timer)
      controller.abort()
      started=false
      sections.forEach(section=>{
        if(section.dataset.ready)return
        section.classList.add('map-failed')
        const note=$('.map-note',section.parentElement)
        note.hidden=false
        let button=$('button',note)
        if(!button){
          button=document.createElement('button')
          button.type='button'
          button.className='btn outline map-retry'
          button.textContent=(en?'Try again':'Tentar novamente')
          note.append(' ',button)
          button.addEventListener('click',load)
        }
        if(document.activeElement===status)button.focus({preventScroll:true})
      })
      status.textContent=(en?'Unable to load the map.':'Não foi possível carregar o mapa.')
    }
    if(sections.some(section=>$('.map-note',section.parentElement).contains(document.activeElement))){
      status.tabIndex=-1
      status.focus({preventScroll:true})
    }
    sections.forEach(section=>{
      section.classList.remove('map-failed')
      $('.map-note',section.parentElement).hidden=true
    })
    status.textContent=loadingText
    timer=setTimeout(fail,45000)
    const observer=new MutationObserver(()=>{
      if(!sections.every(section=>section.dataset.ready))return
      clearTimeout(timer)
      observer.disconnect()
      status.textContent=(en?'Map loaded.':'Mapa carregado.')
    })
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
    sections.forEach(section=>observer.observe(section,{attributes:true,attributeFilter:['data-ready']}))
    const module= current===1?import('/mapa.js'):import('/mapa.js?tentativa='+current)
    module.then(({initMaps})=>{if(!signal.aborted)return initMaps(sections,fail,signal)}).catch(fail)
  }
  const status=document.createElement('p')
  status.setAttribute('role','status')
  status.setAttribute('aria-live','polite')
  status.setAttribute('data-map-loading',loadingText)
  sections[0].before(status)
  if(connection?.saveData===true||['2g','slow-2g'].includes(connection?.effectiveType)){
    const section=sections[0]
    const instructions=$(':scope > p[data-js-only]',section.parentElement)
    if(instructions)instructions.hidden=true
    section.hidden=true
    const button=document.createElement('button')
    button.type='button'
    button.className='btn'
    button.textContent=(en?'Load map':'Carregar mapa')
    const anchor=instructions||section
    anchor.before(button)
    button.addEventListener('click',()=>{
      section.hidden=false
      if(instructions)instructions.hidden=false
      button.remove()
      status.tabIndex=-1
      status.focus({preventScroll:true})
      load()
    },{once:true})
    return
  }
  if(typeof IntersectionObserver!=='function'){load();return}
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return
    observer.disconnect()
    load()
  },{rootMargin:'200px'})
  sections.forEach(section=>observer.observe(section))
}
function footerGroups() {
  const groups=all('.local-footer details')
  if(!groups.length)return
  const mobile=matchMedia('(max-width:639px)')
  const pending=new Set()
  const chosen=new Set()
  for(const group of groups){
    group.querySelector('summary')?.addEventListener('click',event=>{
      queueMicrotask(()=>{
        if(event.defaultPrevented)return
        chosen.add(group)
        pending.delete(group)
      })
    })
    group.addEventListener('focusout',()=>{
      queueMicrotask(()=>{
        if(!pending.has(group) || group.contains(document.activeElement))return
        pending.delete(group)
        if(mobile.matches)group.open=false
      })
    })
  }
  function arrange(){
    pending.clear()
    for(const group of groups){
      if(chosen.has(group))continue
      if(mobile.matches && group.open && group.contains(document.activeElement)){
        pending.add(group)
        continue
      }
      group.open=!mobile.matches
    }
  }
  arrange()
  mobile.addEventListener('change',arrange)
}
document.documentElement.classList.add('js')
const initialFocus=document.activeElement
navigation()
homeFilms()
filters()
document.documentElement.classList.remove('js-pending')
if(initialFocus?.matches('.menu-link')) $('.toggle').focus({preventScroll:true})
else if(initialFocus?.matches('.main-header.open nav a'))
  initialFocus.scrollIntoView({block:'nearest',behavior:'instant'})
chooser()
// Numa ligação lenta, não retirar as ligações Água/Terra a quem já as usa.
const categoriesInUse=initialFocus?.closest('[data-categories]')
if(categoriesInUse) categoriesInUse.hidden=false
reveals()
retainAudience()
privacy()
footerGroups()
lazyMaps()
stripProgress()
