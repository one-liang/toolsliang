import { brandPromoImageDefinition } from './brand-promo-image/definition'
import { compliantProductImageDefinition } from './compliant-product-image/definition'
import { imageBackgroundRemoverDefinition } from './image-background-remover/definition'
import { imageCompressorDefinition } from './image-compressor/definition'
import { productImageWorkbenchDefinition } from './product-image-workbench/definition'
import { bmiContentReview } from './bmi-calculator/domain/sources'
import { ntdContentReview } from './ntd-uppercase/domain/sources'
import { taiwanCalendarContentReview } from './taiwan-calendar/domain/sources'
import { pdfSignatureDefinition } from './pdf-signature/definition'
import { deviceTimeDefinition } from './device-time/definition'
import { rocYearConverterDefinition } from './roc-year-converter/definition'
import { workingDayCalculatorDefinition } from './working-day-calculator/definition'
import { qrCodeGeneratorDefinition } from './qr-code-generator/definition'

export type LocaleCode = 'zh-tw' | 'en'
export type ToolStatus = 'new' | 'pro' | 'hot'
export type ToolProcessingClass = 'instant' | 'worker'
export type ToolOfflineMode = 'ready' | 'requires-first-download' | 'online-to-prepare'
export type ToolCapability = 'javascript' | 'web-worker' | 'wasm' | 'webgl' | 'webgpu'

/** Every canonical URL, hreflang, sitemap entry and structured-data @id derives from this origin. */
export const siteOrigin = 'https://toolsliang.com'
export const supportedLocales: LocaleCode[] = ['zh-tw', 'en']
/** Root of every large first-party engine, model or font a tool downloads on first use. */
export const offlineAssetPathPrefix = `${process.env.NUXT_APP_BASE_URL || '/'}assets/offline`
export const toolIcons = [
  'banknote', 'calculator', 'calendar-days', 'dices', 'shopping-bag',
  'file-text', 'image', 'crop', 'braces', 'table', 'type', 'case-sensitive', 'clock',
  'calendar-plus', 'pen-line', 'calendar-range', 'qr-code',
] as const

export type ToolIcon = typeof toolIcons[number]

/**
 * How far a tool page lets its workspace widen. A standard workspace shares the
 * reading column with the rest of the page; a wide one is for a tool that needs
 * its preview and its controls on one screen, and only the workspace widens.
 */
export const toolWorkspaceWidths = ['standard', 'wide'] as const
export type ToolWorkspaceWidth = typeof toolWorkspaceWidths[number]

export interface LocalizedCopy {
  'zh-tw': string
  en: string
}

export interface LocalizedTerms {
  'zh-tw': string[]
  en: string[]
}

/**
 * A large engine, model or font a tool downloads on first use. The version is
 * part of the URL so a cache entry always names the exact bytes it holds, and a
 * superseded version can be swept without touching the current one.
 */
export interface ToolOfflineAsset {
  id: string
  version: string
  url: string
  bytes: number
  /** Lowercase SHA-256 of the exact file. Bytes that do not match are never cached. */
  sha256: string
  label: LocalizedCopy
}

/**
 * Where the content a tool answers with comes from: a health standard, a law,
 * an official calendar. A browser feature, a library or a file format is how a
 * tool works, not what it says, so it never belongs here.
 */
export interface ToolContentSource {
  title: LocalizedCopy
  /**
   * One plain sentence on what this source settles for the tool. The
   * plain-language test requires it for every source a tool page shows.
   */
  description?: LocalizedCopy
  url: string
}

export interface ToolContentReview {
  reviewedAt: string
  sourceEdition: LocalizedCopy
  sourceEffectiveAt: string
  sources: ToolContentSource[]
}

export interface ToolStatusMetadata {
  kind: ToolStatus
  startsAt?: string
  endsAt?: string
  source?: string
}

interface ToolDefinitionBase {
  slug: string
  /**
   * Slugs this tool was published under before. A device that saved the old id
   * keeps reaching the tool, and the URL contract of ADR-0011 stays stable.
   */
  formerSlugs?: string[]
  category: string
  icon: ToolIcon
  name: LocalizedCopy
  description: LocalizedCopy
  aliases: LocalizedTerms
  keywords: LocalizedTerms
  status?: ToolStatusMetadata
}

