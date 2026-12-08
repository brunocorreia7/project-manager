import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { api, clearToken, getToken, saveToken } from './api'
import type { Project, ProjectPayload, User } from './types'

type IconName = 'grid' | 'folder' | 'plus' | 'search' | 'logout' | 'edit' | 'trash' | 'close' | 'arrow' | 'spark' | 'check'

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    folder: <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>,
    plus: <path d="M12 5v14M5 12h14"/>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></>,
    close: <path d="m18 6-12 12M6 6l12 12"/>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z"/><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [booting, setBooting] = useState(true)
  const [busy, setBusy] = useState(false)
  const [pageError, setPageError] = useState('')
  const [toast, setToast] = useState('')
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [query, setQuery] = useState('')
  const [dialogProject, setDialogProject] = useState<Project | null | 'new'>(null)

  const loadProjects = useCallback(async () => {
    const data = await api.projects()
    setProjects(data)
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
    setProjects([])
    setPageError('')
  }, [])

  useEffect(() => {
    const onExpired = () => logout()
    window.addEventListener('session-expired', onExpired)
    const start = async () => {
      if (!getToken()) {
        setBooting(false)
        return
      }
      try {
        const currentUser = await api.me()
        setUser(currentUser)
        await loadProjects()
      } catch {
        logout()
      } finally {
        setBooting(false)
      }
    }
    void start()
    return () => window.removeEventListener('session-expired', onExpired)
  }, [loadProjects, logout])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const filteredProjects = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('pt-BR')
    if (!normalized) return projects
    return projects.filter((project) => `${project.name} ${project.description ?? ''}`.toLocaleLowerCase('pt-BR').includes(normalized))
  }, [projects, query])

  async function authenticate(mode: 'login' | 'register', values: { name: string; email: string; password: string }) {
    setBusy(true)
    setPageError('')
    try {
      if (mode === 'register') await api.register(values.name, values.email, values.password)
      const result = await api.login(values.email, values.password)
      saveToken(result.access_token)
      const currentUser = await api.me()
      setUser(currentUser)
      await loadProjects()
      setToast(mode === 'register' ? 'Conta criada. Boas-vindas!' : 'Você entrou. Bem-vindo de volta!')
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }

  async function saveProject(payload: ProjectPayload) {
    setBusy(true)
    try {
      if (dialogProject === 'new') {
        await api.createProject(payload)
        setToast('Projeto criado com sucesso.')
      } else if (dialogProject) {
        await api.updateProject(dialogProject.id, payload)
        setToast('Projeto atualizado.')
      }
      await loadProjects()
      setDialogProject(null)
    } catch (error) {
      throw error
    } finally {
      setBusy(false)
    }
  }

  async function removeProject(project: Project) {
    if (!window.confirm(`Excluir o projeto “${project.name}”? Essa ação não pode ser desfeita.`)) return
    setBusy(true)
    try {
      await api.deleteProject(project.id)
      setProjects((current) => current.filter((item) => item.id !== project.id))
      setToast('Projeto excluído.')
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Não foi possível excluir o projeto.')
    } finally {
      setBusy(false)
    }
  }

  if (booting) return <div className="loading-screen"><div className="brand-mark"><Icon name="spark" size={21}/></div><span>Preparando seu espaço...</span></div>
  if (!user) return <AuthScreen mode={authMode} setMode={setAuthMode} onSubmit={authenticate} busy={busy} error={pageError} />

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#inicio" aria-label="Página inicial"><span className="brand-mark"><Icon name="spark" size={20}/></span><span>projeto<span className="brand-dot">.</span></span></a>
        <div className="workspace-label">ESPAÇO DE TRABALHO</div>
        <nav className="side-nav" aria-label="Navegação principal">
          <a className="nav-link active" href="#projetos"><Icon name="grid"/> Visão geral</a>
          <a className="nav-link" href="#projetos"><Icon name="folder"/> Meus projetos <span className="nav-count">{projects.length}</span></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="tip-card"><span className="tip-icon"><Icon name="spark" size={17}/></span><strong>Um passo de cada vez</strong><p>Grandes resultados começam com um projeto bem organizado.</p></div>
          <button className="profile-button" onClick={logout} title="Sair da conta"><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span><span className="profile-copy"><strong>{user.name}</strong><small>{user.email}</small></span><Icon name="logout" size={17}/></button>
        </div>
      </aside>

      <main className="main-content" id="projetos">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>Visão geral</strong></div><div className="topbar-right"><span className="status-dot"/> Tudo salvo</div></header>
        <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> SEU PAINEL</div><h1>Bom dia, {user.name.split(' ')[0]} <span className="wave">✳</span></h1><p className="welcome-subtitle">Aqui está um resumo do que está acontecendo nos seus projetos.</p></div><button className="button button-primary" onClick={() => setDialogProject('new')}><Icon name="plus"/> Novo projeto</button></section>
        <section className="stats-grid" aria-label="Resumo dos projetos">
          <article className="stat-card"><span className="stat-icon purple"><Icon name="folder"/></span><div><span className="stat-label">Projetos no total</span><strong className="stat-value">{projects.length}</strong></div><span className="stat-foot">na sua área</span></article>
          <article className="stat-card"><span className="stat-icon green"><Icon name="check"/></span><div><span className="stat-label">Acesso seguro</span><strong className="stat-value stat-word">Ativo</strong></div><span className="stat-foot">conta protegida</span></article>
          <article className="stat-card stat-highlight"><span className="stat-icon white"><Icon name="spark"/></span><div><span className="stat-label">Seu próximo passo</span><strong className="stat-value stat-word">Tire uma ideia do papel</strong></div><button className="stat-action" onClick={() => setDialogProject('new')} aria-label="Criar projeto"><Icon name="arrow"/></button></article>
        </section>

        <section className="projects-section">
          <div className="section-heading"><div><div className="section-kicker">ORGANIZE E ACOMPANHE</div><h2>Seus projetos <span className="project-count">{projects.length}</span></h2></div><label className="search-box"><Icon name="search" size={17}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar projeto..." aria-label="Buscar projeto"/><kbd>⌘ K</kbd></label></div>
          {pageError && <div className="inline-error">{pageError}</div>}
          {projects.length === 0 ? <div className="empty-state"><div className="empty-art"><span/><span/><span/><span/><Icon name="folder" size={30}/></div><h3>Seu espaço está pronto</h3><p>Crie seu primeiro projeto e comece a organizar suas ideias.</p><button className="button button-primary" onClick={() => setDialogProject('new')}><Icon name="plus"/> Criar primeiro projeto</button></div> : filteredProjects.length === 0 ? <div className="empty-search"><span className="search-empty-icon"><Icon name="search" size={21}/></span><h3>Nenhum projeto encontrado</h3><p>Tente buscar usando outro termo.</p><button className="text-button" onClick={() => setQuery('')}>Limpar busca</button></div> : <div className="project-grid">{filteredProjects.map((project, index) => <ProjectCard key={project.id} project={project} index={index} onEdit={() => setDialogProject(project)} onDelete={() => void removeProject(project)}/>)}</div>}
        </section>
        <footer className="footer-note">Feito para você focar no que importa <span>✦</span></footer>
      </main>
      {dialogProject !== null && <ProjectDialog project={dialogProject === 'new' ? null : dialogProject} busy={busy} onClose={() => setDialogProject(null)} onSave={saveProject}/>}
      {toast && <div className="toast"><span className="toast-check"><Icon name="check" size={15}/></span>{toast}</div>}
    </div>
  )
}

