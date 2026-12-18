// Тонкая обёртка над Telegram WebApp: старые версии и обычный браузер не ломают приложение.
const app = window.Telegram?.WebApp;
const has = (v) => !!app?.initData && app.isVersionAtLeast(v);

export const tg = {
  initData: app?.initData || '',
  hasBack: has('6.1'),
  canShareContact: has('6.9'),

  start(onChange) {
    if (!app?.initData) return;
    app.ready();
    app.expand();
    if (has('6.1')) { app.setHeaderColor('secondary_bg_color'); }
    if (has('6.9')) app.setHeaderColor('#0C4A24');
    if (has('7.7')) app.disableVerticalSwipes(); // прокрутка меню не должна закрывать приложение
    for (const e of ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged']) app.onEvent(e, onChange);
  },
  onBack(fn) { if (has('6.1')) app.BackButton.onClick(fn); },
  showBack(on) { if (has('6.1')) app.BackButton[on ? 'show' : 'hide'](); },
  /** Отступы под системные элементы, в пикселях экрана */
  insets() {
    const a = app?.safeAreaInset ?? {}, c = app?.contentSafeAreaInset ?? {};
    return { top: (a.top || 0) + (c.top || 0), bottom: (a.bottom || 0) + (c.bottom || 0) };
  },
  buzz(kind) { if (has('6.1')) app.HapticFeedback.notificationOccurred(kind); },
  openLink(url) { if (app?.initData) app.openLink(url); else window.open(url, '_blank', 'noopener'); },
  /** true, если человек согласился отправить свой номер боту */
  shareContact: () => new Promise((done) => app.requestContact((ok) => done(!!ok))),
  /** Разрешение боту писать. Отказ не мешает заказу: статус виден в приложении. */
  askToWrite: () => new Promise((done) => {
    if (!has('6.9') || app.initDataUnsafe?.user?.allows_write_to_pm) return done(null);
    app.requestWriteAccess((ok) => done(!!ok));
  })
};
