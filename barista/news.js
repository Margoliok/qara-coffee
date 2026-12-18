// Новости для гостей: список, редактор, порядок.
import { html, Component } from '../js/vendor/preact-htm.js';
import { call, Dialog, errText } from './common.js';

const EMPTY = { titleKk: '', titleRu: '', textKk: '', textRu: '', img: '', link: '', branch: null, evening: false, published: true, startsOn: null, endsOn: null };
const day = (s) => s.split('-').reverse().slice(0, 2).join('.');
const period = (n) => [n.startsOn && 'с ' + day(n.startsOn), n.endsOn && 'по ' + day(n.endsOn)].filter(Boolean).join(' ');

export class NewsPage extends Component {
  constructor() { super(); this.state = { data: null, edit: null, gone: null, error: '' }; }
  componentDidMount() { this.load(); }
  async load() { try { this.setState({ data: await call('GET', '/news') }); } catch (e) { this.setState({ error: errText(e) }); } }
  async run(fn, after) { try { await fn(); this.setState({ error: '', ...after }); await this.load(); } catch (e) { this.setState({ error: errText(e) }); } }
  save(e) {
    e.preventDefault();
    const { id, ...body } = this.state.edit;
    this.run(() => (id ? call('PUT', '/news/' + id, body) : call('POST', '/news', body)), { edit: null });
  }

  Editor(n) {
    const { pictures, categories, locations } = this.state.data;
    const close = () => this.setState({ edit: null, error: '' }), patch = (p) => this.setState((s) => ({ edit: { ...s.edit, ...p }, error: '' }));
    const text = (key, label, rows) => html`<label class="field">${label}${rows ? html`<textarea required maxlength="600" rows=${rows} value=${n[key]} onInput=${(e) => patch({ [key]: e.target.value })}></textarea>` : html`<input required maxlength="80" value=${n[key]} onInput=${(e) => patch({ [key]: e.target.value })} />`}</label>`;
    return html`<${Dialog} label="Новость" onClose=${close}><form style="display:contents" onSubmit=${(e) => this.save(e)}>
      <h2>${n.id ? 'Изменить новость' : 'Новая новость'}</h2>
      ${n.evening && html`<div class="muted">Новость о вечерней скидке. Вместо {percent}, {from} и {cats} гость увидит процент, время и разделы из настроек. Если скидку выключить, новость скроется сама.</div>`}
      ${text('titleRu', 'Заголовок по-русски')}${text('titleKk', 'Заголовок по-казахски')}
      ${text('textRu', 'Текст по-русски', 4)}${text('textKk', 'Текст по-казахски', 4)}
      <div class="pics" role="radiogroup" aria-label="Картинка">${pictures.map((p, i) => html`<button type="button" key=${p} role="radio" aria-checked=${String(n.img === p)} aria-label=${'Картинка ' + (i + 1)} onClick=${() => patch({ img: p })}><img src=${p} alt="" loading="lazy" /></button>`)}</div>
      <label class="field">Куда ведёт<select value=${n.link} onChange=${(e) => patch({ link: e.target.value })}><option value="">Никуда</option>${categories.map((c) => html`<option key=${c.id} value=${'menu:' + c.id}>Меню: ${c.ru}</option>`)}<option value="places">Кофейни</option><option value="garden">Бонусы</option></select></label>
      <label class="field">О какой кофейне<select value=${n.branch ?? ''} onChange=${(e) => patch({ branch: e.target.value || null })}><option value="">Обо всех</option>${locations.map((l) => html`<option key=${l.id} value=${l.id}>${l.ru}</option>`)}</select></label>
      <div class="line"><label class="field" style="flex:1">Показывать с<input type="date" value=${n.startsOn ?? ''} onInput=${(e) => patch({ startsOn: e.target.value || null })} /></label>
        <label class="field" style="flex:1">По<input type="date" value=${n.endsOn ?? ''} onInput=${(e) => patch({ endsOn: e.target.value || null })} /></label></div>
      <label class="check"><input type="checkbox" checked=${n.published} onChange=${(e) => patch({ published: e.target.checked })} />Показывать гостям</label>
      ${this.state.error && html`<div class="error" role="alert">${this.state.error}</div>`}
      <div class="acts"><button class="btn main wide" disabled=${!n.img}>${n.img ? 'Сохранить' : 'Выберите картинку'}</button><button type="button" class="btn" onClick=${close}>Назад</button></div>
      ${n.id && html`<button type="button" class="btn danger" onClick=${() => this.setState({ gone: n, edit: null })}>Удалить новость</button>`}
    </form></${Dialog}>`;
  }

  render(_, { data, edit, gone, error }) {
    return html`<main class="page"><div class="line" style="align-items:center;justify-content:space-between"><h1>Новости</h1><button class="btn main" disabled=${!data} onClick=${() => this.setState({ error: '', edit: { ...EMPTY } })}>Новая новость</button></div>
      <p class="muted">На главной видны первые пять, остальные на экране «Новости».</p>
      ${!edit && error && html`<div class="error" role="alert">${error}</div>`}
      ${data && !data.news.length && html`<p>Новостей нет.</p>`}
      <div class="rows" style="grid-template-columns:minmax(0,820px)">${data?.news.map((n, i) => { const off = n.evening && !data.evening.on, title = n.titleRu.replace('{from}', data.evening.from).replace('{percent}', data.evening.percent); return html`<div key=${n.id} class=${'row' + (n.published && !off ? '' : ' hidden')}><img src=${n.img} alt="" style="width:52px;height:52px;object-fit:contain" /><span class="name">${title}<div class="muted">${[!n.published && 'скрыта', off && 'скидка выключена', period(n)].filter(Boolean).join(', ')}</div></span>
        ${i > 0 && html`<button class="btn small" onClick=${() => this.run(() => call('POST', `/news/${n.id}/top`))}>Наверх</button>`}
        <button class="btn small" onClick=${() => this.setState({ error: '', edit: { ...n } })}>Изменить</button></div>`; })}</div>
      ${edit && this.Editor(edit)}
      ${gone && html`<${Dialog} label="Удалить новость" onClose=${() => this.setState({ gone: null })}><h2>Удалить эту новость?</h2><p style="margin:0">Вернуть её будет нельзя. Чтобы убрать новость на время, снимите отметку «Показывать гостям».</p>
        <div class="acts"><button class="btn danger wide" onClick=${() => this.run(() => call('DELETE', '/news/' + gone.id), { gone: null })}>Удалить</button><button class="btn" onClick=${() => this.setState({ gone: null })}>Назад</button></div></${Dialog}>`}</main>`;
  }
}