export interface PublishedToolDefinition extends ToolDefinitionBase {
  availability: {
    state: 'published'
    publishedAt: string
  }
  processingClass: ToolProcessingClass
  routeComponentKey: string
  offlineMode: ToolOfflineMode
  offlineAssets?: ToolOfflineAsset[]
  capabilities: ToolCapability[]
  acceptedInput: LocalizedCopy
  localProcessingStatement: LocalizedCopy
  pagePresentation: {
    showHeadingIcon: boolean
    showLocalProcessingStatement: boolean
    /** Standard unless the tool opts in; read it through getToolWorkspaceWidth. */
    workspace?: ToolWorkspaceWidth
  }
  seo: {
    contentKey: string
    title: LocalizedCopy
    description: LocalizedCopy
    answer: LocalizedCopy
  }
  /**
   * Only a tool whose answer rests on an outside source declares one. A tool
   * without one tells the visitor how it handles their content instead, so
   * the page never fills the space with technical specifications.
   */
  contentReview?: ToolContentReview
}

export interface UnpublishedToolDefinition extends ToolDefinitionBase {
  availability: {
    state: 'unpublished'
    reason: LocalizedCopy
    /**
     * The published tool a withdrawn page now forwards to. A tool that was once
     * public is still bookmarked and still in search results, so its URL keeps
     * answering (ADR-0011) instead of turning into a 404.
     */
    redirectTo?: string
  }
}

export type ToolDefinition = PublishedToolDefinition | UnpublishedToolDefinition

export interface ToolCategory {
  id: string
  icon: ToolIcon
  name: LocalizedCopy
  description: LocalizedCopy
}

export const toolCategories: ToolCategory[] = [
  {
    id: 'calculation', icon: 'calculator',
    name: { 'zh-tw': '計算工具', en: 'Calculators' },
    description: { 'zh-tw': '處理日常數值、單位與健康參考計算。', en: 'Handle everyday values, units, and reference calculations.' },
  },
  {
    id: 'time-calendar', icon: 'calendar-days',
    name: { 'zh-tw': '時間與行事曆', en: 'Time & calendars' },
    description: { 'zh-tw': '查看裝置時間並整理台灣行事曆。', en: 'Check device time and work with Taiwan calendars.' },
  },
  {
    id: 'random-selection', icon: 'dices',
    name: { 'zh-tw': '隨機抽選', en: 'Random selection' },
    description: { 'zh-tw': '從名單隨機抽出，每個項目機會一樣。', en: 'Draw at random from a list, every entry equally likely.' },
  },
  {
    id: 'image-commerce', icon: 'shopping-bag',
    name: { 'zh-tw': '圖片與商務素材', en: 'Images & commerce' },
    description: { 'zh-tw': '在本機準備圖片與商務視覺素材。', en: 'Prepare images and commerce visuals locally.' },
  },
  {
    id: 'document', icon: 'file-text',
    name: { 'zh-tw': '文件與金額', en: 'Documents & amounts' },
    description: { 'zh-tw': '整理日常文件內容與台灣常用格式。', en: 'Format everyday documents and Taiwan-specific content.' },
  },
]

