function initials(name = '') {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('') || 'A'
}

export function getPhotoSource(data = {}) {
  return (
    data.foto_data_url ||
    data.FOTO_DATA_URL ||
    data.foto_url ||
    data.FOTO_URL ||
    data.fotoUrl ||
    data.photoUrl ||
    ''
  )
}

export default function Avatar({ name, src, size = 'md', className = '' }) {
  return (
    <span className={`av-avatar av-avatar-${size} ${className}`.trim()} aria-label={name || 'Usuário AVANTE CX'}>
      {src ? <img src={src} alt="" /> : <span>{initials(name)}</span>}
    </span>
  )
}

export async function imageFileToOptimizedDataUrl(file, { maxSize = 420, quality = 0.78 } = {}) {
  if (!file) return ''
  if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type || '')) {
    throw new Error('Selecione uma imagem JPG, PNG ou WEBP.')
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('A imagem deve ter no máximo 8 MB.')
  }

  const original = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'))
    reader.readAsDataURL(file)
  })

  const img = await new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Não foi possível processar a imagem.'))
    image.src = original
  })

  const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, width, height)

  // JPEG deixa as fotos leves o suficiente para o fluxo atual da API.
  return canvas.toDataURL('image/jpeg', quality)
}
