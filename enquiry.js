'use strict'

{
  const panel=document.querySelector('details.enquiry-form')
  const form=panel.querySelector('form')
  const fields=form.querySelectorAll('input, select, textarea')
  const date=form.querySelector('input[type="date"]')
  const preview=form.querySelector('.enquiry-preview')
  const message=preview.querySelector('[data-message]')
  const english=document.documentElement.lang==='en'

  function updateToday() {
    if (!date) return
    const now=new Date()
    const pad=n=>String(n).padStart(2,'0')
    date.min=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate())
  }

  function errorFor(field) {
    const value=field.value.trim()
    if (field.type==='number' && (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value)<1))
      return english?'Enter a whole number of 1 or more.':'Indica um número inteiro igual ou superior a 1.'
    if (field===date && (!field.validity.valid || (value && value<date.min)))
      return english?'Choose today or a later date.':'Escolhe a data de hoje ou uma data posterior.'
    if (field.required && !value)
      return english?'Write your message.':'Escreve a tua mensagem.'
    return ''
  }

  function showError(field,error) {
    document.getElementById(field.id+'-error').textContent=error
    if (error) field.setAttribute('aria-invalid','true')
    else field.removeAttribute('aria-invalid')
  }

  function compose() {
    const lines=[form.dataset.opening]
    // Contactos já mostra apenas a ficha e o público reconhecidos pelo site.
    const activity=panel.querySelector('[data-activity-name]') || document.querySelector('.booking-choice a[data-request]')
    if (activity) lines.push(activity.textContent.trim())
    const audience=document.querySelector('.request-audience [aria-current="page"]')
    if (audience && audience.dataset.audience!=='geral') lines.push(audience.textContent.trim())
    for (const field of fields) {
      let value=field.value.trim()
      if (!value) continue
      if (field===date) value=value.split('-').reverse().join('/')
      const label=field.labels[0].firstChild.textContent.trim()
      lines.push(field.type==='textarea'?'\n'+value:label+': '+value)
    }
    return lines.join('\n')
  }

  function clearPreview() {
    preview.hidden=true
    message.textContent=''
  }
  function edit(event) {
    clearPreview()
    showError(event.target,'')
  }
  form.addEventListener('input',edit)
  form.addEventListener('change',edit)
  form.addEventListener('submit',event=>{
    event.preventDefault()
    clearPreview()
    updateToday()
    let first
    for (const field of fields) {
      const error=errorFor(field)
      showError(field,error)
      if (error && !first) first=field
    }
    if (first) return first.focus()
    message.textContent=compose()
    preview.hidden=false
    preview.focus()
  })
  // Só construir o endereço quando o visitante escolher o canal.
  for (const button of preview.querySelectorAll('[data-channel]')) {
    button.addEventListener('click',()=>{
      if (preview.hidden) return
      const {whatsapp,email,subject}=form.dataset
      const text=message.textContent
      location.assign(button.dataset.channel==='whatsapp'
        ? whatsapp+encodeURIComponent(text)
        : email+encodeURIComponent(subject)+'&body='+encodeURIComponent(text.replaceAll('\n','\r\n')))
    })
  }
  window.addEventListener('pagehide',()=>{
    clearPreview()
    form.reset()
    for (const field of fields) showError(field,'')
    panel.open=false
  })
  // Ao crescer, a caixa lateral pode deixar de caber na área fixa do ecrã.
  panel.addEventListener('toggle',()=>{
    if (panel.open && panel.getBoundingClientRect().top<0)
      panel.querySelector('summary').scrollIntoView({block:'nearest',behavior:'instant'})
  })
  date?.addEventListener('focus',updateToday)
  updateToday()
  panel.hidden=false
}