function AuthScreen({ mode, setMode, onSubmit, busy, error }: { mode: 'login' | 'register'; setMode: (mode: 'login' | 'register') => void; onSubmit: (mode: 'login' | 'register', values: { name: string; email: string; password: string }) => void; busy: boolean; error: string }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const isRegister = mode === 'register'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(mode, { name, email, password })
  }
  return (
    <main className="auth-layout">
      <section className="auth-story"><a className="brand brand-light" href="#"><span className="brand-mark"><Icon name="spark" size={20}/></span><span>projeto<span className="brand-dot">.</span></span></a><div className="story-content"><div className="story-pill"><span/> SEU ESPAÇO, SUAS IDEIAS</div><h1>Faça acontecer,<br/><span>um projeto</span><br/>de cada vez.</h1><p>Um lugar simples para reunir suas ideias, acompanhar o que importa e ver seus planos ganharem forma.</p><div className="story-decoration"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core"><Icon name="spark" size={28}/></div><span className="orbit-dot dot-one"/><span className="orbit-dot dot-two"/><span className="orbit-dot dot-three"/></div></div><div className="story-footer"><span>ORGANIZE · PLANEJE · REALIZE</span><span>© 2026 Projeto</span></div></section>
      <section className="auth-panel"><div className="auth-card"><div className="auth-mobile-brand"><span className="brand-mark"><Icon name="spark" size={20}/></span><b>projeto<span className="brand-dot">.</span></b></div><div className="auth-kicker">{isRegister ? 'COMECE POR AQUI' : 'BEM-VINDO DE VOLTA'}</div><h2>{isRegister ? 'Crie sua conta' : 'Entre no seu espaço'}</h2><p className="auth-description">{isRegister ? 'Preencha os dados para começar a organizar seus projetos.' : 'Acesse seus projetos e continue de onde parou.'}</p>
        <form className="auth-form" onSubmit={submit}>{isRegister && <label>Seu nome<input autoComplete="name" required minLength={2} maxLength={100} placeholder="Como podemos te chamar?" value={name} onChange={(event) => setName(event.target.value)}/></label>}<label>E-mail<input type="email" autoComplete="email" required placeholder="voce@exemplo.com" value={email} onChange={(event) => setEmail(event.target.value)}/></label><label>Senha<input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : undefined} maxLength={128} placeholder={isRegister ? 'Pelo menos 8 caracteres' : 'Digite sua senha'} value={password} onChange={(event) => setPassword(event.target.value)}/></label>{error && <div className="form-error" role="alert">{error}</div>}<button className="button button-primary auth-submit" disabled={busy}>{busy ? <><span className="spinner"/> {isRegister ? 'Criando conta...' : 'Entrando...'}</> : <>{isRegister ? 'Criar minha conta' : 'Entrar'} <Icon name="arrow" size={17}/></>}</button></form>
        <div className="auth-switch">{isRegister ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'} <button onClick={() => { setMode(isRegister ? 'login' : 'register') }}>{isRegister ? 'Entrar' : 'Criar conta'}</button></div><div className="auth-secure"><span><Icon name="check" size={13}/></span> Seus dados são protegidos e privados</div></div><div className="auth-panel-footer">Simples por fora. Feito para ajudar de verdade. <span>✦</span></div></section>
    </main>
  )
}