const registeredTools: ToolDefinition[] = [
  deviceTimeDefinition,
  rocYearConverterDefinition,
  workingDayCalculatorDefinition,
  imageCompressorDefinition,
  imageBackgroundRemoverDefinition,
  brandPromoImageDefinition,
  productImageWorkbenchDefinition,
  qrCodeGeneratorDefinition,
  {
    slug: 'bmi-calculator', category: 'calculation', icon: 'calculator',
    availability: { state: 'published', publishedAt: '2026-09-05' },
    status: { kind: 'new', startsAt: '2026-09-05', endsAt: '2026-10-05' },
    name: { 'zh-tw': 'BMI 計算', en: 'BMI Calculator' },
    description: {
      'zh-tw': '依身高與體重估算成人 BMI。',
      en: 'Estimate adult BMI from height and weight.',
    },
    aliases: {
      'zh-tw': ['BMI 計算機', '身體質量指數'],
      en: ['BMI calculator', 'body mass index'],
    },
    keywords: {
      'zh-tw': ['身高', '體重', '健康體位'],
      en: ['height', 'weight', 'healthy weight'],
    },
    processingClass: 'instant',
    routeComponentKey: 'BmiCalculatorWorkspace',
    offlineMode: 'ready',
    capabilities: ['javascript'],
    acceptedInput: {
      'zh-tw': '公制或英制的成人身高與體重',
      en: 'An adult height and weight, in metric or imperial units',
    },
    pagePresentation: {
      showHeadingIcon: false,
      showLocalProcessingStatement: true,
    },
    localProcessingStatement: {
      'zh-tw': '身高、體重與結果只在此裝置計算，不會保存或送出。',
      en: 'Height, weight, and the result are calculated on this device; nothing is stored or sent.',
    },
    seo: {
      contentKey: 'bmi-calculator',
      title: { 'zh-tw': 'BMI 計算機：成人標準與正常值', en: 'BMI Calculator: Taiwan’s Adult Standard and Ranges' },
      description: {
        'zh-tw': '輸入身高體重，馬上算出 BMI，並對照國民健康署的成人標準：過輕、健康體重、過重或肥胖。免費、免註冊，身高體重不離開裝置。',
        en: 'Enter height and weight to get an adult BMI at once, read against Taiwan’s official ranges for underweight, healthy weight, overweight, and obesity. Free, no sign-up, and nothing leaves your device.',
      },
      answer: {
        'zh-tw': 'BMI ＝ 體重（公斤）÷ 身高（公尺）÷ 身高（公尺），結果對照國民健康署成人健康體位標準。它只是體位篩檢的參考，不是醫療診斷，也不適用未滿 18 歲或懷孕期間。',
        en: 'BMI = weight (kg) ÷ height (m) ÷ height (m), read against the Health Promotion Administration adult standard. It is a screening reference, not a medical diagnosis, and it does not apply to people under 18 or during pregnancy.',
      },
    },
    contentReview: bmiContentReview,
  },
  {
    slug: 'ntd-uppercase', category: 'document', icon: 'banknote',
    availability: { state: 'published', publishedAt: '2026-09-03' },
    status: { kind: 'new', startsAt: '2026-09-03', endsAt: '2026-10-03' },
    name: { 'zh-tw': '新臺幣國字大寫', en: 'NTD Uppercase' },
    description: {
      'zh-tw': '依用途，把新臺幣金額轉成國字大寫。',
      en: 'Convert New Taiwan dollar amounts to formal Chinese wording for the purpose you pick.',
    },
    aliases: {
      'zh-tw': ['新臺幣國字大寫', '國字金額'],
      en: ['Taiwan dollar uppercase', 'Chinese amount wording'],
    },
    keywords: {
      'zh-tw': ['支票', '會計', '國庫', '金額'],
      en: ['cheque', 'accounting', 'treasury', 'amount'],
    },
    processingClass: 'instant',
    routeComponentKey: 'NtdUppercaseWorkspace',
    offlineMode: 'ready',
    capabilities: ['javascript'],
    acceptedInput: {
      'zh-tw': '一筆新臺幣數字金額，小數點後最多兩位',
      en: 'One New Taiwan dollar amount, with at most two decimal places',
    },
    pagePresentation: {
      showHeadingIcon: false,
      showLocalProcessingStatement: false,
    },
    localProcessingStatement: {
      'zh-tw': '金額、用途與轉換結果只在此裝置處理。',
      en: 'The amount, the purpose, and the wording are processed only on this device.',
    },
    seo: {
      contentKey: 'ntd-uppercase',
      title: { 'zh-tw': '數字轉國字大寫：新台幣與支票金額', en: 'NTD Amount in Chinese Words: Cheques and Accounting' },
      description: {
        'zh-tw': '輸入數字金額，轉成新臺幣國字大寫（壹、貳、參），可選一般會計、支票填寫參考或國庫付款憑單的寫法。免費、免註冊，金額與結果不離開裝置。',
        en: 'Turn a New Taiwan dollar amount into formal Chinese numerals (壹, 貳, 參), using accounting, cheque-reference, or treasury-voucher rules. Free, no sign-up, and nothing leaves your device.',
      },
      answer: {
        'zh-tw': '先選一般會計、支票填寫參考或國庫付款憑單，再輸入金額，工具會依該用途的規則寫出國字大寫，並附上可逐字核對的數字金額。結果只是寫法參考，不是法律或會計審查；票據上的文字與數字不符時以文字為準，填寫後請再核對一次。',
        en: 'Pick the accounting, cheque-reference, or treasury-voucher purpose, enter an amount, and the tool writes the formal Chinese wording, beside the numerals to check it against. The result is a wording reference, not legal or accounting review; when the words and numerals on a note disagree, the words govern, so check both after filling them in.',
      },
    },
    contentReview: ntdContentReview,
  },
  {
    slug: 'random-picker', category: 'random-selection', icon: 'dices',
    availability: { state: 'published', publishedAt: '2026-09-05' },
    status: { kind: 'new', startsAt: '2026-09-05', endsAt: '2026-10-05' },
    name: { 'zh-tw': '抽籤與輪盤', en: 'Random Draw & Wheel' },
    description: {
      'zh-tw': '在這台裝置上等機率抽出一名或多名。',
      en: 'Draw one or several names with equal chances, on this device.',
    },
    aliases: {
      'zh-tw': ['抽籤', '隨機抽人', '名單抽選'],
      en: ['random picker', 'name picker', 'draw wheel'],
    },
    keywords: {
      'zh-tw': ['抽籤', '輪盤', '名單', '隨機'],
      en: ['draw', 'wheel', 'shuffle', 'random'],
    },
    processingClass: 'instant',
    routeComponentKey: 'RandomPickerWorkspace',
    offlineMode: 'ready',
    capabilities: ['javascript'],
    acceptedInput: {
      'zh-tw': '一份候選名單，一行一個項目，最多 10,000 筆',
      en: 'A candidate list, one entry per line, up to 10,000 entries',
    },
    pagePresentation: {
      showHeadingIcon: false,
      showLocalProcessingStatement: true,
    },
    localProcessingStatement: {
      'zh-tw': '名單、抽選設定與結果只在此裝置處理，不保存也不送出。',
      en: 'The list, the settings, and the result are handled on this device only; nothing is stored or sent.',
    },
    seo: {
      contentKey: 'random-picker',
      title: { 'zh-tw': '線上抽籤轉盤：貼上名單就能抽', en: 'Random Name Picker Wheel: Paste a List and Draw' },
      description: {
        'zh-tw': '貼上名單就能抽籤，每個名字機會一樣；可抽一名或多名，用名單或輪盤呈現。名單與結果不離開裝置，也不會被保存。',
        en: 'Paste a list and draw names with equal chances, one or several, shown as a list or a wheel. Nothing leaves your device and nothing is stored.',
      },
      answer: {
        'zh-tw': '貼上名單，選好重複的名字怎麼算、要抽幾名，就能抽出不重複的中選名單。每個名字被抽到的機會一樣，由瀏覽器內建的安全隨機來源決定；輪盤只是呈現方式，不影響結果。抽選只在這台裝置進行，結果無法由第三方稽核。',
        en: 'Paste a list, choose how repeated names count and how many to draw, and you get a draw with no repeats. Every name has the same chance, decided by the secure random source built into your browser; the wheel only shows the result and does not change it. The draw happens on this device only, so no third party can audit it.',
      },
    },
  },
  {
    slug: 'taiwan-calendar', category: 'time-calendar', icon: 'calendar-days',
    availability: { state: 'published', publishedAt: '2026-09-06' },
    status: { kind: 'new', startsAt: '2026-09-06', endsAt: '2026-10-06' },
    name: { 'zh-tw': '台灣行事曆', en: 'Taiwan Calendar' },
    description: {
      'zh-tw': '查西元、民國、農曆、節氣、放假日與補班日。',
      en: 'Look up Gregorian and ROC dates, lunar dates, solar terms, holidays, and makeup workdays.',
    },
    aliases: {
      'zh-tw': ['國曆農曆對照', '放假日查詢'],
      en: ['Taiwan holidays', 'lunar calendar'],
    },
    keywords: {
      'zh-tw': ['農曆', '節氣', '國定假日', '補班', '民國'],
      en: ['lunar', 'solar term', 'public holiday', 'makeup workday', 'ROC year'],
    },
    processingClass: 'instant',
    routeComponentKey: 'TaiwanCalendarWorkspace',
    offlineMode: 'ready',
    capabilities: ['javascript'],
    acceptedInput: {
      'zh-tw': '一個西元年份與月份；不需要也不接受任何個人行程',
      en: 'A Gregorian year and month; no personal event is needed or accepted',
    },
    pagePresentation: {
      showHeadingIcon: false,
      showLocalProcessingStatement: true,
    },
    localProcessingStatement: {
      'zh-tw': '行事曆資料已隨網站打包，你選的年份與日期只留在這台裝置，不會送出。',
      en: 'The calendar data ships with the site; the year and day you pick stay on this device and are never sent.',
    },
    seo: {
      contentKey: 'taiwan-calendar',
      title: { 'zh-tw': '台灣行事曆：國定假日、連假、農曆與節氣', en: 'Taiwan Calendar: Public Holidays, Lunar Dates, Solar Terms' },
      description: {
        'zh-tw': '查台灣的國定假日、補假、補班日、農曆與節氣，附民國年，可看單月或整年，每一年都標出採用的官方資料版本。免費，離線也能看。',
        en: 'Look up Taiwan’s public holidays, substitute days off, makeup workdays, lunar dates, and solar terms with ROC years, by month or for the whole year, with the official dataset edition shown for every year. Free, offline included.',
      },
      answer: {
        'zh-tw': '放假日與補班日採用行政院人事行政總處公告的政府行政機關辦公日曆表，農曆與節氣採用中央氣象署的日曆資料表；兩份資料都已跟著網站一起提供，並標出採用的版本。主管機關尚未公告的年度會直說尚未公告，不自行推算。',
        en: 'Holidays and makeup workdays come from the government agency office calendar announced by the Directorate-General of Personnel Administration, and lunar dates and solar terms from the Central Weather Administration calendar tables. Both ship with the site with their edition shown, and a year the authority has not announced says so instead of being estimated.',
      },
    },
    contentReview: taiwanCalendarContentReview,
  },
  {
    /*
     * Withdrawn by docs/adr/0021-withdraw-custom-calendar.md. The slug stays
     * reserved so nothing else can claim it, and its old page forwards to the
     * Taiwan calendar. Calendars a device already saved remain in the local
     * asset manager, where they can be reviewed and deleted.
     */
    slug: 'custom-calendar', category: 'time-calendar', icon: 'calendar-plus',
    availability: {
      state: 'unpublished',
      reason: { 'zh-tw': '工具已下架。', en: 'This tool has been withdrawn.' },
      redirectTo: 'taiwan-calendar',
    },
    name: { 'zh-tw': '自訂行事曆', en: 'Custom Calendar' },
    description: { 'zh-tw': '在台灣行事曆上加註自己的放假、上班與備註。', en: 'Add your own days off, working days, and notes on the Taiwan calendar.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
  pdfSignatureDefinition,
  compliantProductImageDefinition,
  {
    /*
     * Reserved by T26 (#28), not built. The feasibility gate in
     * docs/adr/0017-do-not-publish-word-to-pdf-in-the-browser.md returned no-go,
     * so the slug is held here — where every registry test can see it is not
     * published — rather than left free for something else to claim.
     */
    slug: 'word-to-pdf', category: 'document', icon: 'file-text',
    availability: { state: 'unpublished', reason: { 'zh-tw': '瀏覽器本機轉檔未通過可行性驗證。', en: 'Browser-local conversion did not pass its feasibility gate.' } },
    name: { 'zh-tw': 'Word 轉 PDF', en: 'Word to PDF' },
    description: { 'zh-tw': '在本機把 DOCX 轉成 PDF。', en: 'Turn a DOCX into a PDF on your own device.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
  {
    slug: 'document-counter', category: 'document', icon: 'file-text',
    availability: { state: 'unpublished', reason: { 'zh-tw': '工具尚未完成。', en: 'This tool is not ready yet.' } },
    name: { 'zh-tw': '文件字數統計', en: 'Document counter' },
    description: { 'zh-tw': '計算中文字、英文單字、段落與閱讀時間。', en: 'Count characters, words, paragraphs, and reading time.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
  {
    slug: 'image-resizer', category: 'image-commerce', icon: 'image',
    availability: { state: 'unpublished', reason: { 'zh-tw': '工具尚未完成。', en: 'This tool is not ready yet.' } },
    name: { 'zh-tw': '圖片尺寸調整', en: 'Image resizer' },
    description: { 'zh-tw': '批次調整圖片尺寸，內容不離開裝置。', en: 'Resize image batches without files leaving your device.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
  {
    slug: 'image-cropper', category: 'image-commerce', icon: 'crop', status: { kind: 'pro' },
    availability: { state: 'unpublished', reason: { 'zh-tw': '工具尚未完成。', en: 'This tool is not ready yet.' } },
    name: { 'zh-tw': '圖片裁切', en: 'Image cropper' },
    description: { 'zh-tw': '依社群、證件與自訂比例快速裁切。', en: 'Crop for social, ID, and custom aspect ratios.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
  {
    slug: 'json-formatter', category: 'document', icon: 'braces',
    availability: { state: 'unpublished', reason: { 'zh-tw': '工具尚未完成。', en: 'This tool is not ready yet.' } },
    name: { 'zh-tw': 'JSON 格式化', en: 'JSON formatter' },
    description: { 'zh-tw': '格式化、壓縮並找出 JSON 語法問題。', en: 'Format, minify, and locate JSON syntax issues.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
  {
    slug: 'csv-viewer', category: 'document', icon: 'table',
    availability: { state: 'unpublished', reason: { 'zh-tw': '工具尚未完成。', en: 'This tool is not ready yet.' } },
    name: { 'zh-tw': 'CSV 檢視器', en: 'CSV viewer' },
    description: { 'zh-tw': '在本機快速預覽欄位與資料列。', en: 'Preview columns and rows locally.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
  {
    slug: 'text-counter', category: 'document', icon: 'type',
    availability: { state: 'unpublished', reason: { 'zh-tw': '工具尚未完成。', en: 'This tool is not ready yet.' } },
    name: { 'zh-tw': '文字計數器', en: 'Text counter' },
    description: { 'zh-tw': '即時計算字元、行數與去除空白後長度。', en: 'Count characters, lines, and trimmed length instantly.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
  {
    slug: 'case-converter', category: 'document', icon: 'case-sensitive',
    availability: { state: 'unpublished', reason: { 'zh-tw': '工具尚未完成。', en: 'This tool is not ready yet.' } },
    name: { 'zh-tw': '英文大小寫轉換', en: 'Case converter' },
    description: { 'zh-tw': '轉換標題、句首、camelCase 與 kebab-case。', en: 'Convert title, sentence, camel, and kebab case.' },
    aliases: { 'zh-tw': [], en: [] }, keywords: { 'zh-tw': [], en: [] },
  },
]

const toolRegistryIssues = validateToolRegistry(registeredTools)
if (toolRegistryIssues.length) {
  throw new Error(`Invalid tool registry:\n${toolRegistryIssues.join('\n')}`)
}

export const publishedTools = registeredTools.filter(isPublishedTool)
export const publishedToolCategories = categoriesForTools(publishedTools)
/** Registered but not yet public. Tests assert these never reach an indexable surface. */
export const unpublishedToolSlugs = registeredTools.filter(tool => !isPublishedTool(tool)).map(tool => tool.slug)

export function copy<T extends LocalizedCopy>(value: T, locale: LocaleCode) {
  return value[locale]
}

export function formatReviewDate(value: string, locale: LocaleCode) {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'zh-TW', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))
}

/** The bilingual completeness rule every registry and content module validates against. */
export function hasLocalizedCopy(value: LocalizedCopy | undefined) {
  return Boolean(value?.['zh-tw']?.trim() && value.en?.trim())
}

export function isSupportedLocale(value: string): value is LocaleCode {
  return supportedLocales.some(locale => locale === value)
}

export function getCategory(id: string) {
  return toolCategories.find(category => category.id === id)
}

/**
 * NEW is the only status that follows a clock. Public surfaces are prerendered,
 * so the clock has to be passed in: without one the label stays undecided
 * rather than falling back to whatever date the caller happens to run on, which
 * for a prerendered page is the build machine's and not the visitor's device.
 */
export function getVisibleStatus(status: ToolStatusMetadata | undefined, now?: Date) {
  if (!status) return undefined
  if (status.kind !== 'new') return status.kind
  if (!now) return undefined

  const date = now.toISOString().slice(0, 10)
  if (status.startsAt && date < status.startsAt) return undefined
  if (status.endsAt && date > status.endsAt) return undefined
  return status.kind
}

export function getTool(slug: string) {
  return publishedTools.find(tool => tool.slug === slug)
}

/** Every tool page keeps the standard workspace until its own definition asks for a wide one. */
export function getToolWorkspaceWidth(tool: Pick<PublishedToolDefinition, 'pagePresentation'>): ToolWorkspaceWidth {
  return tool.pagePresentation.workspace ?? 'standard'
}

export function toolsByCategory(categoryId: string) {
  return publishedTools.filter(tool => tool.category === categoryId)
}

export function categoriesForTools(tools: PublishedToolDefinition[]) {
  return toolCategories.filter(category => tools.some(tool => tool.category === category.id))
}

export function searchTools(query: string, locale: LocaleCode) {
  const localeTag = locale === 'en' ? 'en' : 'zh-TW'
  const normalizedQuery = query.trim().toLocaleLowerCase(localeTag)
  if (!normalizedQuery) return []

  return publishedTools
    .map((tool, index) => {
      const normalize = (value: string) => value.toLocaleLowerCase(localeTag)
      const name = normalize(copy(tool.name, locale))
      const aliases = tool.aliases[locale].map(normalize)
      const keywords = tool.keywords[locale].map(normalize)
      const description = normalize(copy(tool.description, locale))
      const category = getCategory(tool.category)
      const categoryTerms = category
        ? [normalize(copy(category.name, locale)), normalize(copy(category.description, locale))]
        : []

      let rank = Number.POSITIVE_INFINITY
      if (name === normalizedQuery) rank = 0
      else if (name.startsWith(normalizedQuery)) rank = 1
      else if ([name, ...aliases, ...keywords, ...categoryTerms].some(term => term.includes(normalizedQuery))) rank = 2
      else if (description.includes(normalizedQuery)) rank = 3

      return { index, rank, tool }
    })
    .filter(result => Number.isFinite(result.rank))
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map(result => result.tool)
}

export function localeUrl(locale: LocaleCode, path: string) {
  return `${siteOrigin}/${locale}${path}`
}

export function getPublicToolRoutes() {
  return supportedLocales.flatMap(locale => publishedTools.map(tool => `/${locale}/tools/${tool.slug}/`))
}

/**
 * Localized pages that are not a single tool, as prerendering reads them. Which
 * of them a search engine is invited to index is decided in `sitemap.ts`.
 */
export function getPublicPageRoutes() {
  return supportedLocales.flatMap(locale => [
    `/${locale}/`,
    `/${locale}/tools/`,
    `/${locale}/design-system/`,
  ])
}

/**
 * Every locale of a withdrawn tool page, paired with the published page it now
 * forwards to. These are redirects, never pages: nothing here is prerendered as
 * content, listed in the sitemap, or linked from the site.
 */
export function getWithdrawnToolRedirects(definitions: ToolDefinition[] = registeredTools) {
  return supportedLocales.flatMap(locale => definitions.flatMap((tool) => {
    if (isPublishedTool(tool) || !tool.availability.redirectTo) return []
    return [{ from: `/${locale}/tools/${tool.slug}/`, to: `/${locale}/tools/${tool.availability.redirectTo}/` }]
  }))
}

/** Turns a slug list — saved on a device, or curated for the landing page — into published tools. */
export function resolvePublishedTools(slugs: string[]) {
  return slugs
    .map(slug => findPublishedTool(slug, publishedTools))
    .filter((tool): tool is PublishedToolDefinition => Boolean(tool))
}

/**
 * The current slug of a tool a device saved earlier, or nothing when the tool
 * was withdrawn. Saved lists are cleaned against this answer, so a stale device
 * record can never produce a dead navigation target. No registered tool has been
 * renamed yet, so `tools` lets a test exercise the rename path the registry
 * cannot show on its own.
 */
export function resolveToolSlug(slug: string, tools: PublishedToolDefinition[] = publishedTools) {
  return findPublishedTool(slug, tools)?.slug
}

function findPublishedTool(slug: string, tools: PublishedToolDefinition[]) {
  return tools.find(tool => tool.slug === slug)
    ?? tools.find(tool => tool.formerSlugs?.includes(slug))
}

export function getUnavailableCapabilities(
  requirements: ToolCapability[],
  available: Partial<Record<ToolCapability, boolean>>,
) {
  return requirements.filter(requirement => !available[requirement])
}

export function validateToolRegistry(definitions: ToolDefinition[] = registeredTools) {
  const issues: string[] = []
  const slugs = new Set<string>()
  const registeredSlugs = new Set(definitions.map(definition => definition.slug))
  const publishedSlugs = new Set(definitions.filter(isPublishedTool).map(definition => definition.slug))
  const formerSlugs = new Set<string>()
  const categoryIds = new Set(toolCategories.map(category => category.id))
  const iconKeys = new Set<string>(toolIcons)

  for (const tool of definitions) {
    const prefix = `[${tool.slug || 'missing-slug'}]`

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tool.slug)) issues.push(`${prefix} slug must be stable English kebab-case`)
    if (slugs.has(tool.slug)) issues.push(`${prefix} duplicate slug`)
    slugs.add(tool.slug)

    for (const formerSlug of tool.formerSlugs ?? []) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(formerSlug)) issues.push(`${prefix} former slug must be stable English kebab-case: ${formerSlug}`)
      if (registeredSlugs.has(formerSlug)) issues.push(`${prefix} former slug must not collide with a registered slug: ${formerSlug}`)
      if (formerSlugs.has(formerSlug)) issues.push(`${prefix} duplicate former slug: ${formerSlug}`)
      formerSlugs.add(formerSlug)
    }

    if (!categoryIds.has(tool.category)) issues.push(`${prefix} unknown category: ${tool.category}`)
    if (!iconKeys.has(tool.icon)) issues.push(`${prefix} unknown icon: ${tool.icon}`)
    if (!hasLocalizedCopy(tool.name)) issues.push(`${prefix} missing localized name`)
    if (!hasLocalizedCopy(tool.description)) issues.push(`${prefix} missing localized description`)

    if (tool.status?.kind === 'new') {
      if (!isIsoDate(tool.status.startsAt) || !isIsoDate(tool.status.endsAt) || tool.status.startsAt! > tool.status.endsAt!) {
        issues.push(`${prefix} NEW status requires a valid startsAt/endsAt range`)
      }
    }
    if (tool.status?.kind === 'hot' && !tool.status.source?.trim()) {
      issues.push(`${prefix} HOT status requires a source`)
    }

    if (!isPublishedTool(tool)) {
      const target = tool.availability.redirectTo
      if (target !== undefined && !publishedSlugs.has(target)) {
        issues.push(`${prefix} a withdrawn tool must redirect to a published tool: ${target}`)
      }
      continue
    }

    const published = tool as Partial<PublishedToolDefinition> & Pick<PublishedToolDefinition, 'availability'>
    if (!isIsoDate(published.availability.publishedAt)) issues.push(`${prefix} published tool requires publishedAt`)
    if (!published.routeComponentKey?.trim()) issues.push(`${prefix} published tool requires a workspace component key`)
    if (!published.capabilities?.length) issues.push(`${prefix} published tool requires capability metadata`)
    issues.push(...validateOfflineRegistration(prefix, published))
    if (!hasLocalizedCopy(published.acceptedInput)) issues.push(`${prefix} published tool requires accepted input copy`)
    if (!hasLocalizedCopy(published.localProcessingStatement)) issues.push(`${prefix} published tool requires local-processing copy`)
    const workspaceWidth = published.pagePresentation?.workspace
    if (workspaceWidth !== undefined && !(toolWorkspaceWidths as readonly string[]).includes(workspaceWidth)) {
      issues.push(`${prefix} unknown workspace width: ${workspaceWidth}`)
    }
    if (!published.seo?.contentKey?.trim() || !hasLocalizedCopy(published.seo.title) || !hasLocalizedCopy(published.seo.description) || !hasLocalizedCopy(published.seo.answer)) {
      issues.push(`${prefix} published tool requires complete SEO/AEO metadata`)
    }
    if (published.contentReview) {
      if (
        !isIsoDate(published.contentReview.reviewedAt)
        || !isIsoDate(published.contentReview.sourceEffectiveAt)
        || !hasLocalizedCopy(published.contentReview.sourceEdition)
        || !published.contentReview.sources?.length
        || published.contentReview.sources.some(source => !hasLocalizedCopy(source.title) || !isHttpsUrl(source.url))
      ) {
        issues.push(`${prefix} published tool requires content/source review metadata`)
      }
    }
    else if (!published.pagePresentation?.showLocalProcessingStatement) {
      issues.push(`${prefix} a tool without content sources must say how it handles the visitor's content`)
    }
  }

  return issues
}


/**
 * Offline capability and cache version are one decision: a tool is either
 * usable straight from the App Shell cache, or it names the exact versioned
 * first-party assets it must download first. Nothing in between can be
 * explained honestly to a visitor before they start work.
 */
function validateOfflineRegistration(prefix: string, tool: Partial<PublishedToolDefinition>) {
  const issues: string[] = []
  const assets = tool.offlineAssets ?? []
  const seen = new Set<string>()

  if (tool.offlineMode === 'ready' && assets.length) {
    issues.push(`${prefix} an offline ready tool must not require a downloaded asset`)
  }
  if (tool.offlineMode !== 'ready' && !assets.length) {
    issues.push(`${prefix} a tool that is not offline ready must declare at least one versioned offline asset`)
  }

  for (const asset of assets) {
    if (seen.has(asset.id)) issues.push(`${prefix} duplicate offline asset id: ${asset.id}`)
    seen.add(asset.id)

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(asset.id)) issues.push(`${prefix} offline asset id must be stable English kebab-case: ${asset.id}`)
    if (!isFirstPartyVersionedAssetUrl(asset.url, asset.version)) {
      issues.push(`${prefix} offline asset ${asset.id} must serve its version from a first-party versioned URL`)
    }
    if (!(asset.bytes > 0)) issues.push(`${prefix} offline asset ${asset.id} requires a positive size`)
    if (!/^[0-9a-f]{64}$/.test(asset.sha256 ?? '')) issues.push(`${prefix} offline asset ${asset.id} requires a lowercase SHA-256 digest`)
    if (!asset.label?.['zh-tw']?.trim() || !asset.label.en?.trim()) issues.push(`${prefix} offline asset ${asset.id} requires a localized label`)
  }

  return issues
}

/** Versioned application assets come from a toolsliang-controlled origin only, never a third-party CDN. */
function isFirstPartyVersionedAssetUrl(url: string, version: string) {
  return Boolean(version?.trim())
    && url.startsWith(`${offlineAssetPathPrefix}/`)
    && url.includes(version)
}

function isPublishedTool(tool: ToolDefinition): tool is PublishedToolDefinition {
  return tool.availability.state === 'published'
}

function isIsoDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  }
  catch {
    return false
  }
}
