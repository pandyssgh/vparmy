import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createClient } from '@supabase/supabase-js'
import {
  Activity, Archive, ArrowUpRight, BookOpen, Check, ChevronDown, ChevronRight,
  ClipboardList, Clock3, FileBadge, FileCheck2, FilePlus2, FileText, FolderOpen,
  Home, LogOut, Menu, MessageSquareText, Search, Settings, Shield, ShieldCheck,
  Users, X, Zap, LockKeyhole, ExternalLink, Bell, CircleHelp, Award, UserRound
} from 'lucide-react'
import './style.css'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

const ranks = ['Рядовой', 'Ефрейтор', 'Младший сержант', 'Сержант', 'Старший сержант', 'Старшина', 'Прапорщик', 'Старший прапорщик', 'Младший лейтенант', 'Лейтенант', 'Старший лейтенант', 'Капитан', 'Майор', 'Подполковник', 'Полковник', 'Генерал-майор', 'Генерал-лейтенант', 'Генерал-полковник', 'Генерал армии']
const positions = ['Стажёр ВП', 'Инспектор ВП', 'Инструктор ВП', 'Дознаватель ВП', 'Зам. комбата ВП', 'Комбат ВП', 'Инспектор комендатуры', 'Инструктор комендатуры', 'Комендант гарнизона']
const accessNames = { none: 'Бесправный', member: 'Военнослужащий ВП', senior: 'Старший состав', leadership: 'Руководство ВП' }
const nav = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'people', label: 'Личный состав', icon: Users },
  { id: 'knowledge', label: 'База данных', icon: BookOpen },
  { id: 'builder', label: 'Конструктор бланков', icon: FileText },
  { id: 'reports', label: 'Мои рапорты', icon: ClipboardList },
  { id: 'stats', label: 'Статистика', icon: Activity },
]
const blankProfile = { surname: '', first_name: '', patronymic: '', rank: 'Рядовой', static_id: '', position: 'Стажёр ВП' }