function ProjectCard({ project, index, onEdit, onDelete }: { project: Project; index: number; onEdit: () => void; onDelete: () => void }) {
  const colors = ['lavender', 'mint', 'peach', 'sky']
  const color = colors[index % colors.length]
  const created = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(project.created_at))
  return <article className="project-card"><div className="project-card-top"><span className={`project-icon ${color}`}><Icon name="folder" size={21}/></span><div className="card-actions"><button className="icon-button" onClick={onEdit} aria-label={`Editar ${project.name}`} title="Editar"><Icon name="edit" size={16}/></button><button className="icon-button danger-hover" onClick={onDelete} aria-label={`Excluir ${project.name}`} title="Excluir"><Icon name="trash" size={16}/></button></div></div><h3>{project.name}</h3><p className="project-description">{project.description || 'Sem descrição. Adicione detalhes para lembrar o objetivo deste projeto.'}</p><div className="project-card-footer"><span className="project-status"><i/> Em andamento</span><span>Criado em {created}</span></div></article>
}

function ProjectDialog({ project, busy, onClose, onSave }: { project: Project | null; busy: boolean; onClose: () => void; onSave: (payload: ProjectPayload) => Promise<void> }) {
  const [name, setName] = useState(project?.name ?? '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [error, setError] = useState('')
  useEffect(() => {
    function onKey(event: KeyboardEvent) { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    try { await onSave({ name: name.trim(), description: description.trim() || null }) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o projeto.') }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="modal-head"><div><span className="modal-kicker">{project ? 'ATUALIZE AS INFORMAÇÕES' : 'UM NOVO COMEÇO'}</span><h2 id="dialog-title">{project ? 'Editar projeto' : 'Novo projeto'}</h2></div><button className="icon-button modal-close" onClick={onClose} aria-label="Fechar"><Icon name="close"/></button></div><form onSubmit={submit}><label>Nome do projeto<input autoFocus required minLength={1} maxLength={100} placeholder="Ex.: Reforma do escritório" value={name} onChange={(event) => setName(event.target.value)}/><small>Escolha um nome curto e fácil de reconhecer.</small></label><label>Descrição <span className="optional-label">OPCIONAL</span><textarea rows={4} maxLength={1000} placeholder="Qual é o objetivo deste projeto?" value={description} onChange={(event) => setDescription(event.target.value)}/><small>{description.length}/1000 caracteres</small></label>{error && <div className="form-error" role="alert">{error}</div>}<div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancelar</button><button className="button button-primary" disabled={busy}>{busy ? <><span className="spinner"/> Salvando...</> : <><Icon name="check" size={17}/> {project ? 'Salvar alterações' : 'Criar projeto'}</>}</button></div></form></section></div>
}

export default App
