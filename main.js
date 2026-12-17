document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const was = b.textContent
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied' }
  catch { b.textContent = b.dataset.copy }
  setTimeout(() => { b.textContent = was }, 2200)
}))
document.querySelectorAll('.xray input').forEach(i => i.addEventListener('input', () => {
  i.parentElement.classList.add('held')
  i.parentElement.style.setProperty('--cut', i.value + '%')
}))