function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [page, setPage] = useState('home')
  const [loading, setLoading] = useState(true)
  const [mobileNav, setMobileNav] = useState(false)
  const [notice, setNotice] = useState('')
  const configured = Boolean(supabase)

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user || !supabase) { setProfile(null); return }
    supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle().then(({ data }) => setProfile(data))
  }, [session])

  const signIn = async () => {
    if (!supabase) return setNotice('Сначала подключите Supabase и Discord OAuth по инструкции в README.md.')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: window.location.origin + import.meta.env.BASE_URL } })
    if (error) setNotice(error.message)
  }
  const signOut = async () => { await supabase?.auth.signOut(); setPage('home') }
  const canSeeInternal = profile && profile.access_level !== 'none'
  const canManage = profile?.access_level === 'leadership'

  if (loading) return <div className="loading-screen"><div className="brand-mark"><Shield size={25}/></div><span>ЗАГРУЗКА СИСТЕМЫ</span></div>
  if (!session) return <Login configured={configured} signIn={signIn} notice={notice} />

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Shield size={23}/></div><div><b>ГУВП</b><span>ИНФОРМАЦИОННАЯ СИСТЕМА</span></div><button className="icon-btn mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <div className="side-caption">РАБОЧЕЕ ПРОСТРАНСТВО</div>
      <nav>{nav.map(item => <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''} ${!canSeeInternal ? 'locked' : ''}`} onClick={() => { if (canSeeInternal) setPage(item.id); else setNotice('Доступ откроется после одобрения заявки руководством.') }}><item.icon size={18}/><span>{item.label}</span>{page === item.id && <i/>}</button>)}</nav>
      {canManage && <><div className="side-caption side-gap">УПРАВЛЕНИЕ</div><button className={`nav-item ${page === 'admin' ? 'active' : ''}`} onClick={() => setPage('admin')}><Settings size={18}/><span>Панель руководства</span></button></>}
      <div className="sidebar-bottom"><div className="system-status"><span className="status-dot"/>СИСТЕМА РАБОТАЕТ</div><span className="version">RMRP · VP PORTAL 1.0</span></div>
    </aside>
    {mobileNav && <div className="scrim" onClick={() => setMobileNav(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="icon-btn menu-btn" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumbs">ГУВП <ChevronRight size={14}/> <span>{nav.find(n => n.id === page)?.label || 'Панель руководства'}</span></div><div className="top-actions"><span className="secure-label"><LockKeyhole size={13}/> ЗАЩИЩЁННЫЙ ДОСТУП</span><button className="icon-btn" title="Уведомления"><Bell size={18}/></button><div className="user-chip"><div className="avatar">{(profile?.surname || session.user.user_metadata?.full_name || 'С').slice(0,1).toUpperCase()}</div><div><b>{profile?.surname ? `${profile.surname} ${profile.first_name || ''}` : 'Новый пользователь'}</b><span>{accessNames[profile?.access_level || 'none']}</span></div><button className="icon-btn logout" onClick={signOut} title="Выйти"><LogOut size={17}/></button></div></div></header>
      <div className="page-content">
        {!profile ? <ProfileSetup session={session} onSaved={setProfile} /> : !canSeeInternal ? <Pending profile={profile} onProfile={setProfile} /> : <>
          {page === 'home' && <Dashboard profile={profile} setPage={setPage}/>}
          {page === 'people' && <People/>}
          {page === 'knowledge' && <Knowledge/>}
          {page === 'builder' && <Builder profile={profile}/>}
          {page === 'reports' && <Reports/>}
          {page === 'stats' && <Stats/>}
          {page === 'admin' && canManage && <Admin/>}
        </>}
        {notice && <div className="toast"><span>{notice}</span><button onClick={() => setNotice('')}><X size={16}/></button></div>}
      </div>
      <footer className="footer"><span>ГУВП · Главное управление военной полиции</span><span>РОЛЕВОЙ ПРОЕКТ RMRP <i/> НЕ ЯВЛЯЕТСЯ ОФИЦИАЛЬНЫМ ГОСУДАРСТВЕННЫМ РЕСУРСОМ</span></footer>
    </main>
  </div>
}

function Login({ configured, signIn, notice }) {
  return <div className="login-screen"><div className="login-grid"/><div className="login-card"><div className="login-emblem"><Shield size={35}/></div><div className="eyebrow">RMRP · ВНУТРЕННИЙ ПОРТАЛ</div><h1>Главное управление<br/><em>военной полиции</em></h1><p className="login-desc">Единая информационная система подразделения. Документы, личный состав и служебная информация в одном пространстве.</p><div className="login-rule"/><button className="discord-btn" onClick={signIn}><DiscordIcon/>Авторизоваться через Discord<ArrowUpRight size={17}/></button>{!configured && <div className="config-note"><CircleHelp size={15}/> Для включения авторизации требуется подключить Supabase. Инструкция находится в README.</div>}{notice && <div className="inline-error">{notice}</div>}<div className="login-security"><LockKeyhole size={13}/> ДОСТУП ТОЛЬКО ДЛЯ АВТОРИЗОВАННЫХ ПОЛЬЗОВАТЕЛЕЙ</div></div><div className="login-footer">RMRP ROLEPLAY SIMULATION <span>·</span> GU VP INFORMATION SYSTEM</div></div>
}
function DiscordIcon(){return <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.7 5.3A18.4 18.4 0 0 0 15.2 4l-.6 1.2a17 17 0 0 0-5.2 0L8.8 4a18.4 18.4 0 0 0-4.5 1.3C1.5 9.5.7 13.6 1.1 17.7a18.2 18.2 0 0 0 5.5 2.8l1.2-2a11.8 11.8 0 0 1-1.9-.9l.5-.4a13 13 0 0 0 11.2 0l.5.4a11.8 11.8 0 0 1-1.9.9l1.2 2a18.2 18.2 0 0 0 5.5-2.8c.5-4.8-.8-8.8-3.2-12.4ZM8.7 14.5c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Zm6.6 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Z"/></svg>}
function PageTitle({eyebrow,title,description,action}){return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</div>}
function Dashboard({profile,setPage}){return <><PageTitle eyebrow="ОБЗОР СИСТЕМЫ / 01" title="Главная" description={`Добро пожаловать, ${profile.first_name || 'сотрудник'}. Сводная информация подразделения.`} action={<div className="date-pill"><Clock3 size={15}/> {new Date().toLocaleDateString('ru-RU',{day:'2-digit',month:'long',year:'numeric'})}</div>}/><div className="welcome-strip"><div className="welcome-icon"><ShieldCheck size={24}/></div><div><b>Служебное пространство ГУВП</b><span>Работа с документацией, учебными материалами и внутренней статистикой подразделения.</span></div><span className="welcome-tag">ВНУТРЕННИЙ ПОРТАЛ</span></div><div className="section-label">СВОДКА ПОДРАЗДЕЛЕНИЯ</div><div className="metric-grid"><Metric icon={Users} label="Личный состав" value="—" hint="Данные загружаются из реестра"/><Metric icon={FileText} label="Мои рапорты" value="—" hint="Отправленные документы"/><Metric icon={Award} label="Баланс баллов" value="—" hint="Подтверждённые начисления"/><Metric icon={Activity} label="Активность" value="—" hint="За текущую неделю"/></div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><div><div className="section-label">БЫСТРЫЙ ДОСТУП</div><h3>Рабочие разделы</h3></div><ArrowUpRight size={17}/></div><div className="quick-grid"><Quick icon={BookOpen} title="База данных" desc="Уставы, лекции и инструкции" onClick={()=>setPage('knowledge')}/><Quick icon={FilePlus2} title="Создать документ" desc="Заполнить и оформить рапорт" onClick={()=>setPage('builder')}/><Quick icon={ClipboardList} title="Мои рапорты" desc="Статусы и история подачи" onClick={()=>setPage('reports')}/><Quick icon={Users} title="Личный состав" desc="Реестр военнослужащих" onClick={()=>setPage('people')}/></div></section><section className="panel"><div className="panel-head"><div><div className="section-label">ВАЖНАЯ ИНФОРМАЦИЯ</div><h3>Объявления</h3></div><Bell size={17}/></div><div className="empty-state"><div className="empty-icon"><MessageSquareText size={20}/></div><b>Объявлений пока нет</b><span>Новые сообщения руководства появятся здесь.</span></div></section></div><section className="panel profile-summary"><div className="panel-head"><div><div className="section-label">ВАШИ ДАННЫЕ</div><h3>Служебный профиль</h3></div><UserRound size={17}/></div><div className="profile-data"><Info label="Фамилия и имя" value={`${profile.surname} ${profile.first_name} ${profile.patronymic||''}`}/><Info label="Звание" value={profile.rank}/><Info label="Должность" value={profile.position}/><Info label="Статик" value={profile.static_id}/></div></section></>}
function Metric({icon:Icon,label,value,hint}){return <div className="metric-card"><div className="metric-top"><span>{label}</span><Icon size={18}/></div><strong>{value}</strong><small>{hint}</small></div>}
function Quick({icon:Icon,title,desc,onClick}){return <button className="quick-item" onClick={onClick}><div className="quick-icon"><Icon size={19}/></div><div><b>{title}</b><span>{desc}</span></div><ChevronRight size={16}/></button>}
function Info({label,value}){return <div className="info-cell"><span>{label}</span><b>{value||'Не указано'}</b></div>}
function ProfileSetup({session,onSaved}){const [form,setForm]=useState(blankProfile);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const update=(k,v)=>setForm(p=>({...p,[k]:v}));const submit=async e=>{e.preventDefault();setBusy(true);setError('');const row={...form,id:session.user.id,discord_id:session.user.id,access_level:'none',application_status:'pending'};const {data,error}=await supabase.from('profiles').upsert(row).select().single();setBusy(false);if(error)setError(error.message);else onSaved(data)};return <div className="form-wrap"><PageTitle eyebrow="ПЕРВИЧНАЯ РЕГИСТРАЦИЯ" title="Служебный профиль" description="Заполните данные для подачи заявки на вступление в информационную систему."/><form className="panel form-panel" onSubmit={submit}><div className="form-section-title"><UserRound size={18}/> ЛИЧНЫЕ ДАННЫЕ</div><div className="form-grid"><Field label="Фамилия" value={form.surname} onChange={v=>update('surname',v)} required/><Field label="Имя" value={form.first_name} onChange={v=>update('first_name',v)} required/><Field label="Отчество" value={form.patronymic} onChange={v=>update('patronymic',v)}/><SelectField label="Звание" value={form.rank} options={ranks} onChange={v=>update('rank',v)}/><Field label="Статик (номер удостоверения)" value={form.static_id} onChange={v=>update('static_id',v)} required/><SelectField label="Должность" value={form.position} options={positions} onChange={v=>update('position',v)}/></div><div className="form-section-title separated"><ShieldCheck size={18}/> ПОДТВЕРЖДЕНИЕ ЗАЯВКИ</div><div className="application-note">После сохранения профиль получит статус «На рассмотрении». Руководство ВП проверит сведения и назначит уровень доступа.</div>{error&&<div className="inline-error">{error}</div>}<button className="primary-btn" disabled={busy}>{busy?'СОХРАНЕНИЕ...':'СОХРАНИТЬ И ПОДАТЬ ЗАЯВКУ'} <ArrowUpRight size={16}/></button></form></div>}
function Pending({profile,onProfile}){return <div className="pending-wrap"><div className="pending-icon"><Clock3 size={27}/></div><div className="eyebrow">ЗАЯВКА НА РАССМОТРЕНИИ</div><h2>Ожидайте решения руководства</h2><p>Ваш профиль создан. Доступ к внутренним разделам будет открыт после проверки заявки и назначения уровня прав.</p><div className="panel pending-details"><Info label="ФИО" value={`${profile.surname} ${profile.first_name} ${profile.patronymic||''}`}/><Info label="Статик" value={profile.static_id}/><Info label="Заявка" value="На рассмотрении"/><Info label="Уровень доступа" value="Бесправный"/></div><span className="pending-foot"><LockKeyhole size={14}/> Внутренние материалы недоступны до одобрения</span></div>}
function Field({label,value,onChange,required=false,placeholder=''}){return <label className="field"><span>{label}{required&&<i> *</i>}</span><input value={value||''} onChange={e=>onChange(e.target.value)} required={required} placeholder={placeholder}/></label>}
function SelectField({label,value,options,onChange}){return <label className="field"><span>{label}</span><div className="select-wrap"><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select><ChevronDown size={15}/></div></label>}
function People(){const [query,setQuery]=useState('');return <><PageTitle eyebrow="РЕЕСТР / 02" title="Личный состав" description="Единый реестр военнослужащих Главного управления военной полиции."/><div className="panel"><div className="toolbar"><div className="search-box"><Search size={16}/><input placeholder="Поиск по ФИО, званию или статику..." value={query} onChange={e=>setQuery(e.target.value)}/></div><span className="muted-count">РЕЕСТР СОТРУДНИКОВ</span></div><div className="empty-state large"><div className="empty-icon"><Users size={22}/></div><b>Реестр пока пуст</b><span>Одобренные профили сотрудников появятся здесь.</span></div></div></>}
function Knowledge(){const groups=[['Нормативные документы','Уставы, положения и внутренние регламенты',Archive],['Учебные материалы','Лекции, инструкции и методические пособия',BookOpen],['Служебная деятельность','Порядок несения службы и должностные обязанности',ShieldCheck],['Работа с системой','Руководство пользователя и правила оформления документов',CircleHelp]];return <><PageTitle eyebrow="ИНФОРМАЦИОННЫЙ ФОНД / 03" title="База данных" description="Единое хранилище учебных, нормативных и справочных материалов подразделения."/><div className="knowledge-grid">{groups.map(([title,desc,Icon],i)=><button className="knowledge-card" key={title}><div className="knowledge-icon"><Icon size={21}/></div><div className="knowledge-number">РАЗДЕЛ 0{i+1}</div><h3>{title}</h3><p>{desc}</p><div className="knowledge-bottom"><span>ОТКРЫТЬ РАЗДЕЛ</span><ArrowUpRight size={16}/></div></button>)}</div><div className="info-banner"><Shield size={18}/><span>Материалы базы данных доступны только авторизованным сотрудникам с одобренным уровнем доступа.</span></div></>}
function Builder({profile}){const [type,setType]=useState('promotion');const [form,setForm]=useState({recipient:'Руководству Главного управления военной полиции',subject:'',details:'',period:'',points:''});const types=[['promotion','Рапорт на повышение'],['weekly','Еженедельный отчёт'],['discipline','Рапорт на взыскание'],['incident','Рапорт об обнаружении признаков преступления']];const title=types.find(x=>x[0]===type)[1];const update=(k,v)=>setForm(p=>({...p,[k]:v}));const paper=`${form.recipient}\n\nРАПОРТ\n\nОт: ${profile.surname} ${profile.first_name} ${profile.patronymic||''}\nЗвание: ${profile.rank}\nДолжность: ${profile.position}\nСтатик: ${profile.static_id}\n\n${title.toUpperCase()}\n\n${form.subject}\n\n${form.details}\n\n${form.period?`Отчётный период: ${form.period}\n`:''}${form.points?`Баллы: ${form.points}\n`:''}\nДата: ${new Date().toLocaleDateString('ru-RU')}\nПодпись: ${profile.surname} ${profile.first_name}`;return <><PageTitle eyebrow="ДОКУМЕНТООБОРОТ / 04" title="Конструктор бланков" description="Формирование служебных документов по утверждённым шаблонам."/><div className="builder-layout"><section className="panel builder-controls"><div className="section-label">ТИП ДОКУМЕНТА</div>{types.map(([id,label])=><button key={id} onClick={()=>setType(id)} className={`document-choice ${type===id?'selected':''}`}><FileText size={17}/><span>{label}</span>{type===id&&<Check size={15}/>}</button>)}<div className="builder-hint"><Zap size={16}/><span>Поля профиля подставляются автоматически. Шаблоны и критерии проверки настраиваются руководством.</span></div></section><section className="panel editor-panel"><div className="panel-head"><div><div className="section-label">РЕДАКТОР ДОКУМЕНТА</div><h3>{title}</h3></div><span className="draft-tag">ЧЕРНОВИК</span></div><div className="editor-fields"><Field label="Кому" value={form.recipient} onChange={v=>update('recipient',v)}/><Field label="Тема / основание" value={form.subject} onChange={v=>update('subject',v)} placeholder="Укажите тему документа"/><label className="field"><span>Содержание</span><textarea rows="7" value={form.details} onChange={e=>update('details',e.target.value)} placeholder="Изложите обстоятельства, выполненную работу или основание обращения..."/></label>{type==='weekly'&&<div className="form-grid"><Field label="Отчётный период" value={form.period} onChange={v=>update('period',v)} placeholder="01.01.2026 — 07.01.2026"/><Field label="Количество баллов" value={form.points} onChange={v=>update('points',v)} placeholder="0"/></div>}{type==='promotion'&&<div className="validation-note"><ShieldCheck size={17}/><span>Проверка критериев повышения будет доступна после настройки справочника руководством.</span></div>}</div><div className="editor-actions"><button className="secondary-btn" onClick={()=>navigator.clipboard.writeText(paper)}><FileCheck2 size={16}/> СКОПИРОВАТЬ ТЕКСТ</button><button className="primary-btn" onClick={()=>window.print()}><FileBadge size={16}/> ПЕЧАТЬ / PDF</button></div></section></div></>}
function Reports(){return <><PageTitle eyebrow="ДОКУМЕНТООБОРОТ / 05" title="Мои рапорты" description="История отправленных документов и текущие статусы рассмотрения."/><div className="panel"><div className="empty-state large"><div className="empty-icon"><ClipboardList size={22}/></div><b>Документов пока нет</b><span>Созданные и отправленные рапорты будут отображаться в этом разделе.</span></div></div></>}
function Stats(){return <><PageTitle eyebrow="АНАЛИТИКА / 06" title="Статистика" description="Балловая система, недельные показатели и результаты подразделения."/><div className="metric-grid"><Metric icon={Award} label="Ваши баллы" value="—" hint="Подтверждённые начисления"/><Metric icon={Activity} label="Текущая неделя" value="—" hint="Сумма за неделю"/><Metric icon={Zap} label="Позиция в рейтинге" value="—" hint="Среди личного состава"/><Metric icon={Clock3} label="История" value="—" hint="Сохранённые периоды"/></div><div className="panel empty-panel"><div className="section-label">НЕДЕЛЬНАЯ СТАТИСТИКА</div><div className="empty-state"><div className="empty-icon"><Activity size={21}/></div><b>Статистика ещё не сформирована</b><span>Данные появятся после настройки балловой системы.</span></div></div></>}
function Admin(){return <><PageTitle eyebrow="АДМИНИСТРИРОВАНИЕ / 07" title="Панель руководства" description="Управление доступом, справочниками, шаблонами и настройками системы."/><div className="admin-grid">{[['Заявки пользователей','Рассмотрение заявок на доступ',Users],['Уровни доступа','Назначение и изменение прав',ShieldCheck],['Справочник повышений','Звания, стаж и критерии',Award],['Балловая система','Виды работ и начисления',Zap],['Шаблоны документов','Поля и структура бланков',FileText],['База знаний','Публикация лекций и инструкций',BookOpen],['Журнал действий','История административных операций',Activity],['Настройки системы','Общие параметры портала',Settings]].map(([t,d,I])=><button className="admin-card" key={t}><I size={20}/><b>{t}</b><span>{d}</span><ChevronRight size={16}/></button>)}</div><div className="info-banner"><LockKeyhole size={18}/><span>Административные операции выполняются только через защищённые политики базы данных. Интерфейс раздела подготовлен; формы управления подключаются следующим этапом.</span></div></>}

createRoot(document.getElementById('root')).render(<App />)
