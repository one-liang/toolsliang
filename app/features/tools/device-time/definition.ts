import type { PublishedToolDefinition } from '@/features/tools/catalog'

export const deviceTimeDefinition: PublishedToolDefinition = {
  slug: 'device-time', category: 'time-calendar', icon: 'clock',
  availability: { state: 'published', publishedAt: '2026-09-05' },
  name: { 'zh-tw': '裝置時間', en: 'Device Time' },
  description: { 'zh-tw': '查看此裝置的日期、時間、時區與 UTC 時差。', en: 'View this device’s date, time, time zone, and UTC offset.' },
  aliases: { 'zh-tw': ['本機時間', '時鐘'], en: ['local clock', 'device clock'] },
  keywords: { 'zh-tw': ['日期', '秒數', '時區', '時差', '全螢幕', '12 小時制', '24 小時制'], en: ['date', 'seconds', 'time zone', 'UTC offset', 'full screen', '12-hour', '24-hour'] },
  processingClass: 'instant', routeComponentKey: 'DeviceTimeWorkspace',
  offlineMode: 'ready', capabilities: ['javascript'],
  acceptedInput: { 'zh-tw': '不需輸入；讀取此裝置的時鐘與時區設定。', en: 'No input needed; reads this device’s clock and time zone settings.' },
  localProcessingStatement: { 'zh-tw': '時間與時區只在此裝置讀取，不傳送或保存讀值。', en: 'Time and time zone are read only on this device. Readings are never sent or saved.' },
  pagePresentation: { showHeadingIcon: false, showLocalProcessingStatement: true },
  seo: {
    contentKey: 'device-time',
    title: { 'zh-tw': '現在時間：時分秒、日期與時區', en: 'Current Time on Your Device: Clock, Date, and Time Zone' },
    description: { 'zh-tw': '看現在幾點幾分幾秒，附日期、時區與 UTC 時差，可切換 12／24 小時制、放大到全螢幕並複製時間資訊。時間來自這台裝置的時鐘，並非網路校時。', en: 'See the current time to the second, with the date, time zone, and UTC offset. Switch between 12- and 24-hour clocks, go full screen, or copy the details. It reads this device’s clock and is not network-corrected.' },
    answer: { 'zh-tw': '裝置時間依據此裝置的時鐘與時區設定，可能因設定錯誤而不準確；它不是網路校正的國家標準時間，也不能作為時間證明。', en: 'Device time follows this device’s clock and time zone settings, which may be incorrect. It is not network-corrected official time or proof of time.' },
  },
}
