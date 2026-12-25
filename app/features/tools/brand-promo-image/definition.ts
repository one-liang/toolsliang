import type { PublishedToolDefinition } from '../catalog'
export const brandPromoImageDefinition: PublishedToolDefinition = {
  slug: 'brand-promo-image', category: 'image-commerce', icon: 'image',
  availability: { state: 'published', publishedAt: '2026-09-09' },
  name: { 'zh-tw': '品牌宣傳圖', en: 'Brand Promo Image' },
  description: { 'zh-tw': '在本機為一張或多張商品圖組合背景、框版與 Logo。', en: 'Combine one product image or a batch with backgrounds, frames, and Logos locally.' },
  aliases: { 'zh-tw': ['品牌素材', '商品宣傳圖'], en: ['promotional image', 'brand composition'] },
  keywords: { 'zh-tw': ['框版', 'Logo', '背景', '圖層'], en: ['frame', 'Logo', 'background', 'layers'] },
  processingClass: 'worker', routeComponentKey: 'BrandPromoImageWorkspace', offlineMode: 'ready', capabilities: ['javascript', 'web-worker'],
  acceptedInput: { 'zh-tw': 'JPEG、PNG、WebP；每張最多 25 MiB、2,400 萬像素、單邊 8,192 像素；最多 12 個圖層，同一版面最多套用到 20 張商品圖。不支援 HEIC／HEIF。', en: 'JPEG, PNG, WebP; up to 25 MiB, 24 megapixels, 8,192 pixels per side per image; up to 12 layers, and one layout for up to 20 product photos. HEIC/HEIF is not supported.' },
  localProcessingStatement: { 'zh-tw': '圖片、背景、框版、Logo、圖層與輸出只留在這台裝置，不會上傳；關掉頁面後也不會保存。', en: 'Images, backgrounds, frames, Logos, layers, and output stay on this device and are never uploaded, and nothing is kept once you close the page.' },
  pagePresentation: { showHeadingIcon: false, showLocalProcessingStatement: true, workspace: 'wide' },
  seo: {
    contentKey: 'brand-promo-image',
    title: { 'zh-tw': '品牌宣傳圖製作：商品圖加框、加 Logo 與背景', en: 'Brand Promo Image Maker: Add a Frame, Logo, and Background' },
    description: { 'zh-tw': '免費替商品圖加上背景、框版與 Logo，拖曳或用數字調整位置與大小，再下載透明 PNG。圖片不離開裝置。', en: 'Add a background, frame, and Logo to a product image for free, set position and size by dragging or with numbers, and download a transparent PNG. Images stay on your device.' },
    answer: { 'zh-tw': '加入圖片後，在預覽上拖曳圖層，或用數字調整位置、縮放與上下順序，再下載透明 PNG。第一版只提供背景、框版與 Logo 組合，不含文字或價籤，也不保證符合通路主圖規範。', en: 'Add images, then drag layers on the preview or use numbers to set position, scale, and order, and download a transparent PNG. Version one combines backgrounds, frames, and Logos without text or price tags and makes no marketplace main-image compliance claim.' },
  },
}
